const DATABASE_NAME = 'collabnote-local-files'
const DATABASE_VERSION = 1
const BLOB_STORE_NAME = 'file-blobs'

interface StoredFileBlob {
  id: string
  blob: Blob
  updatedAt: string
}

let databasePromise: Promise<IDBDatabase> | null = null

function hasIndexedDb() {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined'
}

function openDatabase(): Promise<IDBDatabase> {
  if (!hasIndexedDb()) {
    return Promise.reject(new Error('Local file storage is unavailable in this browser.'))
  }

  if (databasePromise) {
    return databasePromise
  }

  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION)

    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(BLOB_STORE_NAME)) {
        database.createObjectStore(BLOB_STORE_NAME, { keyPath: 'id' })
      }
    }

    request.onsuccess = () => {
      const database = request.result
      database.onversionchange = () => {
        database.close()
        databasePromise = null
      }
      resolve(database)
    }

    request.onerror = () => {
      databasePromise = null
      reject(request.error || new Error('Could not open local file storage.'))
    }

    request.onblocked = () => {
      databasePromise = null
      reject(new Error('Local file storage is blocked by another browser tab.'))
    }
  })

  return databasePromise
}

function waitForTransaction(transaction: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('Local file operation failed.'))
    transaction.onabort = () => reject(transaction.error || new Error('Local file operation was cancelled.'))
  })
}

export async function saveLocalFileBlob(fileId: string, blob: Blob): Promise<void> {
  if (!fileId) throw new Error('Missing local file id.')

  const database = await openDatabase()
  const transaction = database.transaction(BLOB_STORE_NAME, 'readwrite')
  const record: StoredFileBlob = {
    id: fileId,
    blob,
    updatedAt: new Date().toISOString()
  }

  transaction.objectStore(BLOB_STORE_NAME).put(record)
  await waitForTransaction(transaction)
}

export async function getLocalFileBlob(fileId: string): Promise<Blob | null> {
  if (!fileId) return null

  const database = await openDatabase()
  const transaction = database.transaction(BLOB_STORE_NAME, 'readonly')
  const transactionDone = waitForTransaction(transaction)
  const request = transaction.objectStore(BLOB_STORE_NAME).get(fileId)

  const record = await new Promise<StoredFileBlob | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as StoredFileBlob | undefined)
    request.onerror = () => reject(request.error || new Error('Could not read the local file.'))
  })

  await transactionDone
  return record?.blob instanceof Blob ? record.blob : null
}

export async function deleteLocalFileBlob(fileId: string): Promise<void> {
  if (!fileId || !hasIndexedDb()) return

  const database = await openDatabase()
  const transaction = database.transaction(BLOB_STORE_NAME, 'readwrite')
  transaction.objectStore(BLOB_STORE_NAME).delete(fileId)
  await waitForTransaction(transaction)
}

export async function deleteLocalFileBlobs(fileIds: string[]): Promise<void> {
  const uniqueIds = [...new Set(fileIds.filter(Boolean))]
  if (uniqueIds.length === 0 || !hasIndexedDb()) return

  const database = await openDatabase()
  const transaction = database.transaction(BLOB_STORE_NAME, 'readwrite')
  const store = transaction.objectStore(BLOB_STORE_NAME)
  for (const fileId of uniqueIds) {
    store.delete(fileId)
  }
  await waitForTransaction(transaction)
}
