import { cutoutsByCategory } from './cutout-catalog.js';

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
const illustratedOrnaments = treeStyles.flatMap(([style, name]) =>
  ornamentNames.map((label, cell) => ({
    id: `${style}-${cell}`, label: `${name} · ${label}`, cell,
    image: `./assets/handdrawn/${style}-ornaments.png`
  })));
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
const stars = treeStyles.map(([style, name]) => ({
  id: `star-${style}-2`,
  style,
  label: `${name} · 金八芒星`,
  image: `./assets/stars/${style}-2.png`
}));

// Old links with the cropped star use the intact star in the same style.
export const legacyStarDesigns = stars.map(star => ({
  ...star, id: `star-${star.style}-1`
}));

const objectCategories = [
  ['round-lights', '圆形彩灯'],
  ['spindle-lights', '梭形彩灯', [0, 1]],
  ['stockings', '袜子', [2, 3, 4]],
  ['cats', '圣诞猫猫'],
  ['bells', '铃铛', [6]],
  ['stars', '星星'],
  ['bows', '蝴蝶结'],
  ['snowflakes', '雪花'],
  ['gifts', '礼物盒', [5]],
  ['garlands', '灯串'],
  ['sweets', '糖果与饼干'],
  ['snowmen', '小雪人', [7]],
  ['gingerbread-houses', '姜饼屋', [8]],
  ['animals', '动物挂件'],
  ['pinecones-and-acorns', '松果与橡果'],
  ['greenery', '枝叶与浆果'],
  ['hearts', '爱心'],
  ['orange-slices', '橙片'],
  ['mushrooms', '蘑菇'],
  ['other', '其他挂件']
];

export const ornamentGroups = [
  ...objectCategories.map(([id, name, cells = []]) => ({
    id, name,
    items: [
      ...(cutoutsByCategory[name] ?? []).map(([number, label]) => ({
        id: `cutout-${number}`, label, thumbnail: Number(number) - 1,
        image: `./assets/cutouts/${number}.png`
      })),
      ...illustratedOrnaments.filter(item => cells.includes(item.cell)),
      ...(id === 'stars' ? stars : [])
    ]
  })),
  { id: 'emoji', name: 'Emoji', items: catalog },
  { id: 'paper', name: '背景', items: paperPatterns },
  { id: 'custom', name: '自绘', items: [] }
];
