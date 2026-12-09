/* 游戏库渲染：读取 js/games.js，渲染卡片并读取各游戏本地进度 */
(function () {
  'use strict';

  var L = window.LIBRARY || { meta: {}, games: [] };
  var app = document.getElementById('app');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 读某个游戏的本地进度（键名由 games.js 的 progress 指定） */
  function readProgress(game) {
    if (!game.progress) return null;
    try {
      var prefix = game.progress + '.';
      var last = JSON.parse(localStorage.getItem(prefix + 'last') || 'null');
      var progress = JSON.parse(localStorage.getItem(prefix + 'progress') || '{}');
      var role = JSON.parse(localStorage.getItem(prefix + 'role') || 'null');
      var main = game.mainDocs || [];
      var isMain = function (d) { return d && (!main.length || main.indexOf(d) >= 0); };
      // 「继续」只跟主文件（角色剧本）的页码
      if (last && last.page && isMain(last.doc)) {
        return { page: last.page, doc: last.doc, role: role, progress: progress };
      }
      var roleDoc = role === 'alice' ? 'alice-script' : role === 'edward' ? 'edward-script' : null;
      if (roleDoc && progress[roleDoc]) {
        return { page: progress[roleDoc], doc: roleDoc, role: role, progress: progress };
      }
      if (role) return { page: 1, doc: null, role: role, progress: progress };
    } catch (e) { }
    return null;
  }

  var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';

  function cardHtml(game) {
    var p = readProgress(game);
    var cta = p ? '继续游戏' : '开始游戏';
    var prog = p ? ('上次读到 第 ' + p.page + ' 页') : '尚未开始';
    return '<a class="game" href="' + esc(game.href) + '" data-id="' + esc(game.id) + '">' +
      '<div class="game__cover">' +
      '<span class="game__badge' + (game.status === 'ready' ? '' : ' game__badge--soft') + '">' +
      (game.status === 'ready' ? '已上线' : '制作中') + '</span>' +
      '<img src="' + esc(game.cover) + '" alt="' + esc(game.title) + '" loading="lazy">' +
      '<div class="game__names">' +
      '<h2 class="game__title">' + esc(game.title) + '</h2>' +
      '<span class="game__en">' + esc(game.en) + '</span>' +
      '</div></div>' +
      '<div class="game__body">' +
      '<p class="game__desc">' + esc(game.desc) + '</p>' +
      '<div class="game__meta">' +
      '<span class="chip">' + esc(game.players) + '</span>' +
      '<span class="chip">' + esc(game.duration) + '</span>' +
      (game.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('') +
      '</div></div>' +
      '<div class="game__foot">' +
      '<span class="game__cta">' + cta + arrow + '</span>' +
      '<span class="game__progress">' + esc(prog) + '</span>' +
      '</div></a>';
  }

  var soon = '<div class="soon">' +
    '<div class="soon__plus">+</div>' +
    '<div class="soon__title">更多剧本制作中</div>' +
    '<div class="soon__text">新的双人本与多人本会陆续上架，<br>同一套阅读器，开箱即读。</div>' +
    '</div>';

  var ready = L.games.filter(function (g) { return g.status !== 'soon'; });
  var total = ready.length;

  app.innerHTML =
    '<div class="wrap fade">' +
    '<header class="hero">' +
    '<img class="hero__crest" src="assets/library/crest.png" alt="">' +
    '<div class="hero__wordmark">' + esc(L.meta.site || 'LARP Online') + '</div>' +
    '<div class="hero__rule"></div>' +
    '</header>' +
    '<div class="section"><span class="section__title">全部游戏</span><span class="section__line"></span>' +
    '<span class="section__count">' + total + ' 部</span></div>' +
    '<div class="grid stagger">' + ready.map(cardHtml).join('') + soon + '</div>' +
    '<footer class="foot">' +
    '<div class="foot__line">非公开网站，仅限 Daisy 与 Eric 使用</div>' +
    '<div class="foot__line foot__sign">EE ❤ DAIDAI</div>' +
    '</footer>' +
    '</div>';

  // 记住最近玩的游戏（供以后“继续”排序用）
  try {
    var last = localStorage.getItem('larp.last');
    if (last) app.setAttribute('data-last', last);
  } catch (e) { }
})();
