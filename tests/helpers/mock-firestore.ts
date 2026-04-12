/**
 * In-memory Firestore double for integration tests.
 * Supports .doc().set(), .doc().get(), .doc().update(),
 * .collection().where().get(), .collection().where().limit().get(),
 * and batch operations.
 */

type DocData = Record<string, unknown>;

const store = new Map<string, Map<string, DocData>>();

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

function createQuerySnapshot(collectionName: string, filter?: { field: string; op: string; value: unknown }, limitCount?: number) {
  const col = getCollection(collectionName);
  let docs = Array.from(col.entries()).map(([id, data]) => ({
    id,
    data: () => ({ ...data }),
    ref: createDocRef(collectionName, id),
    exists: true,
  }));

  if (filter) {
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
        case "<": return (val as number) < (filter.value as number);
        default: return true;
      }
    });
  }

  if (limitCount) docs = docs.slice(0, limitCount);

  return { docs, empty: docs.length === 0, size: docs.length };
}

function createQuery(collectionName: string, filter?: { field: string; op: string; value: unknown }) {
  return {
    get: async () => createQuerySnapshot(collectionName, filter),
    limit: (n: number) => ({
      get: async () => createQuerySnapshot(collectionName, filter, n),
    }),
    where: (field: string, op: string, value: unknown) => createQuery(collectionName, { field, op, value }),
  };
}

export function createMockDb() {
  return {
    collection: (name: string) => ({
      doc: (id: string) => createDocRef(name, id),
      where: (field: string, op: string, value: unknown) => createQuery(name, { field, op, value }),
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
  };
}
