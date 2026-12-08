import { loadArtwork } from './renderer.js?v=mobile2';

// Mirroring each neighbor keeps the edges joined when a swatch repeats.
export function drawPaper(ctx, width, height, source, fallback) {
  const image = source && loadArtwork(source);
  if (!image?.naturalWidth && !fallback) return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  if (image?.naturalWidth) {
    const tile = Math.max(1, Math.ceil(Math.min(width, height) * .84));
    for (let row = 0; row * tile < height; row++) {
      for (let col = 0; col * tile < width; col++) {
        ctx.save();
        ctx.translate((col + col % 2) * tile, (row + row % 2) * tile);
        ctx.scale(col % 2 ? -1 : 1, row % 2 ? -1 : 1);
        ctx.drawImage(image, 0, 0, tile, tile);
        ctx.restore();
      }
    }
  }
  if (fallback) {
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}
