// app.js — 全局状态、存档、音频管理
const SAVE_KEY = 'huisheng_save_v1';
const SET_KEY = 'huisheng_settings_v1';

App({
  globalData: {
    // 四数值，初始满
    stats: { sanity: 100, yang: 100, clue: 50, battery: 100 },
    chapter: 1,        // 当前章节
    progressLabel: '', // 当前剧情锚点（断点续玩用）
    flags: {},         // 剧情分支标记
    bgmCtx: null,      // 背景音轨上下文
    bgmSrc: '',        // 当前音轨 src
    // 玩家设置
    settings: { ringtone: true, vibrate: true, bgm: true, sfx: true }
  },

  onLaunch() {
    this.loadSave();
    this.loadSettings();
  },

  // ---------- 设置 ----------
  defaultSettings() { return { ringtone: true, vibrate: true, bgm: true, sfx: true }; },
  loadSettings() {
    try {
      const d = wx.getStorageSync(SET_KEY);
      if (d) this.globalData.settings = Object.assign(this.defaultSettings(), d);
    } catch (e) {}
  },
  saveSettings() {
    try { wx.setStorageSync(SET_KEY, this.globalData.settings); } catch (e) {}
  },
  setSetting(k, v) {
    this.globalData.settings[k] = v;
    this.saveSettings();
    // 关 BGM 立即静音；开则等下次 startBgm
    if (k === 'bgm' && !v) this.stopBgm();
  },
  canVibrate() { return this.globalData.settings.vibrate !== false; },
  canSfx() { return this.globalData.settings.sfx !== false; },
  canRing() { return this.globalData.settings.ringtone !== false; },
  // 统一震动入口（受设置约束）
  buzz(kind) {
    if (!this.canVibrate()) return;
    try { kind === 'long' ? wx.vibrateLong() : wx.vibrateShort({ type: kind || 'medium' }); } catch (e) {}
  },

  // ---------- 设备布局适配（自定义导航栏）----------
  // 返回 { statusBarH 状态栏, navBarH 导航栏内容高, capsuleGap 右侧避让胶囊宽, safeBottom 底部安全区 }
  getNav() {
    if (this._nav) return this._nav;
    const info = (wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()) || {};
    const sb = info.statusBarHeight || 20;
    let navBarH = 44, capsuleGap = 95;
    try {
      const cap = wx.getMenuButtonBoundingClientRect();
      if (cap && cap.top >= sb) {
        // 让导航内容与胶囊垂直居中：胶囊上下间距对称
        navBarH = (cap.top - sb) * 2 + cap.height;
        capsuleGap = (info.windowWidth || 375) - cap.left; // 屏幕右缘到胶囊左缘
      }
    } catch (e) {}
    let safeBottom = 0;
    if (info.safeArea && info.screenHeight) safeBottom = info.screenHeight - info.safeArea.bottom;
    this._nav = { statusBarH: sb, navBarH: Math.round(navBarH), capsuleGap: Math.round(capsuleGap), safeBottom: safeBottom };
    return this._nav;
  },

  // ---------- 数值 ----------
  defaultStats() {
    return { sanity: 100, yang: 100, clue: 50, battery: 100 };
  },

  applyStat(target, value) {
    const s = this.globalData.stats;
    if (s[target] === undefined) return;
    s[target] = Math.max(0, Math.min(100, s[target] + value));
    return s[target];
  },

  // 任一致死数值归零 → 返回死亡类型，否则 null
  checkDeath() {
    const s = this.globalData.stats;
    if (s.sanity <= 0) return 'sanity';   // 发疯
    if (s.yang <= 0) return 'yang';       // 被拖走
    if (s.battery <= 0) return 'battery'; // 断联黑屏
    return null;
  },

  resetGame() {
    this.globalData.stats = this.defaultStats();
    this.globalData.chapter = 1;
    this.globalData.progressLabel = '';
    this.globalData.flags = {};
  },

  // ---------- 存档 ----------
  saveGame() {
    const g = this.globalData;
    try {
      wx.setStorageSync(SAVE_KEY, {
        stats: g.stats, chapter: g.chapter,
        progressLabel: g.progressLabel, flags: g.flags
      });
    } catch (e) {}
  },

  loadSave() {
    try {
      const d = wx.getStorageSync(SAVE_KEY);
      if (d && d.stats) {
        this.globalData.stats = d.stats;
        this.globalData.chapter = d.chapter || 1;
        this.globalData.progressLabel = d.progressLabel || '';
        this.globalData.flags = d.flags || {};
        return true;
      }
    } catch (e) {}
    return false;
  },

  hasSave() {
    try { return !!(wx.getStorageSync(SAVE_KEY) || {}).stats; }
    catch (e) { return false; }
  },

  // ---------- 背景音轨 ----------
  // title.mp3 启动页悬念曲 / suspense.mp3 游戏内悬念铺底 / ambience.mp3 通话氛围
  startBgm(src) {
    if (this.globalData.settings.bgm === false) return; // 设置里关了
    src = src || '/assets/audio/title.mp3';
    if (this.globalData.bgmCtx && this.globalData.bgmSrc === src) return;
    this.stopBgm();
    const ctx = wx.createInnerAudioContext();
    ctx.src = src;
    ctx.loop = true;
    ctx.volume = 0.5;
    ctx.onError(() => {});
    ctx.play();
    this.globalData.bgmCtx = ctx;
    this.globalData.bgmSrc = src;
  },

  // 平滑切换到另一首（如进游戏从 title → suspense）
  switchBgm(src) { this.startBgm(src); },

  stopBgm() {
    if (this.globalData.bgmCtx) {
      this.globalData.bgmCtx.stop();
      this.globalData.bgmCtx.destroy();
      this.globalData.bgmCtx = null;
      this.globalData.bgmSrc = '';
    }
  },

  setBgmVolume(v) {
    if (this.globalData.bgmCtx) this.globalData.bgmCtx.volume = v;
  }
});
