const app = getApp();

Page({
  data: {
    phase: 'incoming',        // incoming | active
    mode: 'scare',
    contactName: '', avatarText: '', avatarColor: '#3a4a5a',
    acceptLabel: '接听', declineLabel: '拒绝',
    countdown: 0, timeStr: '00:00', subtitle: ''
  },

  onLoad() {
    this._timers = [];
    this._done = false;
    const ch = this.getOpenerEventChannel();
    ch.on('init', (d) => this._init(d));
  },

  onUnload() { this._clearAll(); this._stopAudio(); },

  _init(d) {
    const call = d.call || {};
    const c = d.contact || {};
    this.call = call;
    this.setData({
      mode: call.mode || 'scare',
      contactName: call.from || c.contact || '未知号码',
      avatarText: call.avatarText || c.avatarText || '?',
      avatarColor: call.avatarColor || c.avatarColor || '#3a4a5a',
      acceptLabel: (call.options && call.options[0] && call.options[0].text) || '接听',
      declineLabel: (call.options && call.options[1] && call.options[1].text) || '拒绝'
    });
    this._startRing();
  },

  _startRing() {
    // 来电铃声（循环）—— 设置里可关，只留震动
    if (app.canRing()) {
      try {
        const r = wx.createInnerAudioContext();
        r.src = '/assets/audio/sfx_ring.mp3';
        r.loop = true; r.volume = 0.9;
        r.onError(() => {});
        r.play();
        this._ring = r;
      } catch (e) {}
    }
    // 震动节奏（受设置约束）
    const buzz = () => app.buzz('long');
    buzz();
    this._timers.push(setInterval(buzz, 1800));
    // 背景氛围拉大声，增强压迫
    app.setBgmVolume && app.setBgmVolume(0.8);

    // 倒计时：choice 模式限时；scare 模式到点自动接通
    const total = this.call.countdown || (this.data.mode === 'choice' ? 8 : 6);
    this.setData({ countdown: total });
    this._tick = setInterval(() => {
      const left = this.data.countdown - 1;
      this.setData({ countdown: left });
      if (left <= 0) {
        clearInterval(this._tick);
        if (this.data.mode === 'choice') this._resolveChoice('timeout');
        else this._accept(); // scare：无人接听 → 电话自己接通了
      }
    }, 1000);
  },

  onAccept() {
    if (this.data.mode === 'choice') this._resolveChoice('accept');
    else this._accept();
  },

  onDecline() {
    if (this.data.mode === 'choice') this._resolveChoice('decline');
    else this._finish({}); // 拒接惊吓电话：直接结束
  },

  // ---- 限时抉择：算出选项并回传 ----
  _resolveChoice(kind) {
    this._clearAll();
    this._stopRing();
    const opts = this.call.options || [];
    let option = null;
    if (kind === 'accept') option = opts[0];
    else if (kind === 'decline') option = opts[1];
    else option = this.call.timeoutOption || opts[1] || opts[0]; // 超时默认按拒绝
    this._finish({ option: option, stat: option && option.stat });
  },

  // ---- 惊吓演出：接通 → 放音 → 字幕 → 自动挂断 ----
  _accept() {
    this._clearAll();
    this._stopRing();
    this.setData({ phase: 'active' });
    app.setBgmVolume && app.setBgmVolume(0.3);
    if (this.call.audio) this._playSfx(this.call.audio);

    // 通话计时
    let sec = 0;
    this._callTimer = setInterval(() => {
      sec++;
      const m = String(Math.floor(sec / 60)).padStart(2, '0');
      const s = String(sec % 60).padStart(2, '0');
      this.setData({ timeStr: m + ':' + s });
    }, 1000);

    // 字幕脚本
    (this.call.subtitles || []).forEach(sub => {
      this._timers.push(setTimeout(() => {
        this.setData({ subtitle: sub.text });
        if (sub.vibrate) app.buzz('heavy');
        if (sub.sfx) this._playOneShot(sub.sfx); // 惊吓重击
      }, sub.at || 0));
    });

    // 到时自动挂断
    const dur = (this.call.duration || 8) * 1000;
    this._timers.push(setTimeout(() => {
      this._finish({ stat: this.call.stat });
    }, dur));
  },

  onHangup() { this._finish({ stat: this.call.stat }); },

  _finish(payload) {
    if (this._done) return;
    this._done = true;
    this._clearAll();
    this._stopAudio();
    app.setBgmVolume && app.setBgmVolume(0.5);
    try { this.getOpenerEventChannel().emit('done', payload || {}); } catch (e) {}
    wx.navigateBack({ delta: 1 });
  },

  _clearAll() {
    (this._timers || []).forEach(t => { clearTimeout(t); clearInterval(t); });
    this._timers = [];
    if (this._tick) clearInterval(this._tick);
    if (this._callTimer) clearInterval(this._callTimer);
  },

  _playSfx(src) {
    if (!app.canSfx()) return;
    try {
      const ctx = wx.createInnerAudioContext();
      ctx.src = src; ctx.volume = 1; ctx.loop = true;
      ctx.onError(() => {});
      ctx.play();
      this._sfx = ctx;
    } catch (e) {}
  },
  _stopAudio() {
    if (this._sfx) { this._sfx.stop(); this._sfx.destroy(); this._sfx = null; }
    this._stopRing();
  },
  _stopRing() { if (this._ring) { this._ring.stop(); this._ring.destroy(); this._ring = null; } },
  _playOneShot(src) {
    if (!app.canSfx()) return;
    try {
      const c = wx.createInnerAudioContext();
      c.src = src; c.volume = 1;
      c.onEnded(() => c.destroy()); c.onError(() => c.destroy());
      c.play();
    } catch (e) {}
  }
});
