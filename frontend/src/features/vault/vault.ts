const DATABASE_NAME = 'devvault-local'
const STORE_NAME = 'vault'
const RECORD_KEY = 'encrypted-vault'
const DIRECTORY_HANDLE_KEY = 'vault-directory-handle'
const PROJECT_DIRECTORY_HANDLES_KEY = 'vault-project-directory-handles'
const FILE_NAME = 'devvault-vault.json'
const PBKDF2_ITERATIONS = 310_000

export type StorageMode = 'local' | 'cloud' | 'hybrid'
export type SecretKind = 'variable' | 'account'

export interface VaultSecret {
  id: string
  name: string
  kind: SecretKind
  value: string
  username?: string
  loginUrl?: string
  notes?: string
  expiresAt?: string
  createdAt: string
}

export interface VaultEnvironment {
  id: string
  name: string
  secrets: VaultSecret[]
}

export interface VaultProject {
  id: string
  ownerId?: string
  name: string
  description: string
  createdAt: string
  storageMode?: StorageMode
  sharedProject?: boolean
  sharedProjectKey?: string
  environments: VaultEnvironment[]
}

export interface VaultSnapshot {
  email: string
  projects: VaultProject[]
}

export interface VaultEnvelope {
  salt: string
  iv: string
  ciphertext: string
  updatedAt?: string
}

export interface VaultDirectoryHandle {
  readonly name: string
  queryPermission(options: { mode: 'readwrite' }): Promise<PermissionState>
  requestPermission(options: { mode: 'readwrite' }): Promise<PermissionState>
  getFileHandle(name: string, options?: { create?: boolean }): Promise<{
    getFile(): Promise<File>
    createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>
  }>
}

interface VaultSaveOptions {
  writeIndexedDb?: boolean
  directory?: VaultDirectoryHandle | null
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options: { mode: 'readwrite' }) => Promise<VaultDirectoryHandle>
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Could not open encrypted vault storage.'))
  })
}

function readEnvelope(): Promise<VaultEnvelope | undefined> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(RECORD_KEY)
        request.onsuccess = () => {
          database.close()
          resolve(request.result as VaultEnvelope | undefined)
        }
        request.onerror = () => {
          database.close()
          reject(request.error ?? new Error('Could not read encrypted vault storage.'))
        }
      }),
  )
}

function writeEnvelope(envelope: VaultEnvelope): Promise<void> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite')
        transaction.objectStore(STORE_NAME).put(envelope, RECORD_KEY)
        transaction.oncomplete = () => {
          database.close()
          resolve()
        }
        transaction.onerror = () => {
          database.close()
          reject(transaction.error ?? new Error('Could not save encrypted vault storage.'))
        }
        transaction.onabort = () => {
          database.close()
          reject(transaction.error ?? new Error('Saving encrypted vault storage was interrupted.'))
        }
      }),
  )
}

function deleteEnvelope(): Promise<void> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite')
        transaction.objectStore(STORE_NAME).delete(RECORD_KEY)
        transaction.oncomplete = () => {
          database.close()
          resolve()
        }
        transaction.onerror = () => {
          database.close()
          reject(transaction.error ?? new Error('Could not remove encrypted vault storage.'))
        }
      }),
  )
}

function deleteRecord(key: string): Promise<void> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite')
        transaction.objectStore(STORE_NAME).delete(key)
        transaction.oncomplete = () => {
          database.close()
          resolve()
        }
        transaction.onerror = () => {
          database.close()
          reject(transaction.error ?? new Error('Could not clear saved vault folder access.'))
        }
      }),
  )
}

function writeDirectoryHandle(handle: VaultDirectoryHandle): Promise<void> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite')
        transaction.objectStore(STORE_NAME).put(handle, DIRECTORY_HANDLE_KEY)
        transaction.oncomplete = () => {
          database.close()
          resolve()
        }
        transaction.onerror = () => {
          database.close()
          reject(transaction.error ?? new Error('Could not remember the selected vault folder.'))
        }
      }),
  )
}

function readDirectoryHandle(): Promise<VaultDirectoryHandle | undefined> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const request = database.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(DIRECTORY_HANDLE_KEY)
        request.onsuccess = () => {
          database.close()
          resolve(request.result as VaultDirectoryHandle | undefined)
        }
        request.onerror = () => {
          database.close()
          reject(request.error ?? new Error('Could not read the selected vault folder.'))
        }
      }),
  )
}

