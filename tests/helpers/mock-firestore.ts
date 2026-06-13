/**
 * In-memory Firestore double for integration tests.
 * Supports .doc().set(), .doc().get(), .doc().update(),
 * .collection().where().get(), .collection().where().limit().get(),
 * and batch operations.
 */

type DocData = Record<string, unknown>;

const store = new Map<string, Map<string, DocData>>();

// Serializes mock transactions on a single mock db. Real Firestore would use
// optimistic concurrency + retries; we just queue.
let transactionLock: Promise<void> = Promise.resolve();

function getCollection(name: string): Map<string, DocData> {
  if (!store.has(name)) store.set(name, new Map());
  return store.get(name)!;
}

export function resetStore() {
  store.clear();
}

export function seedDoc(collection: string, id: string, data: DocData) {
  getCollection(collection).set(id, { ...data });
}

export function getDoc(collection: string, id: string): DocData | undefined {
  return getCollection(collection).get(id);
}

function createDocRef(collectionName: string, docId: string) {
  return {
    id: docId,
    set: async (data: DocData) => {
      getCollection(collectionName).set(docId, { ...data });
    },
    get: async () => {
      const data = getCollection(collectionName).get(docId);
      return {
        exists: !!data,
        data: () => data ? { ...data } : undefined,
        id: docId,
        ref: createDocRef(collectionName, docId),
      };
    },
    update: async (data: DocData) => {
      const existing = getCollection(collectionName).get(docId) || {};
      getCollection(collectionName).set(docId, { ...existing, ...data });
    },
    delete: async () => {
      getCollection(collectionName).delete(docId);
    },
  };
}

type MockFilter = { field: string; op: string; value: unknown };

function createQuerySnapshot(collectionName: string, filters: MockFilter[] = [], limitCount?: number) {
  const col = getCollection(collectionName);
  let docs = Array.from(col.entries()).map(([id, data]) => ({
    id,
    data: () => ({ ...data }),
    ref: createDocRef(collectionName, id),
    exists: true,
  }));

  // Apply every filter (logical AND), so chained .where() clauses compose the
  // way real Firestore composes them — including two range bounds on one field
  // (e.g. trial.expiresAt > now AND <= now+24h). Previously only the last
  // .where() survived, which silently dropped lower-bound filters.
  for (const filter of filters) {
    docs = docs.filter((doc) => {
      // Support nested field paths like "trial.converted"
      const data = doc.data();
      let val: unknown = data;
      for (const part of filter.field.split(".")) {
        if (val && typeof val === "object") {
          val = (val as Record<string, unknown>)[part];
        } else {
          val = undefined;
          break;
        }
      }
      switch (filter.op) {
        case "==": return val === filter.value;
        case "!=": return val !== filter.value;
        case ">": return (val as number) > (filter.value as number);
        case ">=": return (val as number) >= (filter.value as number);
        case "<": return (val as number) < (filter.value as number);
        case "<=": return (val as number) <= (filter.value as number);
        default: return true;
      }
    });
  }

  if (limitCount) docs = docs.slice(0, limitCount);

  return { docs, empty: docs.length === 0, size: docs.length };
}

function createQuery(collectionName: string, filters: MockFilter[] = []) {
  return {
    get: async () => createQuerySnapshot(collectionName, filters),
    limit: (n: number) => ({
      get: async () => createQuerySnapshot(collectionName, filters, n),
    }),
    where: (field: string, op: string, value: unknown) =>
      createQuery(collectionName, [...filters, { field, op, value }]),
  };
}

export function createMockDb() {
  return {
    collection: (name: string) => ({
      doc: (id: string) => createDocRef(name, id),
      where: (field: string, op: string, value: unknown) => createQuery(name, [{ field, op, value }]),
      get: async () => createQuerySnapshot(name),
    }),
    batch: () => {
      const ops: Array<() => Promise<void>> = [];
      return {
        set: (ref: ReturnType<typeof createDocRef>, data: DocData) => {
          ops.push(() => ref.set(data));
        },
        update: (ref: ReturnType<typeof createDocRef>, data: DocData) => {
          ops.push(() => ref.update(data));
        },
        delete: (ref: ReturnType<typeof createDocRef>) => {
          ops.push(() => ref.delete());
        },
        commit: async () => {
          for (const op of ops) await op();
        },
      };
    },
    runTransaction: async <T>(handler: (txn: {
      get: (ref: ReturnType<typeof createDocRef>) => Promise<{ exists: boolean; data: () => DocData | undefined; id: string }>;
      set: (ref: ReturnType<typeof createDocRef>, data: DocData) => void;
      update: (ref: ReturnType<typeof createDocRef>, data: DocData) => void;
      delete: (ref: ReturnType<typeof createDocRef>) => void;
    }) => Promise<T>): Promise<T> => {
      // Mock transaction: serialize all transactions on this db so concurrent
      // callers see a consistent before-snapshot/after-commit ordering. The real
      // Firestore SDK uses optimistic concurrency with retries; serialising is a
      // strict subset of those semantics that's sufficient for our tests.
      const previous = transactionLock;
      let release!: () => void;
      transactionLock = new Promise<void>((resolve) => {
        release = resolve;
      });
      await previous;

      try {
        const ops: Array<() => Promise<void>> = [];
        const txn = {
          get: async (ref: ReturnType<typeof createDocRef>) => ref.get(),
          set: (ref: ReturnType<typeof createDocRef>, data: DocData) => {
            ops.push(() => ref.set(data));
          },
          update: (ref: ReturnType<typeof createDocRef>, data: DocData) => {
            ops.push(() => ref.update(data));
          },
          delete: (ref: ReturnType<typeof createDocRef>) => {
            ops.push(() => ref.delete());
          },
        };
        const result = await handler(txn);
        for (const op of ops) await op();
        return result;
      } finally {
        release();
      }
    },
  };
}
