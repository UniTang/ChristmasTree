import { ornamentGroups, treeStyles } from './game/catalog.js';
import { state, addOrnament, selected, removeSelected } from './game/state.js';
import { drawScene, loadArtwork } from './render/renderer.js';
import { exportPng } from './platform/image-export.js';

const canvas=document.querySelector('#scene');
const ctx=canvas.getContext('2d');
const tray=document.querySelector('#tray');
let gesture=null,preview=null;

function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);ctx.setTransform(d,0,0,d,0,0);render()}
function render(){const r=canvas.getBoundingClientRect();drawScene(ctx,r.width,r.height,state.ornaments,state.selectedId,true,preview,state.treeIndex,state.customTrees[state.treeIndex])}
function point(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,nx:(e.clientX-r.left)/r.width,ny:(e.clientY-r.top)/r.height}}
function hit(p){for(let i=state.ornaments.length-1;i>=0;i--){const o=state.ornaments[i],dx=p.x-o.x*canvas.clientWidth,dy=p.y-o.y*canvas.clientHeight,c=Math.cos(o.rotation),s=Math.sin(o.rotation),lx=dx*c+dy*s,ly=-dx*s+dy*c,h=Math.max(26,o.size*canvas.clientWidth*.64);if(Math.abs(lx)<=h+18&&Math.abs(ly)<=h+18){const near=Math.hypot(Math.abs(lx)-h,Math.abs(ly)-h)<=22,corner=near?(lx<0?(ly<0?0:2):(ly<0?1:3)):-1;return{o,corner,dx,dy}}}return null}
const categories=document.createElement('nav');
categories.className='ornament-categories';
categories.setAttribute('aria-label','装饰品分类');
tray.before(categories);
let activeGroup=ornamentGroups[0].id;

function addCard(item){
  const card=document.createElement('button');
  card.className='ornament-card';
  card.type='button';
  card.title=item.label||'拖到树上';
  if(item.image){
    const icon=document.createElement('span');
    if(item.cell===undefined){
      const image=document.createElement('img');
      image.src=item.image;
      image.alt='自绘装饰';
      icon.append(image);
    }else{
      icon.className='ornament-sprite';
      icon.style.backgroundImage=`url("${item.image}")`;
      icon.style.backgroundPosition=`${item.cell%3*50}% ${Math.floor(item.cell/3)*50}%`;
      card.setAttribute('aria-label',item.label);
    }
    card.append(icon);
    loadArtwork(item.image,render);
  }else card.textContent=item.emoji;
  card.onpointerdown=e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    preview={...item,x:.5,y:.55,size:.075,rotation:0};
    gesture={kind:'new'};
    e.preventDefault();
  };
  tray.append(card);
}

