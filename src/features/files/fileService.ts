import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore'
import { reassembleChunks, splitIntoChunks, type ContentChunk } from '@/lib/chunking'
import { db } from '@/lib/firebase'
import type { FileType } from '@/stores/editorStore'

export interface OfficeFile {
  id: string
  ownerId: string
  type: FileType
  title: string
  createdAt: Timestamp | null
  updatedAt: Timestamp | null
  trashed: boolean
}

const DEFAULT_TITLES: Record<FileType, string> = {
  doc: 'Untitled Document',
  sheet: 'Untitled Spreadsheet',
  slides: 'Untitled Presentation',
}

export async function listUserFiles(uid: string): Promise<OfficeFile[]> {
  const q = query(collection(db, 'files'), where('ownerId', '==', uid))
  const snap = await getDocs(q)
  const files: OfficeFile[] = snap.docs.map((d) => {
    const data = d.data()
    return {
      id: d.id,
      ownerId: data.ownerId as string,
      type: data.type as FileType,
      title: (data.title as string) || 'Untitled',
      createdAt: (data.createdAt as Timestamp | null) ?? null,
      updatedAt: (data.updatedAt as Timestamp | null) ?? null,
      trashed: Boolean(data.trashed),
    }
  })

  return files.sort((a, b) => {
    const aMs = a.updatedAt?.toMillis() ?? 0
    const bMs = b.updatedAt?.toMillis() ?? 0
    return bMs - aMs
  })
}

export function subscribeUserFiles(
  uid: string,
  onData: (files: OfficeFile[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(collection(db, 'files'), where('ownerId', '==', uid))
  return onSnapshot(
    q,
    (snap) => {
      const files: OfficeFile[] = snap.docs.map((d) => {
        const data = d.data()
        return {
          id: d.id,
          ownerId: data.ownerId as string,
          type: data.type as FileType,
          title: (data.title as string) || 'Untitled',
          createdAt: (data.createdAt as Timestamp | null) ?? null,
          updatedAt: (data.updatedAt as Timestamp | null) ?? null,
          trashed: Boolean(data.trashed),
        }
      })
      files.sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0))
      onData(files)
    },
    (err) => {
      onError(err)
    },
  )
}

const FIRESTORE_TIMEOUT_MS = 8_000
const FRESH_FILE_TTL_MS = 5_000

const freshlyCreatedFiles = new Map<string, { file: OfficeFile; createdAtMs: number }>()

function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(
          new Error(
            `${label} timed out. Ensure Cloud Firestore (not Realtime Database) is created in Firebase Console and firestore.rules are published.`,
          ),
        )
      }, FIRESTORE_TIMEOUT_MS)
    }),
  ])
}

export async function createFile(
  uid: string,
  type: FileType,
  title?: string,
): Promise<string> {
  const resolvedTitle = title?.trim() || DEFAULT_TITLES[type]
  const docRef = await withTimeout(
    addDoc(collection(db, 'files'), {
      ownerId: uid,
      type,
      title: resolvedTitle,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      trashed: false,
    }),
    'Creating file',
  )
  freshlyCreatedFiles.set(docRef.id, {
    file: {
      id: docRef.id,
      ownerId: uid,
      type,
      title: resolvedTitle,
      createdAt: null,
      updatedAt: null,
      trashed: false,
    },
    createdAtMs: Date.now(),
  })
  return docRef.id
}

export async function renameFile(fileId: string, title: string): Promise<void> {
  await updateDoc(doc(db, 'files', fileId), {
    title: title.trim() || 'Untitled',
    updatedAt: serverTimestamp(),
  })
}

export async function setFileTrashed(fileId: string, trashed: boolean): Promise<void> {
  await updateDoc(doc(db, 'files', fileId), {
    trashed,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteFilePermanently(fileId: string): Promise<void> {
  const contentSnap = await getDocs(collection(db, 'files', fileId, 'content'))
  const batch = writeBatch(db)
  contentSnap.docs.forEach((chunkDoc) => {
    batch.delete(chunkDoc.ref)
  })
  batch.delete(doc(db, 'files', fileId))
  await batch.commit()
}

export async function duplicateFile(uid: string, source: OfficeFile): Promise<string> {
  const newId = await createFile(uid, source.type, `${source.title} (Copy)`)
  const contentSnap = await getDocs(collection(db, 'files', source.id, 'content'))

  if (!contentSnap.empty) {
    const batch = writeBatch(db)
    contentSnap.docs.forEach((chunkDoc) => {
      batch.set(doc(db, 'files', newId, 'content', chunkDoc.id), {
        ...chunkDoc.data(),
        ownerId: uid,
      })
    })
    await batch.commit()
  }

  return newId
}

export async function loadFileWithContent(
  fileId: string,
): Promise<{ file: OfficeFile; rawContent: string | null }> {
  const cached = freshlyCreatedFiles.get(fileId)
  if (cached && Date.now() - cached.createdAtMs < FRESH_FILE_TTL_MS) {
    return { file: cached.file, rawContent: null }
  }
  freshlyCreatedFiles.delete(fileId)

  const fileRef = doc(db, 'files', fileId)
  const contentCol = collection(db, 'files', fileId, 'content')

  const [fileSnap, contentSnap] = await withTimeout(
    Promise.all([getDoc(fileRef), getDocs(contentCol)]),
    'Loading file',
  )

  if (!fileSnap.exists()) {
    throw new Error('File not found.')
  }

  const data = fileSnap.data()
  const file: OfficeFile = {
    id: fileSnap.id,
    ownerId: data.ownerId as string,
    type: data.type as FileType,
    title: (data.title as string) || 'Untitled',
    createdAt: (data.createdAt as Timestamp | null) ?? null,
    updatedAt: (data.updatedAt as Timestamp | null) ?? null,
    trashed: Boolean(data.trashed),
  }

  if (contentSnap.empty) {
    return { file, rawContent: null }
  }

  const chunks: ContentChunk[] = contentSnap.docs.map((d) => {
    const cData = d.data()
    return {
      index: Number(cData.index ?? 0),
      data: String(cData.data ?? ''),
    }
  })

  return { file, rawContent: reassembleChunks(chunks) }
}

export async function saveFileContent(
  fileId: string,
  ownerId: string,
  rawContent: string,
  title?: string,
): Promise<void> {
  const chunks = splitIntoChunks(rawContent)
  const contentCol = collection(db, 'files', fileId, 'content')
  const existingSnap = await withTimeout(getDocs(contentCol), 'Saving file')

  const batch = writeBatch(db)

  chunks.forEach((chunkData, index) => {
    const chunkRef = doc(db, 'files', fileId, 'content', `chunk_${index}`)
    batch.set(chunkRef, {
      index,
      data: chunkData,
      ownerId,
      updatedAt: serverTimestamp(),
    })
  })

  // Remove any leftover chunks if the document shrank
  existingSnap.docs.forEach((existingDoc) => {
    const match = /^chunk_(\d+)$/.exec(existingDoc.id)
    const idx = match ? Number(match[1]) : -1
    if (idx < 0 || idx >= chunks.length) {
      batch.delete(existingDoc.ref)
    }
  })

  batch.update(doc(db, 'files', fileId), {
    ...(title !== undefined ? { title: title.trim() || 'Untitled' } : {}),
    updatedAt: serverTimestamp(),
  })

  await withTimeout(batch.commit(), 'Saving file')
}
