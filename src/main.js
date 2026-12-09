import { ornamentGroups, treeStyles } from './game/catalog.js?v=stickers1';
import { cutoutThumbnails } from './game/cutout-catalog.js';
import { state, addOrnament, selected, removeSelected } from './game/state.js?v=mobile4';
import { loadArtwork, waitForArtwork } from './render/artwork.js?v=mobile4';
import { drawSceneBase, drawSceneStickers } from './render/renderer.js?v=mobile4';
import { drawPaper } from './render/paper.js?v=mobile4';
import { setupCards } from './platform/card-ui.js?v=mobile4';
import { closeDialog, showDialog } from './platform/dialog.js?v=mobile2';

const canvas=document.querySelector('#scene');
const ctx=canvas.getContext('2d');
const baseLayer = document.createElement('canvas');
const baseContext = baseLayer.getContext('2d');
let baseKey = null;
let frame = 0;
let sceneWidth = 0;
let sceneHeight = 0;
const tray=document.querySelector('#tray');
let gesture=null,preview=null;
const backgrounds = new Map();
const decorationHistory = new Map();
const undoDecoration = document.querySelector('#undoDecoration');
const treeMessage = document.querySelector('#treeMessage');
const treeStatus = document.querySelector('#treeStatus');
const retryTree = document.querySelector('#retryTree');

function showCurrentTree() {
  const source = state.customTrees[state.treeIndex];
  if (loadArtwork(source).naturalWidth) {
    treeMessage.hidden = true;
  } else {
    treeMessage.hidden = false;
    treeStatus.textContent = '正在加载手绘树…';
    retryTree.hidden = true;
    waitForArtwork(source).then(loaded => {
      if (source !== state.customTrees[state.treeIndex]) return;
      treeMessage.hidden = loaded;
      treeStatus.textContent = '这棵树暂时加载失败';
      retryTree.hidden = loaded;
      render();
    });
  }
  render();
}

retryTree.onclick = showCurrentTree;

function captureDecoration() {
  return {
    ornaments: state.ornaments.map(item => ({ ...item })),
    selectedId: state.selectedId,
    paper: backgrounds.get(state.treeIndex)
  };
}

function refreshUndoDecoration() {
  undoDecoration.disabled = !decorationHistory.get(state.treeIndex)?.length;
}

function rememberDecoration(before = captureDecoration()) {
  const history = decorationHistory.get(state.treeIndex) ?? [];
  history.push(before);
  if (history.length > 50) history.shift();
  decorationHistory.set(state.treeIndex, history);
  refreshUndoDecoration();
}

function restoreDecoration(before) {
  state.ornaments = before.ornaments;
  state.selectedId = before.selectedId;
  if (before.paper) backgrounds.set(state.treeIndex, before.paper);
  else backgrounds.delete(state.treeIndex);
}

undoDecoration.onclick = () => {
  if (gesture) return;
  const before = decorationHistory.get(state.treeIndex)?.pop();
  if (!before) return;
  restoreDecoration(before);
  syncPaperButtons();
  refreshUndoDecoration();
  render();
};

function resize(){
  const { width, height } = canvas.getBoundingClientRect();
  if (width === sceneWidth && height === sceneHeight) return;
  if (!width || !height) return;
  const maxDpr = /MicroMessenger/i.test(navigator.userAgent) ? 1.5 : 2;
  const dpr = Math.min(devicePixelRatio || 1, maxDpr);
  sceneWidth = width;
  sceneHeight = height;
  canvas.width = baseLayer.width = Math.max(1, Math.round(width * dpr));
  canvas.height = baseLayer.height = Math.max(1, Math.round(height * dpr));
  for (const layer of [ctx, baseContext]) {
    layer.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }
  baseKey = null;
  render();
}
function render(){
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (!sceneWidth || !sceneHeight) return;
    const tree = state.customTrees[state.treeIndex];
    const paper = backgrounds.get(state.treeIndex)?.image;
    const key = [
      tree, loadArtwork(tree).naturalWidth,
      paper, paper && loadArtwork(paper, render).naturalWidth
    ].join('|');
    // The tree and paper only need to be drawn again when their artwork or size changes.
    if (baseKey !== key) {
      baseContext.clearRect(0, 0, sceneWidth, sceneHeight);
      drawSceneBase(baseContext, sceneWidth, sceneHeight, tree);
      drawPaper(baseContext, sceneWidth, sceneHeight, paper);
      baseKey = key;
    }
    ctx.clearRect(0, 0, sceneWidth, sceneHeight);
    ctx.drawImage(baseLayer, 0, 0, sceneWidth, sceneHeight);
    drawSceneStickers(ctx, sceneWidth, sceneHeight, state.ornaments, state.selectedId, true, preview);
  });
}
function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,nx:(e.clientX-r.left)/r.width,ny:(e.clientY-r.top)/r.height}}
function hit(p){for(let i=state.ornaments.length-1;i>=0;i--){const o=state.ornaments[i],dx=p.x-o.x*canvas.clientWidth,dy=p.y-o.y*canvas.clientHeight,c=Math.cos(o.rotation),s=Math.sin(o.rotation),lx=dx*c+dy*s,ly=-dx*s+dy*c,h=Math.max(26,o.size*canvas.clientWidth*.64);if(Math.abs(lx)<=h+18&&Math.abs(ly)<=h+18){const near=Math.hypot(Math.abs(lx)-h,Math.abs(ly)-h)<=22,corner=near?(lx<0?(ly<0?0:2):(ly<0?1:3)):-1;return{o,corner,dx,dy}}}return null}
const categories=document.createElement('nav');
categories.className='ornament-categories';
categories.setAttribute('aria-label','装饰品分类');
tray.before(categories);
let activeGroup=ornamentGroups[0].id;

