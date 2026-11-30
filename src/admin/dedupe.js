// Finds pictures that look the same, such as one slide exported as both PNG and JPG.

const W = 160;
const H = 90;
const STRONG = 40;          // grey-level difference that counts as a changed pixel
const MAX_CHANGED = 0.007;  // share of changed pixels still treated as the same picture
const MAX_MEAN = 4;

export function looksSame(a, b) {
  let total = 0;
  let changed = 0;
  for (let i = 0; i < a.length; i += 1) {
    const d = Math.abs(a[i] - b[i]);
    total += d;
    if (d > STRONG) changed += 1;
  }
  return total / a.length < MAX_MEAN && changed / a.length < MAX_CHANGED;
}

/** Keeps the first of each group of look-alikes; returns the positions of the others. */
export function duplicateIndexes(thumbs) {
  const kept = [];
  const repeats = [];
  thumbs.forEach((thumb, i) => {
    if (thumb && kept.some(k => looksSame(thumbs[k], thumb))) repeats.push(i);
    else if (thumb) kept.push(i);
  });
  return repeats;
}

/** Small greyscale copy of an image, or null when it cannot be loaded. */
export function thumbnail(src) {
  return new Promise(resolve => {
    const image = new window.Image();
    image.onerror = () => resolve(null);
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, W, H);
      const { data } = context.getImageData(0, 0, W, H);
      const grey = new Uint8Array(W * H);
      for (let i = 0; i < grey.length; i += 1) grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
      resolve(grey);
    };
    image.src = src;
  });
}
