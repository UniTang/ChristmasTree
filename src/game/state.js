import { treeStyles } from './catalog.js?v=stickers1';

const illustratedTrees = treeStyles.map(([id]) => `./assets/handdrawn/${id}-tree.png`);

export const state = {
  treeIndex: 0,
  customTrees: illustratedTrees,
  trees: illustratedTrees.map(() => []),
  selectedId: null
};
Object.defineProperty(state,'ornaments',{get(){return this.trees[this.treeIndex]},set(value){this.trees[this.treeIndex]=value}});
let nextId = 1;
export function addOrnament(item, x, y) {
  const ornament = { instanceId: nextId++, type: item.id, emoji: item.emoji, image:item.image||null, cell:item.cell, color:item.color, x, y, size:.075, rotation:0 };
  state.ornaments.push(ornament); state.selectedId = ornament.instanceId; return ornament;
}
export function selected() { return state.ornaments.find(item => item.instanceId === state.selectedId) ?? null; }
export function removeSelected() { state.ornaments = state.ornaments.filter(item => item.instanceId !== state.selectedId); state.selectedId = null; }
