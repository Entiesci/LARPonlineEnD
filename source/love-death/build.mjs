/**
 * 把 transcript/*.json 组装成站点数据 js/data.js
 * 用法：node build.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = HERE;                                              // source/love-death/
const TR = path.join(ROOT, 'transcript');
const SITE = path.resolve(ROOT, '..', '..', 'games', 'love-death');   // 产物目录

const PAGE_DIR = {
  invitation: '1-邀请函_游戏指引',
  'alice-script': '2-角色剧本__爱丽丝剧本',
  'edward-script': '2-角色剧本__爱德华剧本',
  'npc-gardener': '人物口供__傻子园丁口供',
  'npc-tom': '人物口供__殓葬师汤姆口供',
  'npc-philip': '人物口供__神父菲利普口供',
  'npc-kent': '人物口供__管家肯特口供',
  'spy-a': '庄园密探A',
  'spy-b': '庄园密探B',
  'photo-outer': '灵堂外痕迹照片',
  'photo-room': '灵堂密室现场照片',
  'alice-letter': '爱丽丝的书信',
  'alice-memory': '爱丽丝的记忆碎片',
  'edward-letter': '爱德华的书信',
  'edward-baptism': '爱德华的教会洗礼文书',
  'edward-memory': '爱德华的记忆碎片',
  truth: '真相解析_游戏番外'
};

const DOCS = [
  {
    id: 'invitation', title: '邀请函 & 游戏指引', short: '邀请函', en: 'Invitation',
    group: 'intro', tag: '序章', noRefs: true, aliases: ['邀请函', '游戏指引', '邀请函与游戏指引']
  },
  {
    id: 'alice-script', title: '爱丽丝 · 角色剧本', short: '爱丽丝剧本', en: 'Alice',
    group: 'roles', tag: '剧本', aliases: ['爱丽丝剧本', '爱丽丝角色剧本', '爱丽丝角色剧本散页', '爱丽丝']
  },
  {
    id: 'edward-script', title: '爱德华 · 角色剧本', short: '爱德华剧本', en: 'Edward',
    group: 'roles', tag: '剧本', aliases: ['爱德华剧本', '爱德华角色剧本', '爱德华角色剧本散页', '爱德华']
  },
  {
    id: 'npc-gardener', title: '傻子园丁 · 口供', short: '傻子园丁口供', en: 'The Gardener',
    group: 'npc', tag: '口供', unit: '口供', aliases: ['傻子园丁口供', '园丁口供', '傻子园丁']
  },
  {
    id: 'npc-tom', title: '殓葬师汤姆 · 口供', short: '殓葬师汤姆口供', en: 'Tom',
    group: 'npc', tag: '口供', unit: '口供', aliases: ['殓葬师汤姆口供', '汤姆口供', '殓葬师汤姆', '殓葬师']
  },
  {
    id: 'npc-philip', title: '神父菲利普 · 口供', short: '神父菲利普口供', en: 'Philip',
    group: 'npc', tag: '口供', unit: '口供', aliases: ['神父菲利普口供', '神父菲莉普口供', '菲利普口供', '菲莉普口供', '神父菲利普', '神父菲莉普']
  },
  {
    id: 'npc-kent', title: '管家肯特 · 口供', short: '管家肯特口供', en: 'Kent',
    group: 'npc', tag: '口供', unit: '口供', aliases: ['管家肯特口供', '肯特口供', '管家肯特']
  },
  {
    id: 'alice-letter', title: '爱丽丝的书信', short: '爱丽丝的书信', en: 'Letter to Alice',
    group: 'letters', tag: '书信', aliases: ['爱丽丝书信']
  },
  {
    id: 'edward-letter', title: '爱德华的书信', short: '爱德华的书信', en: 'Letter to Edward',
    group: 'letters', tag: '书信', aliases: ['爱德华书信']
  },
  {
    id: 'edward-baptism', title: '爱德华的教会洗礼文书', short: '教会洗礼文书', en: 'Baptism Record',
    group: 'letters', tag: '文书', aliases: ['洗礼文书', '教会洗礼文书', '爱德华洗礼文书']
  },
  {
    id: 'alice-memory', title: '爱丽丝的记忆碎片', short: '爱丽丝记忆碎片', en: 'Alice · Memory',
    group: 'memory', tag: '记忆碎片', aliases: ['爱丽丝记忆碎片', '爱丽丝的记忆']
  },
  {
    id: 'edward-memory', title: '爱德华的记忆碎片', short: '爱德华记忆碎片', en: 'Edward · Memory',
    group: 'memory', tag: '记忆碎片', aliases: ['爱德华记忆碎片', '爱德华的记忆']
  },
  {
    id: 'photo-room', title: '灵堂密室现场照片', short: '密室现场照片', en: 'The Sealed Room',
    group: 'scene', tag: '照片', aliases: ['密室现场照片', '灵堂密室']
  },
  {
    id: 'photo-outer', title: '灵堂外痕迹照片', short: '灵堂外痕迹', en: 'Traces Outside',
    group: 'scene', tag: '照片', aliases: ['灵堂外痕迹', '灵堂外照片']
  },
  {
    id: 'spy-a', title: '庄园密探 A', short: '庄园密探A', en: 'Spy A',
    group: 'scene', tag: '密探', aliases: ['庄园密探A', '密探A', '庄园密探 A']
  },
  {
    id: 'spy-b', title: '庄园密探 B', short: '庄园密探B', en: 'Spy B',
    group: 'scene', tag: '密探', aliases: ['庄园密探B', '密探B', '庄园密探 B']
  },
  {
    id: 'truth', title: '真相解析 & 游戏番外', short: '真相解析', en: 'The Truth',
    group: 'finale', tag: '复盘', spoiler: true, aliases: ['真相解析', '游戏番外', '真相解析&游戏番外', '真相']
  }
];

const EXTRA_DOCS = [
  {
    id: 'card-stand', title: '人物初相识折立卡', short: '折立卡', en: 'Character Card',
    group: 'gallery', tag: '插画', single: 'assets/art/standee.jpg',
    aliases: ['人物初相识折立卡', '折立卡', '人物初相识']
  },
  {
    id: 'poster', title: '双人精美海报', short: '海报', en: 'Poster',
    group: 'gallery', tag: '插画', single: 'assets/art/poster.jpg',
    aliases: ['双人精美海报', '海报']
  }
];

const GROUPS = [
  { id: 'intro', title: '序章', desc: '邀请函与游戏指引' },
  { id: 'roles', title: '角色剧本', desc: '两位玩家的主线' },
  { id: 'npc', title: '人物口供', desc: '庄园中的人各自说了什么' },
  { id: 'letters', title: '书信与文书', desc: '纸面上的证据' },
  { id: 'memory', title: '记忆碎片', desc: '被切碎的记忆' },
  { id: 'scene', title: '现场与密探', desc: '照片与密探报告' },
  { id: 'finale', title: '复盘', desc: '游戏结束后再打开' },
  { id: 'gallery', title: '人物与海报', desc: '角色立绘与海报' }
];

const ROLES = [
  {
    id: 'alice', name: '爱丽丝', en: 'Alice', doc: 'alice-script',
    img: 'assets/art/role-alice.jpg',
    tag: '大小姐 · 探索与情感线',
    length: '探索 · 情感线'
  },
  {
    id: 'edward', name: '爱德华', en: 'Edward', doc: 'edward-script',
    img: 'assets/art/role-edward.jpg',
    tag: '庄园访客 · 角色扮演',
    length: '扮演 · 推理'
  }
];

/* ---------- 读取与规范化 ---------- */
const missing = [];
const docs = {};

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; }
}