function paintSprite(icon, source) {
  icon.className = 'ornament-sprite';
  icon.textContent = '✦';
  const show = image => {
    icon.style.backgroundImage = `url("${image.src}")`;
    icon.textContent = '';
  };
  const image = loadArtwork(source, show);
  if (image.naturalWidth) show(image);
}

function loadCutoutThumbnails() {
  const show = image => {
    tray.style.setProperty('--cutout-sheet', `url("${image.src}")`);
    tray.classList.add('has-cutout-sheet');
    render();
  };
  const image = loadArtwork(cutoutThumbnails.image, show);
  if (image.naturalWidth) show(image);
}

function addCard(item){
  const card=document.createElement('button');
  card.className='ornament-card';
  card.type='button';
  card.title=item.label||'拖到树上';
  if(item.image){
    const icon=document.createElement('span');
    if (item.thumbnail !== undefined) {
      const { columns, rows } = cutoutThumbnails;
      const column = item.thumbnail % columns;
      const row = Math.floor(item.thumbnail / columns);
      icon.className = 'ornament-sprite cutout-sprite';
      icon.textContent = '✦';
      icon.setAttribute('aria-hidden', 'true');
      icon.style.backgroundSize = `${columns * 100}% ${rows * 100}%`;
      icon.style.backgroundPosition = `${column / (columns - 1) * 100}% ${row / (rows - 1) * 100}%`;
      card.setAttribute('aria-label', item.label);
    } else if(item.cell===undefined){
      const image=document.createElement('img');
      image.src=item.image;
      image.loading='lazy';
      image.alt=item.label || '自绘装饰';
      icon.append(image);
    }else{
      paintSprite(icon, item.image);
      icon.style.backgroundPosition=`${item.cell%3*50}% ${Math.floor(item.cell/3)*50}%`;
      card.setAttribute('aria-label',item.label);
    }
    card.append(icon);
  }else card.textContent=item.emoji;
  card.onpointerdown=e=>{
    if(gesture || (e.pointerType==='mouse'&&e.button!==0))return;
    preview={...item,x:.5,y:.55,size:.075,rotation:0};
    if (item.image) loadArtwork(item.image, render);
    gesture={kind:'new', pointerId:e.pointerId};
    e.preventDefault();
  };
  tray.append(card);
}

function addPaperCard(pattern) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'ornament-card paper-card';
  button.dataset.paper = pattern?.id ?? '';
  button.title = pattern?.label ?? '无花纹';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-pressed', pattern === backgrounds.get(state.treeIndex));
  if (pattern) {
    const sample = document.createElement('img');
    sample.src = pattern.image;
    sample.alt = '';
    sample.loading = 'lazy';
    button.append(sample);
  } else button.textContent = '无花纹';
  button.onclick = () => {
    if (gesture || pattern === backgrounds.get(state.treeIndex)) return;
    rememberDecoration();
    if (pattern) {
      backgrounds.set(state.treeIndex, pattern);
      loadArtwork(pattern.image, render);
    } else backgrounds.delete(state.treeIndex);
    syncPaperButtons();
    render();
  };
  tray.append(button);
}

function syncPaperButtons() {
  if (activeGroup !== 'paper') return;
  const paperId = backgrounds.get(state.treeIndex)?.id ?? '';
  for (const swatch of tray.children) {
    swatch.setAttribute('aria-pressed', swatch.dataset.paper === paperId);
  }
}

