const app = getApp();
const chapters = require('../../data/index.js');

const NAV_TITLES = ['微信', '通讯录', '发现', '我'];

Page({
  data: {
    statusBarH: 20, navBarH: 44, capsuleGap: 95,
    tab: 0, navTitle: '微信',
    chats: [], contacts: [], momentDot: true, wxid: '0000'
  },

  onLoad() {
    const nav = app.getNav();
    this.setData({
      statusBarH: nav.statusBarH, navBarH: nav.navBarH, capsuleGap: nav.capsuleGap,
      wxid: String(1000 + Math.floor(Math.random() * 8999))
    });
  },

  onShow() {
    const ch = chapters.get(app.globalData.chapter) || chapters.get(1);
    const meta = ch.meta;
    const storyChat = {
      id: 'story', name: meta.contact, avatarText: meta.avatarText,
      color: meta.avatarColor, preview: meta.preview, time: meta.time,
      unread: meta.unread || 1, isStory: true
    };
    const decoys = [
      { id: 'd1', name: '外卖小哥·骑士', avatarText: '骑', color: '#f0a020', preview: '[位置] 您的订单已送达', time: '昨天', unread: 0 },
      { id: 'd2', name: '工作群', avatarText: '群', color: '#576b95', preview: '李姐：明天记得交周报', time: '昨天', unread: 0 },
      { id: 'd3', name: '订阅号', avatarText: '订', color: '#7a7a7a', preview: '本地天气：今夜有雾，注意安全', time: '周三', unread: 0 }
    ];
    const contacts = [
      { id: 'story', name: meta.contact, avatarText: meta.avatarText, color: meta.avatarColor },
      { id: 'c1', name: '表哥', avatarText: '表', color: '#5a8f6a' },
      { id: 'c2', name: '同事·李姐', avatarText: '李', color: '#576b95' },
      { id: 'c3', name: '外卖小哥·骑士', avatarText: '骑', color: '#f0a020' },
      { id: 'c4', name: '前台小王', avatarText: '王', color: '#a06a9a' }
    ];
    this.setData({ chats: [storyChat].concat(decoys), contacts });
  },

  onTab(e) {
    const tab = Number(e.currentTarget.dataset.tab);
    this.setData({ tab, navTitle: NAV_TITLES[tab] });
  },

  onOpen(e) {
    const id = e.currentTarget.dataset.id;
    if (id !== 'story') { wx.showToast({ title: '（这条没什么重要的）', icon: 'none' }); return; }
    wx.navigateTo({ url: '/pages/chat/chat' });
  },

  onContact(e) {
    const id = e.currentTarget.dataset.id;
    if (id === 'story') wx.navigateTo({ url: '/pages/chat/chat' });
    else wx.showToast({ title: '对方暂未回应', icon: 'none' });
  },

  onMoments() { this.setData({ momentDot: false }); wx.navigateTo({ url: '/pages/moments/moments' }); },
  onSettings() { wx.navigateTo({ url: '/pages/settings/settings' }); },
  onSoon() { wx.showToast({ title: '现在没心思看这些', icon: 'none' }); }
});
