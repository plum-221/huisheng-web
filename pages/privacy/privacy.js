const app = getApp();

Page({
  data: { statusBarH: 20, navBarH: 44 },
  onLoad() {
    const nav = app.getNav();
    this.setData({ statusBarH: nav.statusBarH, navBarH: nav.navBarH });
  },
  onBack() { wx.navigateBack({ delta: 1 }); }
});
