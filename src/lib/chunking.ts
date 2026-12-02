// Keep each chunk well under Firestore's 1 MiB (1,048,576 bytes) document limit.
export const DEFAULT_MAX_CHUNK_BYTES = 700_000

const encoder = new TextEncoder()

export function getUtf8ByteLength(text: string): number {
  return encoder.encode(text).byteLength
}

/**
 * Splits a string into UTF-8 byte-bounded chunks without splitting surrogate pairs.
 */
export function splitIntoChunks(
  content: string,
  maxBytes: number = DEFAULT_MAX_CHUNK_BYTES,
): string[] {
  if (maxBytes <= 0) {
    throw new Error('maxBytes must be greater than 0')
  }
  if (content.length === 0) {
    return ['']
  }
  if (getUtf8ByteLength(content) <= maxBytes) {
    return [content]
  }

  const chunks: string[] = []
  let currentChunk = ''
  let currentBytes = 0

  for (const char of content) {
    const charBytes = getUtf8ByteLength(char)
    if (charBytes > maxBytes) {
      throw new Error('Single character exceeds maxBytes limit')
    }
    if (currentBytes + charBytes > maxBytes) {
      chunks.push(currentChunk)
      currentChunk = char
      currentBytes = charBytes
    } else {
      currentChunk += char
      currentBytes += charBytes
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk)
  }

  return chunks
}

export interface ContentChunk {
  index: number
  data: string
}

export function reassembleChunks(chunks: ContentChunk[]): string {
  if (chunks.length === 0) return ''
  return [...chunks]
    .sort((a, b) => a.index - b.index)
    .map((chunk) => chunk.data)
    .join('')
}
