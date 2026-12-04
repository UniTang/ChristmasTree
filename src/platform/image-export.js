import { drawScene, loadArtwork } from '../render/renderer.js';
import { drawPaper } from '../render/paper.js';

export const exportRatios = ['3:4', '4:3', '1:1', '9:16', '16:9'];

export async function prepareArtwork({ tree, ornaments, paper }) {
  const sources = new Set([tree, paper?.image, ...ornaments.map(ornament => ornament.image)]);
  await Promise.all([...sources].filter(Boolean).map(source => loadArtwork(source).decode()));
}

export function renderCard({ width, height, ornaments, treeIndex, ratio, to, from, tree, paper }, maxEdge = 1600) {
  const [ratioWidth, ratioHeight] = ratio.split(':').map(Number);
  const output = document.createElement('canvas');
  const resolution = Math.floor(maxEdge / Math.max(ratioWidth, ratioHeight));
  output.width = ratioWidth * resolution;
  output.height = ratioHeight * resolution;
  const ctx = output.getContext('2d');

  // Fit the entire editor scene inside the card, including its horizontal padding.
  const shortEdge = Math.min(output.width, output.height);
  const margin = shortEdge * .05;
  const lettering = shortEdge * .09;
  const top = margin + (to ? lettering : 0);
  const bottom = output.height - margin - (from ? lettering : 0);
  const scale = Math.min((output.width - 2 * margin) / width, (bottom - top) / height);
  ctx.save();
  ctx.translate((output.width - width * scale) / 2, (top + bottom - height * scale) / 2);
  ctx.scale(scale, scale);
  ctx.beginPath();
  const bleed = Math.min(width, height) * .025;
  ctx.rect(-bleed, -bleed, width + bleed * 2, height + bleed * 2);
  ctx.clip();
  drawScene(ctx, width, height, ornaments, null, false, null, treeIndex, tree);
  ctx.restore();

  drawPaper(ctx, output.width, output.height, paper?.image, '#f7eee0');

  ctx.fillStyle = '#506852';
  ctx.font = `italic ${shortEdge * .075}px "Snell Roundhand", "Segoe Script", "Bradley Hand", cursive`;
  if (to) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`To ${to}`, margin, margin, output.width - 2 * margin);
  }
  if (from) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`From ${from}`, output.width - margin, output.height - margin, output.width - 2 * margin);
  }
  return output;
}