function selectGroup(id){
  activeGroup=id;
  for(const button of categories.children)button.setAttribute('aria-pressed',button.dataset.group===id);
  tray.replaceChildren();
  const { items } = ornamentGroups.find(group=>group.id===id);
  if (id === 'paper' || id === 'stars') {
    const style = treeStyles[state.treeIndex]?.[0];
    const addItem = id === 'paper' ? addPaperCard : addCard;
    if (id === 'paper') addPaperCard();
    items.filter(item => item.style === style).forEach(addItem);
    items.filter(item => item.style !== style).forEach(addItem);
  } else items.forEach(addCard);
  tray.scrollLeft=0;
}

for(const group of ornamentGroups){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=group.name;
  button.dataset.group=group.id;
  button.onclick=()=>selectGroup(group.id);
  categories.append(button);
}
selectGroup(activeGroup);
showCurrentTree();
loadCutoutThumbnails();

canvas.onpointerdown = event => {
  if (gesture || (event.pointerType === 'mouse' && event.button !== 0)) return;
  const press = point(event);
  const found = hit(press);
  const before = captureDecoration();
  state.selectedId = found?.o.instanceId ?? null;
  if (!found) {
    render();
    return;
  }
  const { o: ornament, dx, dy } = found;
  const corner = before.selectedId === ornament.instanceId ? found.corner : -1;
  if (corner === 0 || corner === 3) {
    rememberDecoration(before);
    if (corner === 3) removeSelected();
    else {
      const copy = addOrnament(ornament, ornament.x + .02, ornament.y + .02);
      Object.assign(copy, { ...ornament, instanceId: copy.instanceId, x:copy.x, y:copy.y });
    }
  } else {
    const initial = { ...ornament };
    const kind = corner === 1 ? 'rotate' : corner === 2 ? 'scale' : 'move';
    gesture = {
      kind, ornament, before, initial, pointerId: event.pointerId,
      angle: Math.atan2(dy, dx), distance: Math.max(Math.hypot(dx, dy), 1),
      offsetX: press.nx - ornament.x, offsetY: press.ny - ornament.y
    };
    canvas.setPointerCapture(event.pointerId);
  }
  render();
};

window.addEventListener('pointermove', event => {
  if (event.pointerId !== gesture?.pointerId) return;
  const moved = point(event);
  const { kind, ornament, initial } = gesture;
  if (kind === 'new') {
    preview.x = moved.nx;
    preview.y = moved.ny;
  } else if (kind === 'move') {
    ornament.x = moved.nx - gesture.offsetX;
    ornament.y = moved.ny - gesture.offsetY;
  } else {
    const dx = moved.x - ornament.x * canvas.clientWidth;
    const dy = moved.y - ornament.y * canvas.clientHeight;
    if (kind === 'rotate') ornament.rotation = initial.rotation + Math.atan2(dy, dx) - gesture.angle;
    else ornament.size = Math.max(.035, Math.min(.22, initial.size * Math.hypot(dx, dy) / gesture.distance));
  }
  render();
});

window.addEventListener('pointerup', event => {
  if (event.pointerId !== gesture?.pointerId) return;
  if (gesture.kind === 'new') {
    const { nx, ny } = point(event);
    if (nx >= 0 && nx <= 1 && ny > .03 && ny < .94) {
      rememberDecoration();
      addOrnament(preview, nx, ny);
    }
  } else if (['x', 'y', 'size', 'rotation'].some(key => gesture.ornament[key] !== gesture.initial[key])) {
    rememberDecoration(gesture.before);
  }
  preview = gesture = null;
  render();
});

window.addEventListener('pointercancel', event => {
  if (event.pointerId !== gesture?.pointerId) return;
  if (gesture.before) restoreDecoration(gesture.before);
  preview = gesture = null;
  render();
});
function switchTree(direction){
  if (gesture) return;
  state.treeIndex=(state.treeIndex+direction+state.trees.length)%state.trees.length;
  state.selectedId=null;
  showCurrentTree();
  if (activeGroup === 'paper' || activeGroup === 'stars') selectGroup(activeGroup);
  refreshUndoDecoration();
  render();
}
document.querySelector('#prevTree').onclick=()=>switchTree(-1);
document.querySelector('#nextTree').onclick=()=>switchTree(1);
window.addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.target.matches?.('input, textarea, [contenteditable]')) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && selected() && !gesture) {
    rememberDecoration();
    removeSelected();
    render();
  }
});

const drawDialog = document.querySelector('#drawDialog');
const drawCanvas = document.querySelector('#drawCanvas');
const drawContext = drawCanvas.getContext('2d', { willReadFrequently: true });
const undoDrawing = document.querySelector('#undoDrawing');
const drawingHistory = [];
let stroke = null;
let hasInk = false;
let drawMode = 'ornament';
let brush = 'fine';

