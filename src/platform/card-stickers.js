import { catalog, treeStyles } from '../game/catalog.js?v=stickers1';

const ids = new Map();
// Separate ranges keep a published link stable as more artwork is added.
catalog.forEach((item, index) => ids.set(index, item.id));
treeStyles.forEach(([style], index) => {
  for (let cell = 0; cell < 9; cell++) ids.set(100 + index * 9 + cell, `${style}-${cell}`);
  for (let variant = 1; variant <= 2; variant++) {
    ids.set(300 + index * 2 + variant, `star-${style}-${variant}`);
  }
});
for (let number = 1; number <= 146; number++) {
  ids.set(1000 + number, `cutout-${String(number).padStart(3, '0')}`);
}
const codes = new Map([...ids].map(([code, id]) => [id, code]));
const sketchStart = 32768;
const recordSize = 10;
const halfTurn = Math.round(Math.PI * 10000);

export function packStickers(stickers) {
  const bytes = new DataView(new ArrayBuffer(stickers.length * recordSize));
  for (const [index, [id, x, y, size, rotation]] of stickers.entries()) {
    const code = Number.isInteger(id) && id >= 0 ? sketchStart + id : codes.get(id);
    const angle = rotation > halfTurn ? rotation - 2 * halfTurn
      : rotation < -halfTurn ? rotation + 2 * halfTurn : rotation;
    const values = [x, y, size, angle];
    if (code === undefined || code > 65535 ||
      values.some(value => !Number.isInteger(value) || value < -32768 || value > 32767)) return null;
    const offset = index * recordSize;
    bytes.setUint16(offset, code);
    values.forEach((value, field) => bytes.setInt16(offset + 2 + field * 2, value));
  }
  return btoa(Array.from(new Uint8Array(bytes.buffer), byte => String.fromCharCode(byte)).join(''));
}

export function unpackStickers(encoded) {
  if (typeof encoded !== 'string') throw new Error('Invalid sticker data');
  const raw = atob(encoded);
  if (raw.length % recordSize !== 0) throw new Error('Invalid sticker data');
  const bytes = new DataView(Uint8Array.from(raw, char => char.charCodeAt(0)).buffer);
  const stickers = [];
  for (let offset = 0; offset < raw.length; offset += recordSize) {
    const code = bytes.getUint16(offset);
    const id = code >= sketchStart ? code - sketchStart : ids.get(code);
    if (id === undefined) throw new Error('Unknown sticker');
    stickers.push([id, ...[2, 4, 6, 8].map(field => bytes.getInt16(offset + field))]);
  }
  return stickers;
}
