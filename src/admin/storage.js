// Drafts live in IndexedDB: uploaded images quickly exceed localStorage's ~5 MB.
const run = (mode, action) => new Promise((resolve, reject) => {
  const open = indexedDB.open('portfolio-admin', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('kv');
  open.onerror = () => reject(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction('kv', mode);
    const request = action(tx.objectStore('kv'));
    tx.oncomplete = () => { open.result.close(); resolve(request.result); };
    tx.onabort = () => { open.result.close(); reject(tx.error); };
  };
});

export const loadDraft = () => run('readonly', s => s.get('draft'));
export const saveDraft = draft => run('readwrite', s => s.put(draft, 'draft'));
export const clearDraft = () => run('readwrite', s => s.delete('draft'));

const readAsDataUrl = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});

const MAX_VIDEO_MB = 20;

/** Images are resized to at most 1920px wide and re-encoded as WebP before entering the draft. */
export async function prepareUpload(file) {
  if (['video/mp4', 'video/webm'].includes(file.type)) {
    if (file.size > MAX_VIDEO_MB * 1e6) throw new Error(`Video is over ${MAX_VIDEO_MB} MB. Compress it first.`);
    return readAsDataUrl(file);
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use a JPG, PNG, WebP, MP4 or WebM file.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / bitmap.width, 4000 / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.84));
  if (!blob) throw new Error('Could not process this image.');
  return readAsDataUrl(blob);
}
