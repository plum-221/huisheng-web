const app = getApp();
const chapters = require('../../data/index.js');

Page({
  data: {
    statusBarH: 20, navBarH: 44,
    list: []
  },

  onLoad() {
    const nav = app.getNav();
    this.setData({
      statusBarH: nav.statusBarH, navBarH: nav.navBarH,
      list: chapters.list()
    });
  },

  // 选关：直接从某章开头开始（不动既有存档进度的数值——chat 进章会按本章 initStats 重置）
  onPick(e) {
    const n = Number(e.currentTarget.dataset.n);
    if (!chapters.has(n)) return;
    app.startBgm(); // 合法启动音频（用户点击触发）
    app.globalData.chapter = n;
    app.globalData.progressLabel = ''; // 从本章开头开始
    app.globalData.flags = {};
    app.buzz('light');
    wx.reLaunch({ url: '/pages/chatlist/chatlist' });
  },

  onBack() { wx.navigateBack({ delta: 1 }); }
});
