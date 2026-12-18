// IndexedDB serializes read/write transactions on one store across tabs.
// Never hold a transaction across HTTP. A closed tab loses its lease after 20 s
// (the refresh request has a 15 s timeout). No credentials are written here.
const leaseMs = 20_000;

function bounded<T>(operation: Promise<T>, deadline: number, cancel: () => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Refresh coordination timed out'));
      cancel();
    }, Math.max(0, deadline - performance.now()));
    operation.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('supportflow-refresh', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('leases');
    request.onblocked = () => {
      request.onsuccess = () => request.result.close();
      reject(new Error('Refresh database blocked'));
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}

function update(db: IDBDatabase, owner: string, release: boolean, deadline: number): Promise<boolean> {
  let active: IDBTransaction | undefined;
  const operation = new Promise<boolean>((resolve, reject) => {
    const transaction = db.transaction('leases', 'readwrite');
    active = transaction;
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
  return bounded(operation, deadline, () => {
    try { active?.abort(); } catch { /* Already committed or aborted. */ }
  });
}

export async function withRefreshLease<T>(task: () => Promise<T>): Promise<T> {
  const owner = crypto.getRandomValues(new Uint32Array(4)).join('-');
  const deadline = performance.now() + leaseMs + 1000;
  const opening = openDatabase();
  const db = await bounded(opening, deadline, () => {
    void opening.then(late => late.close(), () => {});
  });
  try {
    while (!(await update(db, owner, false, deadline))) {
      if (performance.now() >= deadline) throw new Error('Refresh lease unavailable');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    try {
      if (performance.now() >= deadline) throw new Error('Refresh lease unavailable');
      return await task();
    } finally {
      await update(db, owner, true, performance.now() + 1000).catch(() => { /* Lease expires automatically. */ });
    }
  } finally {
    db.close();
  }
}
