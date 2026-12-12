/* ============================================================
   《爱死庄园》在线阅读 · 应用逻辑
   纯前端、无依赖、相对路径，可直接打包进 APK / WebView
   ============================================================ */
(function () {
  'use strict';

  var D = window.LD;
  var app = document.getElementById('app');

  /* ---------------- 图标 ---------------- */
  var I = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19l-7-7 7-7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    toc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    aa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18L8 6l4 12M5.4 14h5.2M15 18l3-9 3 9M15.8 15h4.4"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5V5.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>'
  };

  /* ---------------- 存储 ---------------- */
  function get(k, dflt) {
    try { var v = localStorage.getItem('ld.' + k); return v == null ? dflt : JSON.parse(v); }
    catch (e) { return dflt; }
  }
  function set(k, v) {
    try { localStorage.setItem('ld.' + k, JSON.stringify(v)); } catch (e) { }
  }

  var state = {
    theme: get('theme', 'dark'),
    fs: get('fs', 'm'),
    mode: get('mode', 'text'),
    role: get('role', null),
    progress: get('progress', {}),
    last: get('last', null)
  };

  // 允许用 ?theme=light&fs=l&mode=orig 覆盖（方便演示/截图）
  (function () {
    var qs = location.search.replace(/^\?/, '').split('&');
    qs.forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i < 0) return;
      var k = kv.slice(0, i), v = decodeURIComponent(kv.slice(i + 1));
      if (k === 'theme' && (v === 'dark' || v === 'light')) state.theme = v;
      if (k === 'fs' && (v === 's' || v === 'm' || v === 'l')) state.fs = v;
      if (k === 'mode' && (v === 'text' || v === 'orig')) state.mode = v;
    });
  })();

  var FS = { s: '16px', m: '17px', l: '19px' };
  var FS_LH = { s: '1.9', m: '1.95', l: '2.0' };

  function applyPrefs() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.style.setProperty('--fs', FS[state.fs] || FS.m);
    document.documentElement.style.setProperty('--lh', FS_LH[state.fs] || FS_LH.m);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'light' ? '#f4efe3' : '#0a0909');
  }

  /* ---------------- 工具 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function norm(s) {
    return String(s || '')
      .replace(/[\s\u00a0·・,，。.!！?？:：;；"'"'《》<>()（）\[\]]/g, '')
      .replace(/^(查看|点击查看|翻开|详见|参见|参考)/, '');
  }
  function docById(id) { return D.docs[id] || null; }
  function pageCount(doc) { return doc && doc.pages ? doc.pages.length : 0; }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }

  /* ---------------- 引用解析 ---------------- */
  var REFMAP = Object.create(null);
  var LONG_ALIASES = [];   // [{a, doc}] 供正文扫描
  var NAME_BLACKLIST = ['爱丽丝', '爱德华', '汤姆', '肯特', '菲利普', '菲莉普', '园丁'];

  function addRef(key, doc, page) {
    var k = norm(key);
    if (!k) return;
    if (!REFMAP[k]) REFMAP[k] = { doc: doc, page: page || 1 };
  }

  function buildRefs() {
    var ids = D.order || Object.keys(D.docs);
    ids.forEach(function (id) {
      var doc = D.docs[id];
      if (!doc) return;
      var titles = [doc.title, doc.short, doc.en].concat(doc.aliases || []).filter(Boolean);
      titles.forEach(function (t) {
        addRef(t, id, 1);
        addRef(String(t).replace(/的/g, ''), id, 1);
        addRef(String(t).replace(/[·・].*$/, ''), id, 1);
        addRef(String(t).replace(/[·・].*$/, '').replace(/的/g, ''), id, 1);
      });
      // 数字编号别名：爱德华记忆碎片1 … 7（按碎片编号映射到真实页）
      var base = String(doc.short || doc.title || '').replace(/[·・].*$/, '').replace(/的/g, '');
      if (doc.frag) {
        var bases = [base].concat(titles.map(function (t) {
          return String(t).replace(/[·・].*$/, '').replace(/的/g, '');
        })).filter(Boolean);
        Object.keys(doc.frag).forEach(function (k) {
          bases.forEach(function (b) { addRef(b + k, id, doc.frag[k]); });
        });
      } else {
        (doc.pages || []).forEach(function (p) {
          addRef(base + p.n, id, p.n);
        });
      }
      // 长别名（>=4 字，且不是纯人名）
      titles.forEach(function (t) {
        var a = String(t).replace(/[·・].*$/, '');
        if (a.length >= 4 && NAME_BLACKLIST.indexOf(a) < 0) LONG_ALIASES.push({ a: a, doc: id });
      });
      // 页面内显式登记
      (doc.pages || []).forEach(function (p) {
        (p.refs || []).forEach(function (r) {
          if (r && r.label && D.docs[r.doc]) addRef(r.label, r.doc, r.page || 1);
        });
      });
    });
    // 记忆碎片编号以实际内容页为准（覆盖前面登记的近似页码）
    ids.forEach(function (id) {
      var doc = D.docs[id];
      if (!doc || !doc.frag) return;
      var base = String(doc.short || doc.title || '').replace(/[·・].*$/, '').replace(/的/g, '');
      Object.keys(doc.frag).forEach(function (k) {
        REFMAP[norm(base + k)] = { doc: id, page: doc.frag[k] };
      });
    });
  }

  function resolveRef(label) {
    var k = norm(label);
    if (!k) return null;
    if (REFMAP[k]) return REFMAP[k];
    // 末尾数字 + 基础名
    var m = /^(.*?)(\d+)$/.exec(k);
    if (m && REFMAP[m[1]]) return { doc: REFMAP[m[1]].doc, page: parseInt(m[2], 10) };
    // 去掉"的"再试
    var k2 = k.replace(/的/g, '');
    if (REFMAP[k2]) return REFMAP[k2];
    // 前缀匹配（最长）
    var best = null, bestLen = 0;
    for (var key in REFMAP) {
      if (key.length >= 3 && k.indexOf(key) === 0 && key.length > bestLen) { best = REFMAP[key]; bestLen = key.length; }
    }
    return best;
  }

  function linkify(text, plain) {
    var src = String(text == null ? '' : text);
    if (plain) return esc(src);
    var re = /【([^】]{1,26})】|《([^》]{2,26})》/g;
    var out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      var label = m[1] || m[2];
      var hit = resolveRef(label);
      if (hit) {
        out += '<button class="ref" data-action="ref" data-doc="' + hit.doc + '" data-page="' + (hit.page || 1) +
          '" data-label="' + esc(label) + '">' + esc(label) + I.arrow + '</button>';
      } else {
        out += '<span class="ref ref--plain">' + esc(m[0]) + '</span>';
      }
      last = re.lastIndex;
    }
    out += esc(src.slice(last));
    return out;
  }

  /* ---------------- 路由 ---------------- */
  function parseHash() {
    var raw = (location.hash || '#/').replace(/^#\/?/, '');
    var qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var qs = qi >= 0 ? raw.slice(qi + 1) : '';
    var seg = path.split('/').filter(Boolean);
    var q = {};
    qs.split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      var k = decodeURIComponent(i >= 0 ? kv.slice(0, i) : kv);
      var v = decodeURIComponent(i >= 0 ? kv.slice(i + 1) : '');
      q[k] = v;
    });
    return { seg: seg, q: q, raw: raw };
  }

  function go(hash) { location.hash = hash; }

  // 页面内容区各自滚动（不依赖文档滚动，WebView / 内嵌面板同样可用）
  function scrollTop() {
    var els = document.querySelectorAll('.letter, .sheet-wrap, .archive, .roles, .gate, .home__inner, .reader__aside');
    for (var i = 0; i < els.length; i++) els[i].scrollTop = 0;
    try { window.scrollTo(0, 0); } catch (e) { }
  }

  /* ---------------- 通用片段 ---------------- */
  function topbar(title, meta, opts) {
    opts = opts || {};
    return '<div class="topbar">' +
      '<button class="iconbtn" data-action="back" aria-label="返回">' + I.back + '</button>' +
      '<div class="topbar__title">' + esc(title) + '</div>' +
      (meta ? '<div class="topbar__meta">' + esc(meta) + '</div>' : '') +
      (opts.actions || '') +
      '</div>';
  }

  function pagerDots(n, cur, total) {
    // 最多显示 7 个点，超出用滑动窗口
    var totalDots = Math.min(total, 9);
    var html = '';
    for (var i = 0; i < totalDots; i++) {
      var idx = total <= 9 ? i + 1 : Math.round(i * (total - 1) / (totalDots - 1)) + 1;
      html += '<i class="' + (idx === cur ? 'on' : '') + '"></i>';
    }
    return '<div class="pager">' + html + '</div>';
  }

  /* ---------------- 首页 ---------------- */
  function viewHome() {
    normalizeLast();
    var roleDoc = state.role === 'alice' ? 'alice-script' : state.role === 'edward' ? 'edward-script' : null;
    var lastMain = (state.last && isMainDoc(state.last.doc)) ? state.last : null;
    var continueDoc = lastMain ? lastMain.doc : roleDoc;
    var continuePage = lastMain ? (lastMain.page || 1) : (roleDoc ? (state.progress[roleDoc] || 1) : 1);
    var continueLabel = continueDoc ? (D.docs[continueDoc].short + ' · 第 ' + continuePage + ' 页') : '';
    var hasContinue = !!continueDoc;

    return '<div class="view home">' +
      '<div class="home__bg"></div><div class="home__veil"></div>' +
      '<a class="home__back" href="../../index.html">' + I.back + '游戏库</a>' +
      '<div class="home__inner">' +
      '<div class="home__brandrow"><img class="crest" src="assets/art/crest.png" alt=""><span>Love &amp; Death</span></div>' +
      '<div class="home__center">' +
      '<h1 class="home__title">爱死庄园</h1>' +
      '<div class="home__en">Invitation</div>' +
      '<div class="home__rule"></div>' +
      '<p class="home__tagline">以你之姓，冠我之名。<br>姓名为证，生死相随。</p>' +
      '</div>' +
      '<div class="home__meta">' +
      '<span class="chip">双人本 · 2 人</span>' +
      '<span class="chip">约 1.5 小时</span>' +
      '<span class="chip">叙诡 · 推理</span>' +
      '</div>' +
      '</div>' +
      '<div class="home__actions">' +
      '<button class="btn btn--primary" data-action="go" data-href="#/invitation">开始游戏<span class="btn__sub">先读邀请函</span></button>' +
      (hasContinue ? '<button class="btn btn--ghost" data-action="go" data-href="#/read/' + continueDoc + '?p=' + continuePage + '">继续阅读<span class="btn__sub">' + esc(continueLabel) + '</span></button>' : '') +
      '<button class="btn btn--ghost" data-action="go" data-href="#/archive">线索档案<span class="btn__sub">口供 · 书信 · 照片 · 复盘</span></button>' +
      '<div class="home__foot">双人本《爱死庄园》在线阅读版<br>请勿在游戏结束前翻阅「真相解析」</div>' +
      '</div>' +
      '</div>';
  }

  /* ---------------- 邀请函 ---------------- */
  function invitationParts(page) {
    var doc = D.docs.invitation;
    var total = pageCount(doc);
    page = clamp(page || 1, 1, total);
    var p = doc.pages[page - 1];
    var showOrig = state.mode === 'orig' || (p.kind === 'cover' && state.mode !== 'text');
    var body;
    if (showOrig) {
      body = '<figure class="letter__photo" data-action="zoom" data-src="' + p.img + '">' +
        '<img src="' + p.img + '" alt="' + esc(doc.title) + ' 第 ' + page + ' 页">' +
        '<figcaption class="pageimg__hint">点击放大</figcaption></figure>';
    } else if (p.kind === 'cover') {
      body = '<figure class="letter__cover" data-action="zoom" data-src="' + p.img + '">' +
        '<img src="' + p.img + '" alt="' + esc(doc.title) + '"></figure>' +
        '<div class="letter__hint">双人本 · 2 人 · 约 1.5 小时 · 叙诡推理</div>' +
        '<div class="letter__hint2">请先阅读邀请函内容，然后开始游戏</div>';
    } else {
      body = '<div class="prose">' + blocksHtml(p, { plain: true }) + '</div>';
    }
    return {
      doc: doc, total: total, page: page, p: p, body: body,
      cls: 'letter' + (p.kind === 'cover' && !showOrig ? ' letter--cover' : '')
    };
  }

  function invitationFootHtml(page, total) {
    var isLast = page === total;
    return '<button class="navbtn" data-action="page" data-page="' + (page - 1) + '"' + (page === 1 ? ' disabled' : '') + '>' + I.back + '上一页</button>' +
      pagerDots(total, page, total) +
      (isLast
        ? '<button class="navbtn" data-action="go" data-href="#/roles">选择角色' + I.next + '</button>'
        : '<button class="navbtn" data-action="page" data-page="' + (page + 1) + '">下一页' + I.next + '</button>');
  }

  function invitationCtaHtml(page, total) {
    if (page !== total) return '';
    return '<div class="letter__cta"><button class="btn btn--primary" data-action="go" data-href="#/roles">我已读完邀请函<span class="btn__sub">选择你的角色，进入剧本</span></button></div>';
  }

  function viewInvitation(page) {
    var parts = invitationParts(page);
    return '<div class="view flow" data-view="invitation">' +
      topbar('邀请函 & 游戏指引', parts.page + ' / ' + parts.total, {
        actions: '<button class="iconbtn" data-action="toggle-mode" aria-label="切换原件">' + I.eye + '</button>' +
          '<button class="iconbtn" data-action="toc" aria-label="目录">' + I.toc + '</button>'
      }) +
      '<div class="' + parts.cls + '">' + parts.body + '</div>' +
      '<div class="letter__foot">' + invitationFootHtml(parts.page, parts.total) + '</div>' +
      invitationCtaHtml(parts.page, parts.total) +
      '</div>';
  }

  // 翻页时只换内容，顶栏 / 底栏原地不动
  function updateInvitation(page) {
    var view = app.querySelector('[data-view="invitation"]');
    if (!view) return false;
    var parts = invitationParts(page);
    var letter = view.querySelector('.letter');
    if (!letter) return false;
    letter.className = parts.cls;
    letter.innerHTML = parts.body;
    letter.style.animation = 'none';
    void letter.offsetWidth;
    letter.style.animation = '';
    letter.scrollTop = 0;
    var foot = view.querySelector('.letter__foot');
    if (foot) foot.innerHTML = invitationFootHtml(parts.page, parts.total);
    var cta = view.querySelector('.letter__cta');
    var ctaHtml = invitationCtaHtml(parts.page, parts.total);
    if (ctaHtml) {
      if (cta) cta.outerHTML = ctaHtml; else view.insertAdjacentHTML('beforeend', ctaHtml);
    } else if (cta) {
      cta.remove();
    }
    var meta = view.querySelector('.topbar__meta');
    if (meta) meta.textContent = parts.page + ' / ' + parts.total;
    return true;
  }

  /* ---------------- 角色选择 ---------------- */
  function viewRoles() {
    var cards = (D.roles || []).map(function (r) {
      var doc = D.docs[r.doc];
      return '<button class="role-card" data-action="pick-role" data-role="' + r.id + '">' +
        '<div class="role-card__art">' +
        '<img src="' + r.img + '" alt="' + esc(r.name) + '">' +
        '<div class="role-card__overlay">' +
        '<div class="role-card__name">' + esc(r.name) + '</div>' +
        '<div class="role-card__en">' + esc(r.en) + '</div>' +
        '</div>' +
        '</div>' +
        '<div class="role-card__foot">' +
        '<span class="role-card__tag">' + esc(r.tag) + '</span>' +
        '<span class="role-card__go">' + (doc ? doc.pages.length + ' 页' : '') + I.arrow + '</span>' +
        '</div>' +
        '</button>';
    }).join('');

    return '<div class="view flow">' +
      topbar('选择角色', '2 人本') +
      '<div class="roles">' +
      '<div class="roles__head">' +
      '<img class="crest" src="assets/art/crest.png" alt="">' +
      '<h1 class="roles__title">选择你的角色</h1>' +
      '<p class="roles__desc">两位玩家请分别选择一位角色，各自阅读自己的剧本。<br>选择后直接进入该角色剧本第 1 页，可随时返回更换。</p>' +
      '</div>' +
      '<div class="role-grid">' + cards + '</div>' +
      '<p class="roles__note">爱丽丝适合喜欢探索与情感体验的玩家；爱德华适合擅长角色扮演的玩家。</p>' +
      '<button class="btn btn--quiet" data-action="go" data-href="#/invitation?p=4">← 返回邀请函</button>' +
      '</div>' +
      '</div>';
  }

  /* ---------------- 正文块渲染 ---------------- */
  function blocksHtml(p, opts) {
    var plain = !!(opts && opts.plain);
    var html = '';
    (p.blocks || []).forEach(function (b) {
      var t = b.t || b.type || 'p';
      var x = b.x || b.text || '';
      if (!x) return;
      switch (t) {
        case 'h1': html += '<h1>' + linkify(x, plain) + '</h1>'; break;
        case 'h2': html += '<h2>' + linkify(x, plain) + '</h2>'; break;
        case 'quote': html += '<div class="quote">' + linkify(x, plain) + '</div>'; break;
        case 'note': html += '<div class="note">' + linkify(x, plain) + '</div>'; break;
        case 'sig': html += '<div class="sig">' + linkify(x, plain) + '</div>'; break;
        case 'caption': html += '<div class="caption">' + linkify(x, plain) + '</div>'; break;
        case 'list':
          var m = /^(\d+[.、)]|[·•●○◦▪\-–—])\s*/.exec(x);
          var mark = m ? m[1] : '·';
          var rest = m ? x.slice(m[0].length) : x;
          html += '<div class="list"><em>' + esc(mark) + '</em><div>' + linkify(rest, plain) + '</div></div>';
          break;
        default: html += '<p>' + linkify(x, plain) + '</p>';
      }
    });
    return html;
  }

  function pageImagesHtml(p, doc) {
    return (p.imgs || []).map(function (im) {
      return '<figure class="pageimg" data-action="zoom" data-src="' + im.src + '">' +
        '<img src="' + im.src + '" alt="' + esc(doc.title) + ' 照片" loading="lazy">' +
        '<figcaption class="pageimg__hint">点击放大</figcaption></figure>' +
        (im.caption ? '<div class="caption">' + esc(im.caption) + '</div>' : '');
    }).join('');
  }

  function pageRefsHtml(p) {
    var list = [];
    var seen = {};
    (p.refs || []).forEach(function (r) {
      if (!r || !r.label || !D.docs[r.doc]) return;
      if (seen[r.doc]) return;
      seen[r.doc] = 1;
      list.push(r);
    });
    // 从正文中补全
    (p.blocks || []).forEach(function (b) {
      var txt = b.x || b.text || '';
      var re = /【([^】]{1,26})】/g, m;
      while ((m = re.exec(txt))) {
        var hit = resolveRef(m[1]);
        if (!hit || hit.doc === state.currentDoc) continue;
        if (seen[hit.doc]) continue;
        seen[hit.doc] = 1;
        list.push({ label: m[1], doc: hit.doc, page: hit.page || 1 });
      }
    });
    // 正文中直接出现的材料名（如《真相解析&游戏番外》）
    (p.blocks || []).forEach(function (b) {
      var txt = b.x || b.text || '';
      LONG_ALIASES.forEach(function (la) {
        if (txt.indexOf(la.a) < 0) return;
        if (la.doc === state.currentDoc) return;
        if (seen[la.doc]) return;
        seen[la.doc] = 1;
        list.push({ label: la.a, doc: la.doc, page: 1 });
      });
    });
    if (!list.length) return '';
    return '<div class="page-refs"><div class="page-refs__label">本页线索</div><div class="page-refs__list">' +
      list.map(function (r) {
        var d = D.docs[r.doc];
        var shortName = d.short || d.title;
        var showDoc = norm(r.label).indexOf(norm(shortName)) < 0;
        return '<button class="refcard" data-action="ref" data-doc="' + r.doc + '" data-page="' + (r.page || 1) + '" data-label="' + esc(r.label) + '">' +
          '<i>❖</i>' + esc(r.label) + (showDoc ? '<span style="color:var(--ink-3);font-size:11px">' + esc(shortName) + '</span>' : '') + '</button>';
      }).join('') +
      '</div></div>';
  }

  /* ---------------- 阅读器 ---------------- */
  function readerContentHtml(doc, page) {
    var p = doc.pages[page - 1];
    if (state.mode === 'orig') {
      return '<figure class="pageimg" data-action="zoom" data-src="' + p.img + '">' +
        '<img src="' + p.img + '" alt="' + esc(doc.title) + ' 第 ' + page + ' 页">' +
        '<figcaption class="pageimg__hint">点击放大 · 双指缩放</figcaption>' +
        '</figure>' + pageImagesHtml(p, doc);
    }
    if (p.kind === 'cover' || p.kind === 'photo') {
      return '<figure class="pageimg" data-action="zoom" data-src="' + p.img + '">' +
        '<img src="' + p.img + '" alt="' + esc(doc.title) + ' 第 ' + page + ' 页">' +
        '<figcaption class="pageimg__hint">点击放大</figcaption>' +
        '</figure>' +
        '<div class="prose" style="margin-top:18px">' + blocksHtml(p, { plain: doc.noRefs }) + '</div>' +
        pageImagesHtml(p, doc);
    }
    if (p.kind === 'blank' || (!(p.blocks || []).length && p.kind !== 'text')) {
      return '<div style="text-align:center;padding:16vh 0;color:var(--ink-3);font-family:var(--serif);letter-spacing:.3em">' +
        '<img class="crest" src="assets/art/crest.png" alt="" style="margin:0 auto 16px;opacity:.4">' +
        '<div>第 ' + page + ' 页</div></div>';
    }
    return '<div class="prose">' + blocksHtml(p, { plain: doc.noRefs }) + '</div>' + pageImagesHtml(p, doc);
  }

  function readerSheetHtml(doc, page) {
    var p = doc.pages[page - 1];
    var total = pageCount(doc);
    return '<div class="sheet__head">' +
      '<div class="sheet__doc">' + esc(doc.short || doc.title) + '</div>' +
      '<div class="sheet__no">第 ' + page + ' 页 / 共 ' + total + ' 页</div>' +
      '</div>' +
      (p.label && p.label !== '封面' ? '<div class="unit-tag">' + esc(p.label) + '</div>' : '') +
      readerContentHtml(doc, page) +
      (doc.noRefs ? '' : pageRefsHtml(p));
  }

  function readerFootHtml(doc, page) {
    var total = pageCount(doc);
    return '<button class="navbtn" data-action="page" data-page="' + (page - 1) + '"' + (page === 1 ? ' disabled' : '') + '>' + I.back + '上一页</button>' +
      '<div class="pager">' +
      '<button class="navbtn" data-action="toggle-mode" aria-label="切换原文">' + I.eye + '<span>' + (state.mode === 'orig' ? '文字' : '原文') + '</span></button>' +
      '</div>' +
      '<button class="navbtn" data-action="page" data-page="' + (page + 1) + '"' + (page === total ? ' disabled' : '') + '>下一页' + I.next + '</button>';
  }

  function viewReader(docId, page) {
    var doc = D.docs[docId];
    if (!doc) { go('#/archive'); return ''; }
    state.currentDoc = docId;
    var total = pageCount(doc);
    page = clamp(page || 1, 1, total);
    var pct = total > 1 ? ((page - 1) / (total - 1)) * 100 : 100;

    var toc = (doc.pages || []).map(function (pp) {
      var label = pp.label || pp.title || firstLine(pp) || ('第 ' + pp.n + ' 页');
      var idx = String(pp.n).padStart(2, '0');
      return '<button class="toc-item' + (pp.n === page ? ' on' : '') + '" data-action="page" data-page="' + pp.n + '">' +
        '<span>' + esc(idx) + '</span><span>' + esc(label) + '</span></button>';
    }).join('');

    return '<div class="view reader" data-doc="' + docId + '">' +
      '<div class="reader__progress" style="width:' + pct + '%"></div>' +
      topbar(doc.title, '', {
        actions: '<button class="iconbtn" data-action="toc" aria-label="目录">' + I.toc + '</button>' +
          '<button class="iconbtn" data-action="settings" aria-label="阅读设置">' + I.aa + '</button>'
      }) +
      '<div class="reader__body">' +
      '<aside class="reader__aside"><div class="aside__label">目录</div>' + toc + '</aside>' +
      '<div class="reader__main">' +
      '<div class="sheet-wrap" id="sheetWrap"><article class="sheet" id="sheet">' + readerSheetHtml(doc, page) + '</article></div>' +
      '<div class="reader__foot">' + readerFootHtml(doc, page) + '</div>' +
      '</div></div>' +
      '</div>';
  }

  // 翻页时只换书页，顶栏 / 底栏原地不动
  function updateReader(docId, page) {
    var view = app.querySelector('.reader');
    if (!view || view.getAttribute('data-doc') !== docId) return false;
    var doc = D.docs[docId];
    if (!doc) return false;
    var total = pageCount(doc);
    page = clamp(page || 1, 1, total);
    var old = view.querySelector('.sheet');
    if (!old) return false;
    var tmp = document.createElement('div');
    tmp.innerHTML = '<article class="sheet" id="sheet">' + readerSheetHtml(doc, page) + '</article>';
    old.parentNode.replaceChild(tmp.firstChild, old);
    var foot = view.querySelector('.reader__foot');
    if (foot) foot.innerHTML = readerFootHtml(doc, page);
    var bar = view.querySelector('.reader__progress');
    if (bar) bar.style.width = (total > 1 ? ((page - 1) / (total - 1)) * 100 : 100) + '%';
    var items = view.querySelectorAll('.reader__aside .toc-item');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('on', parseInt(items[i].getAttribute('data-page'), 10) === page);
    }
    var wrap = view.querySelector('.sheet-wrap');
    if (wrap) wrap.scrollTop = 0;
    state.currentDoc = docId;
    return true;
  }

  function firstLine(p) {
    var b = (p.blocks || []).find(function (x) { return (x.x || x.text || '').length > 0; });
    if (!b) return '';
    var t = (b.x || b.text || '').replace(/【[^】]*】/g, '').trim();
    return t.length > 16 ? t.slice(0, 16) + '…' : t;
  }

  /* ---------------- 档案 ---------------- */
  function viewArchive() {
    var groups = D.groups.map(function (g) {
      var docs = g.docs.map(function (id) {
        var d = D.docs[id];
        if (!d) return '';
        var thumb = d.pages && d.pages[0] ? d.pages[0].img : 'assets/art/crest.png';
        var count = pageCount(d);
        return '<button class="doc" data-action="open-doc" data-doc="' + id + '">' +
          '<div class="doc__thumb">' +
          (d.spoiler ? '<span class="doc__badge">剧透</span>' : '') +
          '<img src="' + thumb + '" alt="" loading="lazy"></div>' +
          '<div class="doc__body"><div class="doc__title">' + esc(d.title) + '</div>' +
          '<div class="doc__meta">' + (d.tag || '') + (count ? (d.tag ? ' · ' : '') + count + ' 页' : '') + '</div></div>' +
          '</button>';
      }).join('');
      return '<section class="group">' +
        '<div class="group__head"><span class="group__title">' + esc(g.title) + '</span><span class="group__line"></span>' +
        '<span class="group__count">' + g.docs.length + ' 份</span></div>' +
        '<div class="docgrid">' + docs + '</div>' +
        '</section>';
    }).join('');

    return '<div class="view flow">' +
      topbar('线索档案', '', { actions: '<button class="iconbtn" data-action="settings" aria-label="设置">' + I.aa + '</button>' }) +
      '<div class="archive">' +
      '<div class="archive__head">' +
      '<img class="crest" src="assets/art/crest.png" alt="">' +
      '<h1 class="archive__title">线索档案</h1>' +
      '<p class="archive__sub">所有剧本、口供、书信、记忆碎片与现场照片。<br>点击任意一份开始阅读，剧本中的【线索】可直接跳转。</p>' +
      '</div>' +
      groups +
      '</div>' +
      '</div>';
  }

  /* ---------------- 剧透门 ---------------- */
  function viewTruthGate() {
    return '<div class="view flow">' +
      topbar('真相解析', '剧透警告') +
      '<div class="gate">' +
      '<div class="gate__seal">剧透<br>警告</div>' +
      '<h1 class="gate__title">真相解析 &amp; 游戏番外</h1>' +
      '<p class="gate__text">这份材料写明了全部真相与每个人的秘密。<br>请确认两位玩家都已经完成游戏、并完成了推理与复盘，再打开它。</p>' +
      '<button class="btn btn--primary" data-action="go" data-href="#/read/truth?p=1" style="width:100%;max-width:320px">我已结束游戏 · 查看真相</button>' +
      '<button class="btn btn--quiet" data-action="go" data-href="#/archive">还是算了</button>' +
      '</div>' +
      '</div>';
  }

  /* ---------------- 浮层 ---------------- */
  function openSheet(html) {
    closeSheet();
    var scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.setAttribute('data-action', 'close-sheet');
    var panel = document.createElement('div');
    panel.className = 'sheetpanel';
    panel.innerHTML = html;
    document.body.appendChild(scrim);
    document.body.appendChild(panel);
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() {
    var s = document.querySelector('.scrim');
    var p = document.querySelector('.sheetpanel');
    if (s) s.remove();
    if (p) p.remove();
    document.body.style.overflow = '';
  }

  function openSettings() {
    var fsBtn = function (v, label) {
      return '<button data-action="set-fs" data-v="' + v + '" class="' + (state.fs === v ? 'on' : '') + '">' + label + '</button>';
    };
    var thBtn = function (v, label) {
      return '<button data-action="set-theme" data-v="' + v + '" class="' + (state.theme === v ? 'on' : '') + '">' + label + '</button>';
    };
    openSheet(
      '<div class="sheetpanel__grip"></div>' +
      '<div class="sheetpanel__head"><div class="sheetpanel__title">阅读设置</div>' +
      '<button class="iconbtn" data-action="close-sheet" aria-label="关闭">' + I.close + '</button></div>' +
      '<div class="sheetpanel__body">' +
      '<div class="opt-row"><span class="opt-row__label">字号</span><div class="seg">' + fsBtn('s', '小') + fsBtn('m', '中') + fsBtn('l', '大') + '</div></div>' +
      '<div class="opt-row"><span class="opt-row__label">主题</span><div class="seg">' + thBtn('dark', '夜') + thBtn('light', '纸') + '</div></div>' +
      '<div class="opt-row"><span class="opt-row__label">显示</span><div class="seg">' +
      '<button data-action="set-mode" data-v="text" class="' + (state.mode === 'text' ? 'on' : '') + '">文字</button>' +
      '<button data-action="set-mode" data-v="orig" class="' + (state.mode === 'orig' ? 'on' : '') + '">原文</button>' +
      '</div></div>' +
      '</div>'
    );
  }

  function openToc() {
    var r = parseHash();
    var docId = r.seg[0] === 'read' ? r.seg[1] : 'invitation';
    var doc = D.docs[docId];
    if (!doc) return;
    var cur = r.seg[0] === 'read' ? parseInt(r.q.p || '1', 10) : parseInt(r.q.p || '1', 10);
    var items = doc.pages.map(function (pp) {
      var label = pp.label || pp.title || firstLine(pp) || ('第 ' + pp.n + ' 页');
      var idx = String(pp.n).padStart(2, '0');
      return '<button class="toc-item' + (pp.n === cur ? ' on' : '') + '" data-action="page" data-page="' + pp.n + '">' +
        '<span>' + esc(idx) + '</span><span>' + esc(label) + '</span></button>';
    }).join('');
    openSheet(
      '<div class="sheetpanel__grip"></div>' +
      '<div class="sheetpanel__head"><div class="sheetpanel__title">' + esc(doc.title) + '</div>' +
      '<button class="iconbtn" data-action="close-sheet" aria-label="关闭">' + I.close + '</button></div>' +
      '<div class="sheetpanel__body toc-drawer">' + items + '</div>'
    );
  }

  function openZoom(src) {
    closeZoom();
    var layer = document.createElement('div');
    layer.className = 'zoomlayer';
    layer.innerHTML =
      '<div class="zoomlayer__bar"><span>第 ' + '' + '</span>' +
      '<div style="display:flex;gap:6px">' +
      '<button class="iconbtn" data-action="zoom-toggle" aria-label="放大">' + I.eye + '</button>' +
      '<button class="iconbtn" data-action="close-zoom" aria-label="关闭">' + I.close + '</button></div></div>' +
      '<div class="zoomlayer__scroll" data-action="zoom-toggle"><img src="' + src + '" alt=""></div>';
    document.body.appendChild(layer);
    document.body.style.overflow = 'hidden';
  }
  function closeZoom() {
    var z = document.querySelector('.zoomlayer');
    if (z) z.remove();
    document.body.style.overflow = '';
  }

  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 1600);
  }

  /* ---------------- 渲染 ---------------- */
  function render() {
    var r = parseHash();
    var seg = r.seg;
    var pageNo = parseInt(r.q.p || '1', 10);
    var view;

    // 同一篇文档翻页：只更新内容，顶栏/底栏不重建（不闪）
    if (seg[0] === 'read' && updateReader(seg[1], pageNo)) {
      applyPrefs();
      remember(seg[1], pageNo);
      return;
    }
    if (seg[0] === 'invitation' && updateInvitation(pageNo)) {
      applyPrefs();
      return;
    }

    if (!seg.length) view = viewHome();
    else if (seg[0] === 'invitation') view = viewInvitation(parseInt(r.q.p || '1', 10));
    else if (seg[0] === 'roles') view = viewRoles();
    else if (seg[0] === 'archive') view = viewArchive();
    else if (seg[0] === 'truth') view = viewTruthGate();
    else if (seg[0] === 'read') view = viewReader(seg[1], parseInt(r.q.p || '1', 10));
    else view = viewHome();

    app.innerHTML = view;
    applyPrefs();
    scrollTop();
    if (seg[0] === 'read') remember(seg[1], parseInt(r.q.p || '1', 10));
  }

  // 每篇文档各自记进度；「继续阅读」只跟随主文件（角色剧本）
  function isMainDoc(docId) {
    var d = D.docs[docId];
    return !!(d && d.group === 'roles');
  }

  // 兼容旧数据：last 若指向非主文件，改回该角色剧本的进度
  function normalizeLast() {
    if (!state.last || !state.last.doc || isMainDoc(state.last.doc)) return state.last;
    var rd = state.role === 'alice' ? 'alice-script' : state.role === 'edward' ? 'edward-script' : null;
    state.last = rd ? { doc: rd, page: state.progress[rd] || 1 } : null;
    set('last', state.last);
    return state.last;
  }

  function remember(docId, page) {
    state.progress[docId] = page;
    set('progress', state.progress);
    if (isMainDoc(docId)) {
      state.last = { doc: docId, page: page };
      set('last', state.last);
    }
  }

  /* ---------------- 交互 ---------------- */
  function backPill() {
    var st = history.state;
    if (!st || !st.from) return '';
    var from = st.from;
    return '<button class="backpill" data-action="back-from"><i>←</i> 返回《' + esc(from.label) + '》</button>';
  }

  function ensureBackPill() {
    var old = document.querySelector('.backpill');
    if (old) old.remove();
    var html = backPill();
    if (html) {
      var wrap = document.createElement('div');
      wrap.innerHTML = html;
      document.body.appendChild(wrap.firstChild);
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action]');
    if (!t) return;
    var a = t.getAttribute('data-action');

    if (a === 'go') {
      closeSheet();
      go(t.getAttribute('data-href'));
      return;
    }
    if (a === 'back' || a === 'back-from') {
      if (document.querySelector('.zoomlayer')) { closeZoom(); return; }
      if (history.length > 1) history.back(); else go('#/');
      return;
    }
    if (a === 'ref') {
      var curDoc = D.docs[state.currentDoc];
      var fromState = {
        from: {
          hash: location.hash,
          label: (curDoc && (curDoc.short || curDoc.title)) || '上一页'
        }
      };
      var target = '#/read/' + t.getAttribute('data-doc') + '?p=' + (t.getAttribute('data-page') || 1);
      closeSheet();
      history.pushState(fromState, '', target);
      render();
      ensureBackPill();
      return;
    }
    if (a === 'open-doc') {
      var id = t.getAttribute('data-doc');
      var doc = D.docs[id];
      if (doc && doc.spoiler && !get('unlocked', false)) { go('#/truth'); return; }
      var lastP = state.progress[id] || 1;
      go('#/read/' + id + '?p=' + lastP);
      return;
    }
    if (a === 'page') {
      var pn = parseInt(t.getAttribute('data-page'), 10);
      gotoPage(pn);
      return;
    }
    if (a === 'toggle-mode') {
      state.mode = state.mode === 'orig' ? 'text' : 'orig';
      set('mode', state.mode);
      var r = parseHash();
      history.replaceState(history.state, '', location.hash);
      render();
      return;
    }
    if (a === 'toc') { openToc(); return; }
    if (a === 'settings') { openSettings(); return; }
    if (a === 'close-sheet') { closeSheet(); return; }
    if (a === 'set-fs') { state.fs = t.getAttribute('data-v'); set('fs', state.fs); applyPrefs(); openSettings(); return; }
    if (a === 'set-theme') { state.theme = t.getAttribute('data-v'); set('theme', state.theme); applyPrefs(); openSettings(); return; }
    if (a === 'set-mode') {
      state.mode = t.getAttribute('data-v'); set('mode', state.mode); openSettings();
      var rr = parseHash(); if (rr.seg[0] === 'read') render();
      return;
    }
    if (a === 'zoom') {
      var src = t.getAttribute('data-src');
      if (src) openZoom(src);
      return;
    }
    if (a === 'close-zoom') { closeZoom(); return; }
    if (a === 'zoom-toggle') {
      var sc = document.querySelector('.zoomlayer__scroll');
      if (sc) sc.classList.toggle('zoomed');
      return;
    }
    if (a === 'pick-role') {
      var role = t.getAttribute('data-role');
      state.role = role;
      set('role', role);
      var rd = role === 'alice' ? 'alice-script' : 'edward-script';
      go('#/read/' + rd + '?p=1');
      return;
    }
  });

  function gotoPage(pn) {
    if (!pn || pn < 1) return;
    var r = parseHash();
    var cur = parseInt(r.q.p || '1', 10);
    if (r.seg[0] === 'read') {
      var doc = D.docs[r.seg[1]];
      if (doc) pn = Math.min(pn, pageCount(doc));
    } else if (r.seg[0] === 'invitation') {
      pn = Math.min(pn, pageCount(D.docs.invitation));
    } else {
      return;
    }
    // 已经在首页 / 末页时再翻，不做任何重绘（也就没有入场动画）
    if (pn === cur) return;
    closeSheet();
    if (r.seg[0] === 'read') {
      history.replaceState(history.state, '', '#/read/' + r.seg[1] + '?p=' + pn);
    } else {
      history.replaceState(history.state, '', '#/invitation?p=' + pn);
    }
    render();
  }

  /* ---------------- 手势 ---------------- */
  var touch = { x: 0, y: 0, t: 0 };
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    if (document.querySelector('.zoomlayer')) return;
    touch.x = e.touches[0].clientX;
    touch.y = e.touches[0].clientY;
    touch.t = Date.now();
  }, { passive: true });

  document.addEventListener('touchend', function (e) {
    if (document.querySelector('.zoomlayer')) return;
    if (!touch.x) return;
    var dx = e.changedTouches[0].clientX - touch.x;
    var dy = e.changedTouches[0].clientY - touch.y;
    var dt = Date.now() - touch.t;
    touch.x = 0;
    if (dt > 800) return;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.9) return;
    var r = parseHash();
    if (r.seg[0] !== 'read' && r.seg[0] !== 'invitation') return;
    var cur = parseInt(r.q.p || '1', 10);
    if (dx < 0) gotoPage(cur + 1); else gotoPage(cur - 1);
  }, { passive: true });

  /* ---------------- 键盘 ---------------- */
  document.addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'Escape') {
      if (document.querySelector('.zoomlayer')) { closeZoom(); return; }
      if (document.querySelector('.scrim')) { closeSheet(); return; }
      return;
    }
    var r = parseHash();
    if (r.seg[0] !== 'read' && r.seg[0] !== 'invitation') return;
    var cur = parseInt(r.q.p || '1', 10);
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); gotoPage(cur + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); gotoPage(cur - 1); }
  });

  /* ---------------- 启动 ---------------- */
  buildRefs();
  applyPrefs();

  normalizeLast();
  window.addEventListener('hashchange', function () {
    render();
    ensureBackPill();
  });
  if (!location.hash) history.replaceState(null, '', '#/');
  render();
  ensureBackPill();

  // 调试接口（便于校验引用解析）
  window.__LD = { resolveRef: resolveRef, D: D, state: state, REFMAP: REFMAP };

  // 离线缓存（仅在 http/https 下生效）
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () { });
  }
})();
