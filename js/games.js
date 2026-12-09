/* ============================================================
   游戏清单 —— 以后加新游戏只改这个文件
   ------------------------------------------------------------
   复制一条对象，改 id / title / cover / href 即可；
   href 指向 games/<文件夹>/index.html
   ============================================================ */
window.LIBRARY = {
  meta: {
    site: 'LARP Online',
    cn: '剧本杀在线阅读'
  },
  games: [
    {
      id: 'love-death',
      title: '爱死庄园',
      en: 'Love & Death',
      href: 'games/love-death/index.html',
      cover: 'assets/library/love-death-cover.jpg',
      square: 'assets/library/love-death-square.jpg',
      players: '双人本 · 2 人',
      duration: '约 1.5 小时',
      tags: ['叙诡', '推理', '情感'],
      desc: '一场为爱人准备的葬礼。庄园里的每个人都守着秘密，包括你自己。',
      status: 'ready',
      progress: 'ld',         // 进度存在 localStorage 的 ld.* 键下
      mainDocs: ['alice-script', 'edward-script']   // 「继续游戏」只认这些主文件
    }
    /* 下一部：
    {
      id: 'next-game',
      title: '……',
      en: '……',
      href: 'games/next-game/index.html',
      cover: 'assets/library/next-game-cover.jpg',
      players: '三人本 · 3 人',
      duration: '约 3 小时',
      tags: ['本格', '机制'],
      desc: '一句话介绍。',
      status: 'ready',
      progress: 'ng'
    }
    */
  ]
};