function writeProjectDirectoryHandles(
  handles: Record<string, VaultDirectoryHandle>,
): Promise<void> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite')
        transaction.objectStore(STORE_NAME).put(handles, PROJECT_DIRECTORY_HANDLES_KEY)
        transaction.oncomplete = () => {
          database.close()
          resolve()
        }
        transaction.onerror = () => {
          database.close()
          reject(transaction.error ?? new Error('Could not remember project vault folders.'))
        }
      }),
  )
}

function readProjectDirectoryHandles(): Promise<Record<string, VaultDirectoryHandle>> {
  return openDatabase().then(
    (database) =>
      new Promise((resolve, reject) => {
        const request = database
          .transaction(STORE_NAME, 'readonly')
          .objectStore(STORE_NAME)
          .get(PROJECT_DIRECTORY_HANDLES_KEY)
        request.onsuccess = () => {
          database.close()
          resolve((request.result as Record<string, VaultDirectoryHandle> | undefined) ?? {})
        }
        request.onerror = () => {
          database.close()
          reject(request.error ?? new Error('Could not read project vault folders.'))
        }
      }),
  )
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

function fromBase64(encoded: string): Uint8Array<ArrayBuffer> {
  const binary = atob(encoded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function hasVault(): Promise<boolean> {
  return (await readEnvelope()) !== undefined
}

export async function createVault(
  passphrase: string,
  email: string,
): Promise<{ snapshot: VaultSnapshot; key: CryptoKey; salt: string }> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16))
  const salt = toBase64(saltBytes)
  const key = await deriveKey(passphrase, saltBytes)
  const snapshot = { email, projects: [] }
  await saveVault(snapshot, key, salt)
  return { snapshot, key, salt }
}

export async function createVaultMaterial(
  passphrase: string,
  email: string,
): Promise<{ snapshot: VaultSnapshot; key: CryptoKey; salt: string; envelope: VaultEnvelope }> {
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)))
  const key = await deriveKey(passphrase, fromBase64(salt))
  const snapshot = { email, projects: [] }
  const envelope = await encryptVault(snapshot, key, salt)
  return { snapshot, key, salt, envelope }
}

export async function unlockVault(
  passphrase: string,
): Promise<{ snapshot: VaultSnapshot; key: CryptoKey; salt: string }> {
  const envelope = await readEnvelope()
  if (!envelope) {
    throw new Error('No local vault was found. Create a vault to get started.')
  }
  return unlockVaultFromEnvelope(passphrase, envelope)
}

export async function unlockVaultFromEnvelope(
  passphrase: string,
  envelope: VaultEnvelope,
): Promise<{ snapshot: VaultSnapshot; key: CryptoKey; salt: string }> {
  const saltBytes = fromBase64(envelope.salt)
  const key = await deriveKey(passphrase, saltBytes)
  try {
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(envelope.iv) },
      key,
      fromBase64(envelope.ciphertext),
    )
    return {
      snapshot: JSON.parse(new TextDecoder().decode(plaintext)) as VaultSnapshot,
      key,
      salt: envelope.salt,
    }
  } catch {
    throw new Error('Could not decrypt this vault. The passphrase may be wrong or the stored data may be damaged.')
  }
}

export async function verifyVaultPassphrase(
  passphrase: string,
  key: CryptoKey,
  salt: string,
): Promise<boolean> {
  const candidateKey = await deriveKey(passphrase, fromBase64(salt))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const proof = crypto.getRandomValues(new Uint8Array(32))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    proof,
  )

  try {
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      candidateKey,
      ciphertext,
    )
    const verifiedProof = new Uint8Array(plaintext)
    return (
      verifiedProof.length === proof.length &&
      verifiedProof.every((byte, index) => byte === proof[index])
    )
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'OperationError') {
      return false
    }
    throw cause
  }
}

export async function createSharedProjectEnvelope(
  project: VaultProject,
  email: string,
): Promise<{ project: VaultProject; envelope: VaultEnvelope }> {
  const sharedProjectKey =
    project.sharedProjectKey ??
    toBase64(crypto.getRandomValues(new Uint8Array(32)))
  const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)))
  const key = await deriveKey(sharedProjectKey, fromBase64(salt))
  const sharedProject: VaultProject = {
    ...project,
    sharedProject: true,
    sharedProjectKey,
  }
  const envelope = await encryptVault(
    { email, projects: [sharedProject] },
    key,
    salt,
  )
  return { project: sharedProject, envelope }
}