function rememberDrawing() {
  drawingHistory.push({
    ink: drawContext.getImageData(0, 0, drawCanvas.width, drawCanvas.height),
    hasInk
  });
  if (drawingHistory.length > 40) drawingHistory.shift();
  undoDrawing.disabled = false;
}

function clearDrawing() {
  drawContext.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
  hasInk = false;
}

function beginDrawing(mode) {
  drawMode = mode;
  document.querySelector('#drawTitle').textContent = mode === 'tree' ? '画颗树' : '画个装饰';
  drawingHistory.length = 0;
  stroke = null;
  undoDrawing.disabled = true;
  clearDrawing();
  showDialog(drawDialog);
}

function drawingPoint(event) {
  const rect = drawCanvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * drawCanvas.width / rect.width,
    y: (event.clientY - rect.top) * drawCanvas.height / rect.height
  };
}

function paint(next) {
  const { x, y } = next;
  drawContext.save();
  drawContext.strokeStyle = drawContext.fillStyle = stroke.color;
  drawContext.globalAlpha = stroke.brush === 'soft' ? .42 : 1;
  drawContext.lineWidth = stroke.brush === 'fine' ? 5 : stroke.brush === 'soft' ? 18 : 7;
  drawContext.lineCap = 'round';
  drawContext.beginPath();
  if (stroke.last) {
    drawContext.moveTo(stroke.last.x, stroke.last.y);
    drawContext.lineTo(x, y);
    drawContext.stroke();
  } else {
    drawContext.arc(x, y, drawContext.lineWidth / 2, 0, Math.PI * 2);
    drawContext.fill();
  }
  if (stroke.brush === 'sparkle') {
    for (let i = 0; i < 4; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 4 + Math.random() * 11;
      drawContext.beginPath();
      drawContext.arc(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1.5, 0, Math.PI * 2);
      drawContext.fill();
    }
  }
  drawContext.restore();
  stroke.last = next;
  hasInk = true;
}

drawCanvas.onpointerdown = event => {
  if (stroke || (event.pointerType === 'mouse' && event.button !== 0)) return;
  rememberDrawing();
  stroke = { pointerId: event.pointerId, color: document.querySelector('#drawColor').value, brush };
  drawCanvas.setPointerCapture(event.pointerId);
  paint(drawingPoint(event));
};
drawCanvas.onpointermove = event => {
  if (event.pointerId === stroke?.pointerId) paint(drawingPoint(event));
};
function endStroke(event) {
  if (event.pointerId === stroke?.pointerId) stroke = null;
}
drawCanvas.onpointerup = drawCanvas.onpointercancel = drawCanvas.onlostpointercapture = endStroke;

undoDrawing.onclick = () => {
  if (stroke) return;
  const previous = drawingHistory.pop();
  if (!previous) return;
  drawContext.putImageData(previous.ink, 0, 0);
  hasInk = previous.hasInk;
  undoDrawing.disabled = drawingHistory.length === 0;
};
document.querySelector('#clearDrawing').onclick = () => {
  if (stroke || !hasInk) return;
  rememberDrawing();
  clearDrawing();
};
const brushButtons = document.querySelectorAll('[data-brush]');
for (const button of brushButtons) {
  button.onclick = () => {
    brush = button.dataset.brush;
    for (const item of brushButtons) item.classList.toggle('active', item === button);
  };
}
document.querySelector('#drawOpen').onclick = () => beginDrawing('ornament');
document.querySelector('#drawTreeOpen').onclick = () => beginDrawing('tree');
document.querySelector('#saveDrawing').onclick = () => {
  if (stroke) return;
  const image = drawCanvas.toDataURL('image/png');
  if (drawMode === 'tree') {
    state.trees.push([]);
    state.customTrees.push(image);
    state.treeIndex = state.trees.length - 1;
    state.selectedId = null;
    refreshUndoDecoration();
    showCurrentTree();
  } else {
    ornamentGroups.find(group => group.id === 'custom').items.push({ id: `custom-${Date.now()}`, image, emoji: '🎨' });
    selectGroup('custom');
  }
  render();
  closeDialog(drawDialog);
};
for (const button of document.querySelectorAll('[data-close]')) {
  button.onclick = () => closeDialog(document.getElementById(button.dataset.close));
}

setupCards(() => {
  const { width, height } = canvas.getBoundingClientRect();
  return {
    width, height, treeIndex: state.treeIndex,
    tree: state.customTrees[state.treeIndex],
    paper: backgrounds.get(state.treeIndex),
    ornaments: state.ornaments.map(ornament => ({ ...ornament }))
  };
});
if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(canvas);
else window.addEventListener('resize', resize);
resize();
