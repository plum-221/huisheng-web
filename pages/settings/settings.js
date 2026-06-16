const app = getApp();

Page({
  data: { statusBarH: 20, navBarH: 44, s: { ringtone: true, vibrate: true, bgm: true, sfx: true } },

  onLoad() {
    const nav = app.getNav();
    this.setData({
      statusBarH: nav.statusBarH, navBarH: nav.navBarH,
      s: Object.assign({}, app.globalData.settings)
    });
  },

  onToggle(e) {
    const k = e.currentTarget.dataset.k;
    const v = e.detail.value;
    app.setSetting(k, v);
    this.setData({ ['s.' + k]: v });
    if (k === 'vibrate' && v) app.buzz('medium'); // 开震动给个反馈
  },

  onReset() {
    wx.showModal({
      title: '清除存档',
      content: '当前进度将全部丢失，从第一章重新开始。确定吗？',
      confirmColor: '#fa5151',
      success: (r) => {
        if (r.confirm) {
          app.resetGame(); app.saveGame();
          wx.reLaunch({ url: '/pages/boot/boot' });
        }
      }
    });
  },

  onPrivacy() { wx.navigateTo({ url: '/pages/privacy/privacy' }); },

  onBack() { wx.navigateBack({ delta: 1 }); }
});