export async function unlockSharedProjectEnvelope(
  sharedProjectKey: string,
  envelope: VaultEnvelope,
): Promise<VaultSnapshot> {
  const result = await unlockVaultFromEnvelope(sharedProjectKey, envelope)
  return result.snapshot
}

export async function encryptVault(
  snapshot: VaultSnapshot,
  key: CryptoKey,
  salt: string,
): Promise<VaultEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(JSON.stringify(snapshot)),
  )
  return {
    salt,
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
  }
}

export function getLocalVaultEnvelope(): Promise<VaultEnvelope | undefined> {
  return readEnvelope()
}

async function ensureDirectoryPermission(handle: VaultDirectoryHandle): Promise<void> {
  const permission = await handle.queryPermission({ mode: 'readwrite' })
  if (permission === 'granted') return
  const requested = await handle.requestPermission({ mode: 'readwrite' })
  if (requested !== 'granted') {
    throw new Error('Permission to access the selected vault folder was not granted.')
  }
}

export async function chooseVaultDirectory(): Promise<VaultDirectoryHandle> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker
  if (!picker) {
    throw new Error('Folder selection requires a Chromium-based browser with File System Access support.')
  }
  const handle = await picker({ mode: 'readwrite' })
  await ensureDirectoryPermission(handle)
  await writeDirectoryHandle(handle)
  return handle
}

export async function chooseProjectDirectory(): Promise<VaultDirectoryHandle> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker
  if (!picker) {
    throw new Error('Folder selection requires a Chromium-based browser with File System Access support.')
  }
  const handle = await picker({ mode: 'readwrite' })
  await ensureDirectoryPermission(handle)
  return handle
}

export async function saveProjectDirectory(
  projectId: string,
  handle: VaultDirectoryHandle,
): Promise<void> {
  const handles = await readProjectDirectoryHandles()
  await writeProjectDirectoryHandles({ ...handles, [projectId]: handle })
}

export async function getProjectDirectories(): Promise<Record<string, VaultDirectoryHandle>> {
  return readProjectDirectoryHandles()
}

export async function getVaultDirectory(): Promise<VaultDirectoryHandle | undefined> {
  return readDirectoryHandle()
}

export async function getVaultDirectoryName(): Promise<string | null> {
  const handle = await readDirectoryHandle()
  return handle?.name ?? null
}

export async function clearVaultFolderSelections(): Promise<void> {
  await Promise.all([
    deleteRecord(DIRECTORY_HANDLE_KEY),
    deleteRecord(PROJECT_DIRECTORY_HANDLES_KEY),
  ])
}

export async function readDirectoryEnvelope(
  handle: VaultDirectoryHandle,
  fileName = FILE_NAME,
): Promise<VaultEnvelope | undefined> {
  await ensureDirectoryPermission(handle)
  try {
    const fileHandle = await handle.getFileHandle(fileName)
    const file = await fileHandle.getFile()
    const value: unknown = JSON.parse(await file.text())
    if (
      typeof value !== 'object' ||
      value === null ||
      typeof (value as Record<string, unknown>).salt !== 'string' ||
      typeof (value as Record<string, unknown>).iv !== 'string' ||
      typeof (value as Record<string, unknown>).ciphertext !== 'string'
    ) {
      throw new Error('The selected vault file has an invalid encrypted envelope.')
    }
    return value as VaultEnvelope
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'NotFoundError') return undefined
    throw cause
  }
}

export async function writeDirectoryEnvelope(
  handle: VaultDirectoryHandle,
  envelope: VaultEnvelope,
  fileName = FILE_NAME,
): Promise<void> {
  await ensureDirectoryPermission(handle)
  const fileHandle = await handle.getFileHandle(fileName, { create: true })
  const writable = await fileHandle.createWritable()
  await writable.write(JSON.stringify(envelope))
  await writable.close()
}

export async function persistVaultEnvelope(
  envelope: VaultEnvelope,
  options: VaultSaveOptions = {},
): Promise<void> {
  if (options.writeIndexedDb !== false) await writeEnvelope(envelope)
  if (options.directory) await writeDirectoryEnvelope(options.directory, envelope)
}

export async function saveVault(
  snapshot: VaultSnapshot,
  key: CryptoKey,
  salt: string,
  options: VaultSaveOptions = {},
): Promise<void> {
  const envelope = await encryptVault(snapshot, key, salt)
  await persistVaultEnvelope(envelope, options)
}

export async function removeVault(): Promise<void> {
  await deleteEnvelope()
}
