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
const patternNames = [
  ['松枝', '红果', '飘雪', '小松树'],
  ['雪团', '松枝', '星芒', '红点'],
  ['圆点', '圆角三角', '菱星', '弧纹'],
  ['薄雪', '松针', '红点', '花十字'],
  ['卷针', '墨点', '弯月', '尖菱'],
  ['雪花', '小松树', '珠十字', '三珠'],
  ['三角片', '菱形片', '冰十字', '霜晶']
];
export const paperPatterns = treeStyles.flatMap(([style, name], index) =>
  patternNames[index].map((pattern, position) => {
    const id = `${style}-${position + 1}`;
    return { id, style, label: `${name} · ${pattern}`, image: `./assets/patterns/${id}.jpg` };
  }));
const stars = treeStyles.flatMap(([style, name]) =>
  ['金五角星', '金八芒星'].map((shape, position) => ({
    id: `star-${style}-${position + 1}`,
    style,
    label: `${name} · ${shape}`,
    image: `./assets/stars/${style}-${position + 1}.png`
  })));
export const ornamentGroups = [
  ...treeStyles.map(([id, name]) => ({
    id, name,
    items: ornamentNames.map((label, cell) => ({
      id: `${id}-${cell}`, label, cell,
      image: `./assets/handdrawn/${id}-ornaments.png`
    }))
  })),
  { id: 'emoji', name: 'Emoji', items: catalog },
  { id: 'stars', name: '星星', items: stars },
  { id: 'paper', name: '背景', items: paperPatterns },
  { id: 'custom', name: '自绘', items: [] }
];