function selectGroup(id){
  activeGroup=id;
  for(const button of categories.children)button.setAttribute('aria-pressed',button.dataset.group===id);
  tray.replaceChildren();
  ornamentGroups.find(group=>group.id===id).items.forEach(addCard);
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
loadArtwork(state.customTrees[0],render);

canvas.onpointerdown=e=>{const p=point(e),found=hit(p),wasSelected=found&&state.selectedId===found.o.instanceId;state.selectedId=found?.o.instanceId??null;if(found){const o=found.o;if(wasSelected&&found.corner===0){const copy=addOrnament(o,.5,.55);Object.assign(copy,{...o,instanceId:copy.instanceId,x:o.x+.02,y:o.y+.02});render();return}if(wasSelected&&found.corner===3){removeSelected();render();return}if(wasSelected&&found.corner===1)gesture={kind:'rotate',o,angle:Math.atan2(found.dy,found.dx),rotation:o.rotation};else if(wasSelected&&found.corner===2)gesture={kind:'scale',o,distance:Math.hypot(found.dx,found.dy),size:o.size};else gesture={kind:'move',o,dx:p.nx-o.x,dy:p.ny-o.y}}render();canvas.setPointerCapture(e.pointerId)};
window.addEventListener('pointermove',e=>{if(!gesture)return;const p=point(e);if(gesture.kind==='new'){preview.x=p.nx;preview.y=p.ny}else if(gesture.kind==='move'){gesture.o.x=p.nx-gesture.dx;gesture.o.y=p.ny-gesture.dy}else{const dx=p.x-gesture.o.x*canvas.clientWidth,dy=p.y-gesture.o.y*canvas.clientHeight;if(gesture.kind==='rotate')gesture.o.rotation=gesture.rotation+Math.atan2(dy,dx)-gesture.angle;if(gesture.kind==='scale')gesture.o.size=Math.max(.035,Math.min(.22,gesture.size*Math.hypot(dx,dy)/Math.max(gesture.distance,1)))}render()});
window.addEventListener('pointerup',e=>{if(gesture?.kind==='new'&&preview){const p=point(e);if(p.ny>.03&&p.ny<.94)addOrnament(preview,p.nx,p.ny);preview=null}gesture=null;render()});
function switchTree(direction){
  state.treeIndex=(state.treeIndex+direction+state.trees.length)%state.trees.length;
  state.selectedId=null;
  const source=state.customTrees[state.treeIndex];
  if(source)loadArtwork(source,render);
  selectGroup(treeStyles[state.treeIndex]?.[0]||'emoji');
  render();
}
document.querySelector('#prevTree').onclick=()=>switchTree(-1);document.querySelector('#nextTree').onclick=()=>switchTree(1);window.addEventListener('keydown',e=>{if((e.key==='Delete'||e.key==='Backspace')&&selected()){removeSelected();render()}});

const drawDialog=document.querySelector('#drawDialog'),drawCanvas=document.querySelector('#drawCanvas'),drawContext=drawCanvas.getContext('2d');let drawing=false,drawMode='ornament',brush='fine';
function beginDrawing(mode){drawMode=mode;document.querySelector('#drawTitle').textContent=mode==='tree'?'画颗树':'画个装饰';drawContext.clearRect(0,0,drawCanvas.width,drawCanvas.height);drawDialog.showModal()}
function paint(e,start=false){const r=drawCanvas.getBoundingClientRect(),x=(e.clientX-r.left)*drawCanvas.width/r.width,y=(e.clientY-r.top)*drawCanvas.height/r.height,color=document.querySelector('#drawColor').value;if(start){drawContext.beginPath();drawContext.moveTo(x,y);return}drawContext.strokeStyle=color;drawContext.globalAlpha=brush==='soft'?.42:1;drawContext.lineWidth=brush==='fine'?5:brush==='soft'?18:7;drawContext.lineCap='round';drawContext.lineTo(x,y);drawContext.stroke();if(brush==='sparkle'){drawContext.fillStyle=color;for(let i=0;i<4;i++){const a=Math.random()*Math.PI*2,d=4+Math.random()*11;drawContext.beginPath();drawContext.arc(x+Math.cos(a)*d,y+Math.sin(a)*d,1.5,0,Math.PI*2);drawContext.fill()}}drawContext.globalAlpha=1}
drawCanvas.onpointerdown=e=>{drawing=true;drawCanvas.setPointerCapture(e.pointerId);paint(e,true)};drawCanvas.onpointermove=e=>{if(drawing)paint(e)};drawCanvas.onpointerup=()=>drawing=false;
document.querySelectorAll('[data-brush]').forEach(button=>button.onclick=()=>{brush=button.dataset.brush;document.querySelectorAll('[data-brush]').forEach(item=>item.classList.toggle('active',item===button))});
document.querySelector('#drawOpen').onclick=()=>beginDrawing('ornament');document.querySelector('#drawTreeOpen').onclick=()=>beginDrawing('tree');document.querySelector('#clearDrawing').onclick=()=>drawContext.clearRect(0,0,drawCanvas.width,drawCanvas.height);document.querySelector('#saveDrawing').onclick=()=>{const image=drawCanvas.toDataURL('image/png');if(drawMode==='tree'){state.trees.push([]);state.customTrees.push(image);state.treeIndex=state.trees.length-1;state.selectedId=null}else{const item={id:`custom-${Date.now()}`,image,emoji:'🎨'};ornamentGroups.at(-1).items.push(item);selectGroup('custom')}loadArtwork(image,render);drawDialog.close()};document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>document.querySelector(`#${b.dataset.close}`).close());

const result=document.querySelector('#result');function makeExport(){const url=exportPng(canvas,state.ornaments,state.treeIndex,document.querySelector('#exportRatio').value,[document.querySelector('#yourName').value],state.customTrees[state.treeIndex]);document.querySelector('#preview').src=url;document.querySelector('#download').href=url}document.querySelector('#finish').onclick=()=>{document.querySelector('#shareLink').textContent='分享链接';result.showModal();makeExport()};['exportRatio','yourName'].forEach(id=>document.querySelector(`#${id}`).addEventListener('input',makeExport));document.querySelector('#close').onclick=()=>result.close();

function decodeShareState(value){try{const padded=value.replaceAll('-','+').replaceAll('_','/')+'==='.slice((value.length+3)%4);return JSON.parse(decodeURIComponent(escape(atob(padded))))}catch{return null}}
async function shareLink(){
  const link='https://unitang.github.io/ChristmasTree/';
  const button=document.querySelector('#shareLink');
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    const field=document.createElement('textarea');
    field.value=link;
    result.append(field);
    field.select();
    let copied=false;
    try { copied=document.execCommand('copy'); } catch {}
    field.remove();
    if(!copied){window.prompt('请复制游戏链接',link);return}
  }
  button.textContent='已复制';
}
document.querySelector('#shareLink').onclick=shareLink;
function showSharedCard(){const token=new URLSearchParams(location.hash.slice(1)).get('card'),shared=token&&decodeShareState(token);if(!shared)return;const sharedCanvas=document.querySelector('#sharedScene');drawScene(sharedCanvas.getContext('2d'),sharedCanvas.width,sharedCanvas.height,shared.ornaments,null,false,null,shared.tree||0,null);document.querySelector('#shareCard').showModal()}
document.querySelector('#closeShareCard').onclick=()=>document.querySelector('#shareCard').close();
showSharedCard();new ResizeObserver(resize).observe(canvas);resize();
