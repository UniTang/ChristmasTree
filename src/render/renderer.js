import { cutoutThumbnails } from '../game/cutout-catalog.js';
import { loadArtwork } from './artwork.js?v=mobile4';

const TAU = Math.PI * 2;

export function drawScene(ctx, width, height, ornaments, treeSource) {
  ctx.clearRect(0, 0, width, height);
  drawSceneBase(ctx, width, height, treeSource);
  drawSceneStickers(ctx, width, height, ornaments, null, false, null);
}

export function drawSceneBase(ctx, width, height, treeSource) {
  for (let index = 0; index < 34; index++) {
    const x = (index * 137 + 31) % width;
    const y = (index * 89 + 17) % height;
    ctx.fillStyle = `rgba(255,255,255,${.25 + index % 4 * .08})`;
    ctx.beginPath();
    ctx.arc(x, y, (1 + index % 3) * width / 600, 0, TAU);
    ctx.fill();
  }
  const tree = treeSource && loadArtwork(treeSource);
  if (!tree?.naturalWidth) return;

  const heightAvailable = height * .76;
  const widthAvailable = Math.min(width * .78, heightAvailable * .82);
  const scale = Math.min(widthAvailable * 1.16 / tree.naturalWidth, heightAvailable * 1.1 / tree.naturalHeight);
  const drawWidth = tree.naturalWidth * scale;
  const drawHeight = tree.naturalHeight * scale;
  ctx.drawImage(tree, (width - drawWidth) / 2, height * .87 + heightAvailable * .12 - drawHeight, drawWidth, drawHeight);
}

export function drawSceneStickers(ctx,width,height,ornaments,selectedId,controls,preview){
 const scale=width/600;
 for(const o of ornaments){const x=o.x*width,y=o.y*height,size=o.size*width;drawSticker(ctx,o,x,y,size);if(controls&&o.instanceId===selectedId)drawControls(ctx,o,x,y,size,scale)}
 if(preview)drawSticker(ctx,preview,preview.x*width,preview.y*height,preview.size*width,.72);
}
function drawSticker(ctx,o,x,y,size,alpha=1){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(o.rotation);
  ctx.globalAlpha=alpha;
  let painted = false;
  if(o.image){
    const image=loadArtwork(o.image);
    if(image.naturalWidth){
      if(o.cell===undefined){
        const factor = size / Math.max(image.naturalWidth, image.naturalHeight);
        const w = image.naturalWidth * factor, h = image.naturalHeight * factor;
        ctx.drawImage(image,-w/2,-h/2,w,h);
      }
      else{
        const w=image.naturalWidth/3,h=image.naturalHeight/3;
        ctx.drawImage(image,(o.cell%3)*w,Math.floor(o.cell/3)*h,w,h,-size/2,-size/2,size,size);
      }
      painted = true;
    } else {
      const cutout = /^\.\/assets\/cutouts\/(\d+)\.png$/.exec(o.image);
      if (cutout) {
        const { image: source, columns, rows } = cutoutThumbnails;
        const atlas = loadArtwork(source);
        if (atlas.naturalWidth) {
          const index = Number(cutout[1]) - 1;
          const w = atlas.naturalWidth / columns, h = atlas.naturalHeight / rows;
          ctx.drawImage(atlas, index % columns * w, Math.floor(index / columns) * h, w, h,
            -size / 2, -size / 2, size, size);
          painted = true;
        }
      }
    }
  }
  if (!painted) {
    ctx.font=`${size}px sans-serif`;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(o.emoji || '✦',0,0);
  }
  ctx.restore();
}
function drawControls(ctx,o,x,y,size,scale){const half=Math.max(26,size*.64),r=Math.max(10,6.3*scale);ctx.save();ctx.translate(x,y);ctx.rotate(o.rotation);ctx.strokeStyle='#fff8e9';ctx.lineWidth=2*scale;ctx.setLineDash([5*scale,4*scale]);ctx.strokeRect(-half,-half,half*2,half*2);ctx.setLineDash([]);[[-half,-half],[half,-half],[-half,half],[half,half]].forEach(([px,py],i)=>{ctx.beginPath();ctx.arc(px,py,r,0,TAU);ctx.fillStyle='#fffaf0';ctx.fill();ctx.strokeStyle='#d77b60';ctx.stroke();ctx.fillStyle='#9d584a';ctx.font=`bold ${Math.max(12,8*scale)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';if(i===2){
  ctx.save();ctx.translate(px,py);ctx.rotate(-Math.PI/4);
  ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(5,0);
  for(const sign of [-1,1]){
    ctx.moveTo(sign*2,-3);ctx.lineTo(sign*5,0);ctx.lineTo(sign*2,3);
  }
  ctx.strokeStyle='#9d584a';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
}else ctx.fillText(['+1','↻','','×'][i],px,py)});ctx.restore()}
