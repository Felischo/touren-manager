export const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024

const attachmentTypes: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

export type StoredAttachment = {
  id: string
  name: string
  type: string
  size: number
  addedAt: string
  blob: Blob
}

export type SerializedAttachment = Omit<StoredAttachment, 'blob'> & {
  dataUrl: string
}

const databaseName = 'touren-manager-files'
const objectStoreName = 'attachments'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(objectStoreName, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Der Dateispeicher konnte nicht geöffnet werden.'))
  })
}

function transactionComplete(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error ?? new Error('Die Dateispeicherung wurde abgebrochen.'))
    transaction.onerror = () => reject(transaction.error ?? new Error('Die Dateispeicherung ist fehlgeschlagen.'))
  })
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Der Dateispeicher konnte nicht gelesen werden.'))
  })
}

export function attachmentTypeFor(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase()
  const expectedType = extension ? attachmentTypes[extension] : undefined
  if (!expectedType || (file.type && file.type !== expectedType)) return null
  return expectedType
}

export function validateAttachment(file: File): string | null {
  if (!attachmentTypeFor(file)) {
    return 'Erlaubt sind PDF-, JPG- und PNG-Dateien.'
  }
  if (file.size === 0) return 'Die Datei ist leer.'
  if (file.size > MAX_ATTACHMENT_SIZE) return 'Dateien dürfen höchstens 10 MB groß sein.'
  return null
}

export async function saveAttachment(id: string, file: File): Promise<StoredAttachment> {
  const validationError = validateAttachment(file)
  if (validationError) throw new Error(validationError)

  const database = await openDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readwrite')
    const done = transactionComplete(transaction)
    const attachment: StoredAttachment = {
      id,
      name: file.name,
      type: attachmentTypeFor(file) ?? file.type,
      size: file.size,
      addedAt: new Date().toISOString(),
      blob: file,
    }
    transaction.objectStore(objectStoreName).put(attachment)
    await done
    return attachment
  } finally {
    database.close()
  }
}

export async function getAttachment(id: string): Promise<StoredAttachment | undefined> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readonly')
    return await requestResult(transaction.objectStore(objectStoreName).get(id)) as StoredAttachment | undefined
  } finally {
    database.close()
  }
}

export async function getAllAttachments(): Promise<StoredAttachment[]> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readonly')
    return await requestResult(transaction.objectStore(objectStoreName).getAll()) as StoredAttachment[]
  } finally {
    database.close()
  }
}

export async function deleteAttachment(id: string): Promise<void> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readwrite')
    const done = transactionComplete(transaction)
    transaction.objectStore(objectStoreName).delete(id)
    await done
  } finally {
    database.close()
  }
}

export async function deleteAttachments(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const database = await openDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readwrite')
    const done = transactionComplete(transaction)
    const store = transaction.objectStore(objectStoreName)
    ids.forEach((id) => store.delete(id))
    await done
  } finally {
    database.close()
  }
}

export async function replaceAttachments(attachments: StoredAttachment[]): Promise<void> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(objectStoreName, 'readwrite')
    const done = transactionComplete(transaction)
    const store = transaction.objectStore(objectStoreName)
    store.clear()
    attachments.forEach((attachment) => store.put(attachment))
    await done
  } finally {
    database.close()
  }
}

export async function clearAttachments(): Promise<void> {
  await replaceAttachments([])
}

export function serializeAttachment(attachment: StoredAttachment): Promise<SerializedAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error(`Die Datei "${attachment.name}" konnte nicht exportiert werden.`))
        return
      }
      resolve({
        id: attachment.id,
        name: attachment.name,
        type: attachment.type,
        size: attachment.size,
        addedAt: attachment.addedAt,
        dataUrl: reader.result,
      })
    }
    reader.onerror = () => reject(reader.error ?? new Error(`Die Datei "${attachment.name}" konnte nicht exportiert werden.`))
    reader.readAsDataURL(attachment.blob)
  })
}

export function deserializeAttachment(value: SerializedAttachment): StoredAttachment {
  const match = /^data:(application\/pdf|image\/jpeg|image\/png);base64,([A-Za-z0-9+/]*={0,2})$/.exec(value.dataUrl)
  if (!match || match[1] !== value.type) {
    throw new Error(`Die Sicherungsdatei für "${value.name}" enthält ungültige Dateidaten.`)
  }

  const binary = atob(match[2])
  if (binary.length !== value.size || binary.length > MAX_ATTACHMENT_SIZE) {
    throw new Error(`Die Dateigröße von "${value.name}" stimmt nicht mit der Sicherung überein.`)
  }

  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }

  return {
    id: value.id,
    name: value.name,
    type: value.type,
    size: value.size,
    addedAt: value.addedAt,
    blob: new Blob([bytes], { type: value.type }),
  }
}
