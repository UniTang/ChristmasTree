import { legacyStarDesigns, ornamentGroups, paperPatterns, treeStyles } from '../game/catalog.js?v=stickers1';
import { loadArtwork } from '../render/artwork.js?v=mobile4';
import { exportRatios } from './image-export.js?v=mobile4';
import { packStickers, unpackStickers } from './card-stickers.js';

const sharedDesigns = ornamentGroups.filter(group => !['custom', 'paper'].includes(group.id))
  .flatMap(group => group.items);
const designs = new Map([...sharedDesigns, ...legacyStarDesigns].map(item => [item.id, item]));
const treeSources = treeStyles.map(([id]) => `./assets/handdrawn/${id}-tree.png`);
const safeImage = /^data:image\/(?:png|webp);base64,[\w+/=]+$/;
const maxTokenLength = 32000;
const preferredLinkLength = 1800;

function inlineImage(source, maxEdge) {
  const image = loadArtwork(source);
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const thumbnail = document.createElement('canvas');
  thumbnail.width = Math.max(1, Math.round(image.naturalWidth * scale));
  thumbnail.height = Math.max(1, Math.round(image.naturalHeight * scale));
  thumbnail.getContext('2d').drawImage(image, 0, 0, thumbnail.width, thumbnail.height);
  return thumbnail.toDataURL('image/webp', .78);
}

function encode(data) {
  return btoa(Array.from(new TextEncoder().encode(JSON.stringify(data)), byte => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function createCardLink(card, base = location.href) {
  const sketches = [...new Set([card.tree, ...card.ornaments.map(item => item.image)]
    .filter(source => source?.startsWith('data:image/')))];
  const builtinTree = treeSources.indexOf(card.tree);
  const tree = builtinTree >= 0 ? builtinTree : card.tree ? ['sketch', sketches.indexOf(card.tree)] : card.treeIndex;
  const ornaments = card.ornaments.map(item => [
    designs.has(item.type) ? item.type : sketches.indexOf(item.image),
    ...[item.x, item.y, item.size, item.rotation % (Math.PI * 2)].map(value => Math.round(value * 10000))
  ]);
  const dimensions = [Math.round(card.width), Math.round(card.height)];
  const packed = packStickers(ornaments);
  const url = new URL(base);
  url.search = '';
  url.hash = '';
  let longToken;
  for (const maxEdge of sketches.length ? [192, 112, 64] : [192]) {
    const token = encode([packed === null ? 1 : 2, dimensions, card.ratio, card.to, card.from, tree, packed ?? ornaments,
      sketches.map(source => inlineImage(source, source === card.tree ? maxEdge : maxEdge * .65)), card.paper?.id ?? null]);
    if (url.href.length + token.length + 6 <= preferredLinkLength) {
      url.searchParams.set('card', token);
      return url.href;
    }
    if (token.length <= maxTokenLength && !longToken) longToken = token;
  }
  if (longToken) {
    url.hash = `card=${longToken}`;
    return url.href;
  }
  throw new Error('这张贺卡的自绘内容较多，分享链接太长。可以先保存图片分享。');
}

export function getCardToken(url) {
  return url.searchParams.get('card') || new URLSearchParams(url.hash.slice(1)).get('card');
}

export function readCardLink(locationPart) {
  const token = typeof locationPart === 'string'
    ? new URLSearchParams(locationPart.slice(1)).get('card')
    : getCardToken(locationPart);
  if (!token) return null;
  if (token.length > maxTokenLength || !/^[\w-]+$/.test(token)) throw new Error('Invalid card');
  const raw = atob(token.replace(/-/g, '+').replace(/_/g, '/'));
  const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, char => char.charCodeAt(0))));
  // Early links only had the two plain trees and a list of Emoji stickers.
  const legacy = [0, 1].includes(data?.tree) && Array.isArray(data.ornaments);
  const card = legacy ? [1, [600, 800], '3:4', '', '', treeSources.length + data.tree,
    data.ornaments.map(item => [item.type, ...[item.x, item.y, item.size, item.rotation].map(value => Math.round(value * 10000))]), []] : data;
  if (!Array.isArray(card) || ![1, 2].includes(card[0])) throw new Error('Unknown card format');
  const [version, dimensions, ratio, to, from, tree, stickerData, sketches, paperId] = card;
  const ornaments = version === 2 ? unpackStickers(stickerData) : stickerData;
  const [width, height] = dimensions;
  if (![width, height].every(value => Number.isInteger(value) && value > 0 && value <= 5000)
    || !exportRatios.includes(ratio)
    || ![to, from].every(value => typeof value === 'string' && value.length <= 32)
    || !Array.isArray(ornaments) || !Array.isArray(sketches)
    || !sketches.every(value => typeof value === 'string' && safeImage.test(value))) {
    throw new Error('Invalid card');
  }
  let treeSource;
  let treeIndex = 0;
  if (Array.isArray(tree) && tree[0] === 'sketch' && sketches[tree[1]]) treeSource = sketches[tree[1]];
  else if (Number.isInteger(tree) && tree >= 0 && tree <= treeSources.length + 1) {
    // Links that used a retired tree still open with an illustrated tree.
    treeIndex = tree < treeSources.length ? tree : tree - treeSources.length;
    treeSource = treeSources[treeIndex];
  } else throw new Error('Invalid tree');

  const stickers = ornaments.map(([id, ...numbers]) => {
    const design = typeof id === 'string' ? designs.get(id) : sketches[id] && { image: sketches[id] };
    if (!design || numbers.length !== 4 || !numbers.every(value => Number.isInteger(value) && Math.abs(value) < 100000)) {
      throw new Error('Invalid ornament');
    }
    const [x, y, size, rotation] = numbers.map(value => value / 10000);
    if (size <= 0 || size > 1) throw new Error('Invalid ornament size');
    return { ...design, x, y, size, rotation };
  });
  const paper = paperPatterns.find(pattern => pattern.id === paperId);
  return { width, height, ratio, to, from, tree: treeSource, treeIndex, ornaments: stickers, paper };
}
