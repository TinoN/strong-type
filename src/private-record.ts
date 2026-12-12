const storeName = 'private'

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('typing-progress', 1)
    let blocked = false
    request.onblocked = () => {
      blocked = true
      reject(new Error('Storage blocked'))
    }
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      if (blocked) request.result.close()
      else resolve(request.result)
    }
  })
}

// A synchronous transform keeps the transaction active. Even a successful
// put can still abort (for example on quota), so report only on commit.
export async function privateRecord<State, T>(key: 'current' | 'journey', transform: (raw: unknown) => { state?: State; result: T },
  mode: IDBTransactionMode = 'readwrite') {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode)
      const store = tx.objectStore(storeName)
      let result: T
      let failure: unknown
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('Storage aborted'))
      const read = store.get(key)
      read.onsuccess = () => {
        try {
          const change = transform(read.result)
          result = change.result
          if (change.state) store.put(change.state, key)
        } catch (error) {
          failure = error
          tx.abort()
        }
      }
    })
  } finally {
    db.close()
  }
}
