// IndexedDB serializes read/write transactions on one store across tabs.
// Never hold a transaction across HTTP. A closed tab loses its lease after 20 s
// (the refresh request has a 15 s timeout). No credentials are written here.
const leaseMs = 20_000;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('supportflow-refresh', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('leases');
    request.onblocked = () => reject(new Error('Refresh database blocked'));
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function update(db: IDBDatabase, owner: string, release: boolean): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('leases', 'readwrite');
    const store = transaction.objectStore('leases');
    const read = store.get('refresh');
    let acquired = false;
    read.onsuccess = () => {
      const current = read.result as { owner: string; until: number } | undefined;
      if (release) {
        if (current?.owner === owner) store.delete('refresh');
      } else if (!current || current.until <= Date.now()) {
        store.put({ owner, until: Date.now() + leaseMs }, 'refresh');
        acquired = true;
      }
    };
    transaction.oncomplete = () => resolve(acquired);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function withRefreshLease<T>(task: () => Promise<T>): Promise<T> {
  const owner = crypto.getRandomValues(new Uint32Array(4)).join('-');
  const db = await openDatabase();
  try {
    const deadline = performance.now() + leaseMs + 1000;
    while (!(await update(db, owner, false))) {
      if (performance.now() >= deadline) throw new Error('Refresh lease unavailable');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    try {
      return await task();
    } finally {
      await update(db, owner, true).catch(() => { /* Lease expires automatically. */ });
    }
  } finally {
    db.close();
  }
}
