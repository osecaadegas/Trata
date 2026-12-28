const PREFIX = "trata:form-draft:v1:";
export const DRAFT_TTL = 7 * 24 * 60 * 60 * 1000;
export function draftKey(userId, scope, record = "new") {
  return userId && scope
    ? PREFIX +
        [userId, scope, record].map((v) => encodeURIComponent(v)).join(":")
    : null;
}
export function browserStorage() {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
export function readDraft(
  key,
  initial,
  storage = browserStorage(),
  now = Date.now(),
) {
  const empty = { value: initial, restored: false, saved: false, error: false };
  if (!key) return empty;
  if (!storage) return { ...empty, error: true };
  try {
    const raw = storage.getItem(key);
    if (!raw) return empty;
    const entry = JSON.parse(raw);
    if (
      entry.version !== 1 ||
      !Number.isFinite(entry.updatedAt) ||
      now - entry.updatedAt > DRAFT_TTL ||
      !entry.value ||
      typeof entry.value !== "object" ||
      Array.isArray(entry.value)
    ) {
      storage.removeItem(key);
      return empty;
    }
    // Only restore the current form's fields, retaining defaults for added fields.
    const value = { ...initial };
    for (const [field, fallback] of Object.entries(initial)) {
      const saved = entry.value[field];
      if (
        saved !== undefined &&
        (fallback === null ||
          (Array.isArray(fallback)
            ? Array.isArray(saved)
            : typeof saved === typeof fallback))
      )
        value[field] = saved;
    }
    return { value, restored: true, saved: true, error: false };
  } catch {
    return { ...empty, error: true };
  }
}
export function writeDraft(
  key,
  value,
  storage = browserStorage(),
  now = Date.now(),
) {
  if (!key) return true;
  try {
    if (!storage) return false;
    storage.setItem(key, JSON.stringify({ version: 1, updatedAt: now, value }));
    return true;
  } catch {
    return false;
  }
}
export function removeDraft(key, storage = browserStorage()) {
  if (!key) return true;
  try {
    if (!storage) return false;
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
const queues = new Map();
function fileOperation(key, action) {
  const task = (queues.get(key) || Promise.resolve())
    .catch(() => {})
    .then(async () => {
      if (typeof indexedDB === "undefined")
        throw new Error("Photo draft storage unavailable");
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open("trata-form-drafts", 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore("files");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () =>
          reject(new Error("Photo draft storage is blocked"));
      });
      try {
        return await new Promise((resolve, reject) => {
          const tx = db.transaction("files", "readwrite");
          const request = action(tx.objectStore("files"));
          tx.oncomplete = () => resolve(request.result);
          tx.onerror = () => reject(tx.error);
          tx.onabort = () =>
            reject(tx.error || new Error("Photo draft storage aborted"));
        });
      } finally {
        db.close();
      }
    });
  queues.set(key, task);
  task
    .finally(() => {
      if (queues.get(key) === task) queues.delete(key);
    })
    .catch(() => {});
  return task;
}
export async function readDraftFiles(key, now = Date.now()) {
  if (!key) return [];
  const record = await fileOperation(key, (store) => store.get(key));
  if (!record) return [];
  if (
    record.version !== 1 ||
    now - record.updatedAt > DRAFT_TTL ||
    !Array.isArray(record.files)
  ) {
    await removeDraftFiles(key);
    return [];
  }
  return record.files.map(
    (f) =>
      new File([f.blob], f.name, {
        type: f.type,
        lastModified: f.lastModified,
      }),
  );
}
export function writeDraftFiles(key, files) {
  if (!key) return Promise.resolve();
  if (!files.length) return removeDraftFiles(key);
  return fileOperation(key, (store) =>
    store.put(
      {
        version: 1,
        updatedAt: Date.now(),
        files: files.map((file) => ({
          blob: file,
          name: file.name,
          type: file.type,
          lastModified: file.lastModified,
        })),
      },
      key,
    ),
  );
}
export function removeDraftFiles(key) {
  return key
    ? fileOperation(key, (store) => store.delete(key))
    : Promise.resolve();
}