function normBlock(b) {
  const t = b.t || b.type || 'p';
  const x = String(b.x != null ? b.x : b.text || '').replace(/\s+$/g, '').replace(/^\s+/g, '');
  if (!x) return null;
  const map = { h1: 'h1', h2: 'h2', p: 'p', quote: 'quote', note: 'note', list: 'list', sig: 'sig', caption: 'caption' };
  return { t: map[t] || 'p', x };
}

function firstText(p) {
  for (const b of p.blocks || []) {
    const t = b.t || b.text || '';
    if (t) return t;
  }
  return '';
}

for (const meta of DOCS) {
  const raw = readJson(path.join(TR, meta.id + '.json'));
  const dir = PAGE_DIR[meta.id];
  if (!raw) {
    missing.push(meta.id);
    continue;
  }
  const pages = (raw.pages || []).map((p, i) => {
    const n = p.n || i + 1;
    const blocks = (p.blocks || []).map(normBlock).filter(Boolean);
    let title = (p.title || '').trim() || (blocks.find(b => b.t === 'h1') || {}).x || '';
    title = String(title).replace(/^#+\s*/, '').trim();
    // 纯数字标题 = 剧本页上印的页码（01、02…）：单独记下来，正文里补一个小标题
    let num = '';
    if (/^\d{1,3}$/.test(title)) { num = title; title = ''; }
    if (num && !blocks.some(b => b.t === 'h1' || b.t === 'h2')) blocks.unshift({ t: 'h2', x: num });
    // 页面内嵌照片（把原本单独一页的扫描照片并到文字页里）
    const imgs = (p.images || []).map((it) => {
      const num = typeof it === 'number' ? it : it.n;
      const cap = typeof it === 'object' ? (it.caption || '') : '';
      return { src: 'assets/pages/' + dir + '/p' + String(num).padStart(2, '0') + '.jpg', caption: cap };
    }).filter(x => fs.existsSync(path.join(SITE, x.src)));
    let label = '';
    if (meta.unit) label = (n === 1 ? '封面' : meta.unit + ' ' + (n - 1));
    return {
      n,
      kind: p.kind || 'text',
      title: title.slice(0, 40),
      num,
      label,
      img: 'assets/pages/' + dir + '/p' + String(n).padStart(2, '0') + '.jpg',
      imgs,
      blocks,
      refs: (p.refs || []).filter(r => r && r.label && r.doc)
    };
  });
  // 记忆碎片编号 → 实际内容页（优先正文页，其次封面页）
  const fragCand = {};
  pages.forEach(p => {
    let num = null;
    const m = /记忆碎片\s*0*(\d+)/.exec(p.title);
    if (m) num = parseInt(m[1], 10);
    if (!num) {
      const b = (p.blocks || []).find(x => x.t === 'h1' || x.t === 'h2');
      const m2 = b ? /^0*(\d{1,2})$/.exec(String(b.x).trim()) : null;
      if (m2) num = parseInt(m2[1], 10);
    }
    if (num) (fragCand[num] = fragCand[num] || []).push(p);
  });
  const frag = {};
  if (meta.unit) {
    pages.forEach(pp => { if (pp.n > 1) frag[pp.n - 1] = pp.n; });
  }
  Object.keys(fragCand).forEach(k => {
    const list = fragCand[k].slice().sort((a, b) => {
      const ca = (a.kind === 'text' ? 10000 : 0) + a.blocks.reduce((s, x) => s + x.x.length, 0);
      const cb = (b.kind === 'text' ? 10000 : 0) + b.blocks.reduce((s, x) => s + x.x.length, 0);
      return cb - ca;
    });
    frag[k] = list[0].n;
  });
  docs[meta.id] = {
    id: meta.id,
    title: meta.title,
    short: meta.short,
    en: meta.en,
    tag: meta.tag,
    group: meta.group,
    spoiler: !!meta.spoiler,
    noRefs: !!meta.noRefs,
    aliases: meta.aliases || [],
    frag: Object.keys(frag).length ? frag : undefined,
    pages
  };
}

// 纯图片资料（折立卡 / 海报）
for (const meta of EXTRA_DOCS) {
  docs[meta.id] = {
    id: meta.id,
    title: meta.title,
    short: meta.short,
    en: meta.en,
    tag: meta.tag,
    group: meta.group,
    aliases: meta.aliases || [],
    pages: [{
      n: 1,
      kind: 'photo',
      title: meta.title,
      img: meta.single,
      blocks: [{ t: 'caption', x: meta.title }],
      refs: []
    }]
  };
}

const order = Object.keys(docs);
const groups = GROUPS.map(g => ({
  id: g.id,
  title: g.title,
  desc: g.desc,
  docs: order.filter(id => docs[id].group === g.id)
})).filter(g => g.docs.length);

const LD = {
  meta: {
    title: '爱死庄园',
    en: 'Love & Death',
    tagline: '以你之姓，冠我之名。姓名为证，生死相随。',
    players: '双人本 · 2 人',
    duration: '约 1.5 小时'
  },
  roles: ROLES,
  groups,
  order,
  docs
};

fs.mkdirSync(path.join(SITE, 'js'), { recursive: true });
const out = '/* 自动生成：node build.mjs */\nwindow.LD = ' + JSON.stringify(LD) + ';\n';
fs.writeFileSync(path.join(SITE, 'js', 'data.js'), out, 'utf8');

const totalPages = order.reduce((a, id) => a + docs[id].pages.length, 0);
const totalChars = order.reduce((a, id) => a + docs[id].pages.reduce((b, p) => b + p.blocks.reduce((c, x) => c + x.x.length, 0), 0), 0);
console.log('docs:', order.length, 'pages:', totalPages, 'chars:', totalChars, 'bytes:', out.length);
if (missing.length) console.log('MISSING transcripts:', missing.join(', '));
