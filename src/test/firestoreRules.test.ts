import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const rulesPath = path.resolve(process.cwd(), 'firestore.rules')
const rulesContent = fs.readFileSync(rulesPath, 'utf-8')

describe('Firestore security rules', () => {
  it('uses rules_version 2', () => {
    expect(rulesContent).toContain("rules_version = '2';")
  })

  it('restricts users/{uid} to the authenticated owner', () => {
    expect(rulesContent).toMatch(/match \/users\/\{uid\}/)
    expect(rulesContent).toContain('request.auth.uid == uid')
  })

  it('restricts files/{fileId} read/update/delete to resource.data.ownerId', () => {
    expect(rulesContent).toMatch(/match \/files\/\{fileId\}/)
    expect(rulesContent).toContain('resource.data.ownerId == request.auth.uid')
    expect(rulesContent).toContain('request.resource.data.ownerId == request.auth.uid')
  })

  it('validates allowed file types on creation', () => {
    expect(rulesContent).toContain("request.resource.data.type in ['doc', 'sheet', 'slides']")
  })

  it('restricts content subcollection chunks to the parent file owner', () => {
    expect(rulesContent).toMatch(/match \/content\/\{chunkId\}/)
    expect(rulesContent).toContain(
      'get(/databases/$(database)/documents/files/$(fileId)).data.ownerId == request.auth.uid',
    )
  })

  it('denies all other collections by default', () => {
    expect(rulesContent).toContain('allow read, write: if false;')
  })
})
