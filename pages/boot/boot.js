const app = getApp();

Page({
  data: { hasSave: false, saveChapter: 1, flicker: false },

  onShow() {
    const has = app.hasSave();
    this.setData({ hasSave: has, saveChapter: app.globalData.chapter || 1 });
  },

  onStart() {
    app.startBgm();              // 首次用户点击，合法启动音频
    app.resetGame();
    this._flickThenGo();
  },

  onContinue() {
    if (!app.hasSave()) return;
    app.startBgm();
    app.loadSave();
    this._flickThenGo();
  },

  onSelect() {
    wx.navigateTo({ url: '/pages/select/select' });
  },

  _flickThenGo() {
    this.setData({ flicker: true });
    setTimeout(() => {
      wx.reLaunch({ url: '/pages/chatlist/chatlist' });
    }, 380);
  }
});
