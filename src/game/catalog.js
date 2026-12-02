// Catalog entries describe reusable designs; placed ornaments store their own transforms.
export const catalog = [
  { id:'ruby', emoji:'🔴', color:'#d95d54' }, { id:'gold', emoji:'🟡', color:'#efb843' },
  { id:'blue', emoji:'🔵', color:'#6ca8c8' }, { id:'bow', emoji:'🎀', color:'#e87583' },
  { id:'star', emoji:'⭐', color:'#f3c64e' }, { id:'bell', emoji:'🔔', color:'#d8a64a' },
  { id:'candy', emoji:'🍬', color:'#ed7f79' }, { id:'snow', emoji:'❄️', color:'#a9d5df' },
  { id:'heart', emoji:'❤️', color:'#df7180' }, { id:'gift', emoji:'🎁', color:'#df6e55' },
  { id:'moon', emoji:'🌙', color:'#e7c75e' }, { id:'flower', emoji:'🌼', color:'#e8b94f' }
];

export const treeStyles = [
  ['fb-001', '水墨彩'], ['fb-043', '厚涂'], ['fc-030', '几何'],
  ['fd-002', '日系'], ['fg-009', '哥特'], ['fg-025', '拼豆'], ['ff-018', '切面']
];

const ornamentNames = ['红彩灯', '黄彩灯', '红袜子', '绿袜子', '蓝袜子', '礼物盒', '铃铛', '小雪人', '姜饼屋'];
export const ornamentGroups = [
  ...treeStyles.map(([id, name]) => ({
    id, name,
    items: ornamentNames.map((label, cell) => ({
      id: `${id}-${cell}`, label, cell,
      image: `./assets/handdrawn/${id}-ornaments.png`
    }))
  })),
  { id: 'emoji', name: 'Emoji', items: catalog },
  { id: 'custom', name: '自绘', items: [] }
];
