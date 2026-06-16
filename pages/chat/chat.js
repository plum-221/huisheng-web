const app = getApp();
const chapters = require('../../data/index.js');
const StoryEngine = require('../../engine/story-engine.js');

Page({
  data: {
    statusBarH: 20, navBarH: 44, capsuleGap: 95,
    contactName: '', avatarText: '', avatarColor: '#888',
    inputHint: '',
    messages: [], typing: false, scrollTop: 0,
    choices: [], choicePrompt: '',
    stats: { sanity: 100, yang: 100, clue: 50, battery: 100 },
    shake: false, dim: 0,
    torchAvail: false, torchOn: false,
    ended: false, endingType: '', endingTitle: '', endingText: '', hasNext: false
  },

  onLoad() {
    const nav = app.getNav();
    const ch = chapters.get(app.globalData.chapter) || chapters.get(1);
    this.chapter = ch;
    this._msgId = 0;
    // 新章节从头开局（无断点）→ 把数值重置到本章初始值（每章 = 新的一夜）
    if (!app.globalData.progressLabel) {
      const init = ch.meta && ch.meta.initStats;
      app.globalData.stats = init ? Object.assign(app.defaultStats(), init) : app.defaultStats();
    }
    this.engine = new StoryEngine(ch.script, {
      getStat: (name) => app.globalData.stats[name]
    });
    if (app.globalData.progressLabel) this.engine.startAt(app.globalData.progressLabel);

    this.setData({
      statusBarH: nav.statusBarH, navBarH: nav.navBarH, capsuleGap: nav.capsuleGap,
      contactName: ch.meta.contact,
      avatarText: ch.meta.avatarText,
      avatarColor: ch.meta.avatarColor,
      stats: Object.assign({}, app.globalData.stats)
    });
    app.switchBgm('/assets/audio/suspense.mp3'); // 进游戏切悬念铺底
    this._updateDim();
    this._startBatteryDrain();
    this._loop();
  },

  onUnload() { this._stopAudio(); this._stopBatteryDrain(); },

  // ---------------- 电量：随时间被动流逝 ----------------
  _startBatteryDrain() {
    this._stopBatteryDrain();
    // 默认每 8s 掉 1%，通话中翻倍
    this._batteryTimer = setInterval(() => {
      if (this.data.ended) return;
      this._drainBattery(this._inCall ? 2 : 1);
    }, 10000);
  },
  _stopBatteryDrain() {
    if (this._batteryTimer) { clearInterval(this._batteryTimer); this._batteryTimer = null; }
  },
  _drainBattery(n) {
    const before = app.globalData.stats.battery;
    // 手电亮着 → 每次多烧 1 格电（开灯费电）
    if (this.data.torchAvail && this.data.torchOn) n += 1;
    app.applyStat('battery', -n);
    // 手电关着的黑暗里 → 理智被一点点啃噬（省电的代价）
    if (this.data.torchAvail && !this.data.torchOn && !this.data.ended) {
      app.applyStat('sanity', -2);
      app.buzz('medium');
      this._playSfx('/assets/audio/sfx_heart.mp3');
    }
    const stats = Object.assign({}, app.globalData.stats);
    this.setData({ stats });
    this._updateDim();
    // 跨过 20% 阈值时给一次心跳+震动预警
    if (before > 20 && stats.battery <= 20) {
      app.buzz('heavy');
      this._playSfx('/assets/audio/sfx_heart.mp3');
    }
    const dead = app.checkDeath();
    if (dead) { this._death(dead); }
  },
  // 屏幕渐暗：手电决定明暗（开=亮一束、关=近全黑），无手电时回落到低电量渐暗
  _updateDim() {
    const b = app.globalData.stats.battery;
    let dim = 0;
    if (b <= 30) dim = Math.min(1, (30 - b) / 30) * 0.72;
    if (this.data.torchAvail) {
      dim = this.data.torchOn ? Math.max(0.1, dim) : Math.max(0.86, dim);
    }
    this.setData({ dim: Number(dim.toFixed(2)) });
  },

  // ---------------- 手电筒（软压力机制）----------------
  _setTorch(on) {
    if (on) {
      this.setData({ torchAvail: true, torchOn: false }); // 上线即陷入黑暗，待玩家点亮
    } else {
      this.setData({ torchAvail: false, torchOn: false });
    }
    this._updateDim();
  },
  onTorch() {
    if (!this.data.torchAvail || this.data.ended) return;
    const next = !this.data.torchOn;
    app.buzz('light');
    this.setData({ torchOn: next });
    this._updateDim();
  },

  // ---------------- 主循环 ----------------
  async _loop() {
    let node = this.engine.advance();
    while (node) {
      const blocked = await this._handle(node);
      if (blocked) return;
      node = this.engine.advance();
    }
    // 剧本走完仍无结局 → 兜底
    this._showEnding({ kind: 'neutral', title: '· 待续 ·', text: '这一夜，暂时安静了下来。' });
  },

  _sleep(ms) { return new Promise(r => setTimeout(r, ms)); },

  // 返回 true 表示阻塞主循环（等玩家/等通话/已结局）
  async _handle(node) {
    switch (node.type) {
      case 'msg': return await this._handleMsg(node);
      case 'narration': await this._push({ side: 'narr', text: node.text }); await this._sleep(node.delay || 1400); return false;
      case 'sys': await this._push({ side: 'sys', text: node.text }); await this._sleep(node.delay || 700); return false;
      case 'stat': return await this._handleStat(node.target, node.value, node.effect);
      case 'battery': return await this._handleStat('battery', node.value, node.effect);
      case 'choice': this._showChoices(node); return true;
      case 'call': await this._handleCall(node); return true;
      case 'sfx': this._playSfx(node.audio); if (node.wait) await this._sleep(node.wait); return false;
      case 'torch': this._setTorch(node.on); return false;
      case 'wait': await this._sleep(node.ms || 1000); return false;
      case 'ending': this._showEnding(node); return true;
      default: return false;
    }
  },

  async _handleMsg(node) {
    const side = node.side || 'them';
    if (side === 'them') {
      // 先"正在输入…"，再弹出气泡
      const typeMs = node.typing === false ? 0 : (node.delay || Math.min(2400, 600 + (node.text || '').length * 70));
      if (typeMs > 0) {
        this.setData({ typing: true });
        this._scrollToBottom();
        await this._sleep(typeMs);
        this.setData({ typing: false });
      }
      await this._push({ side: 'them', text: node.text, creepy: !!node.creepy, image: node.image });
    } else {
      await this._push({ side: side, text: node.text });
      await this._sleep(node.delay || 500);
    }
    return false;
  },

  async _handleStat(target, value, effect) {
    app.applyStat(target, value);
    const stats = Object.assign({}, app.globalData.stats);
    this.setData({ stats });
    if (target === 'battery') this._updateDim();
    if (effect === 'shake' || value <= -10) this._shake();
    if (target === 'battery' && stats.battery <= 20) {
      app.buzz('heavy');
      this._playSfx('/assets/audio/sfx_heart.mp3'); // 低电量心跳
    }
    await this._sleep(400);
    // 致死判定
    const dead = app.checkDeath();
    if (dead) { this._death(dead); return true; }
    return false;
  },

  // ---------------- 渲染辅助 ----------------
  async _push(msg) {
    const id = 'm' + (this._msgId++);
    const messages = this.data.messages.concat(Object.assign({ id }, msg));
    this.setData({ messages });
    this._scrollToBottom();
    await this._sleep(280);
  },

  // 测量内容总高度，把滚动条拉到底（每次都比上次大，保证触发）
  _scrollToBottom() {
    wx.createSelectorQuery().in(this).select('#msgbox').boundingClientRect((rect) => {
      if (rect) {
        this._scTick = (this._scTick || 0) + 1;
        this.setData({ scrollTop: rect.height + this._scTick });
      }
    }).exec();
  },

  _shake() {
    this.setData({ shake: true });
    setTimeout(() => this.setData({ shake: false }), 420);
  },

  _showChoices(node) {
    this.setData({ choices: node.options || [], choicePrompt: node.prompt || '' });
    this._saveProgress();
  },

  onChoose(e) {
    const idx = e.currentTarget.dataset.idx;
    const opt = this.data.choices[idx];
    if (!opt) return;
    this.setData({ choices: [], choicePrompt: '' });
    // 玩家气泡
    this._push({ side: 'me', text: opt.reply || opt.text });
    // 选项带来的数值变化
    if (opt.stat) {
      Object.keys(opt.stat).forEach(k => app.applyStat(k, opt.stat[k]));
      this.setData({ stats: Object.assign({}, app.globalData.stats) });
    }
    this.engine.choose(opt);
    if (opt.stat && opt.stat.battery !== undefined) this._updateDim();
    const dead = app.checkDeath();
    if (dead) { setTimeout(() => this._death(dead), 600); return; }
    setTimeout(() => this._loop(), 700);
  },

  // ---------------- 通话 ----------------
  async _handleCall(node) {
    const that = this;
    this._inCall = true;
    wx.navigateTo({
      url: '/pages/call/call',
      events: {
        done(payload) { that._onCallDone(node, payload || {}); }
      },
      success(res) {
        res.eventChannel.emit('init', { call: node, contact: that.chapter.meta });
      }
    });
  },

  _onCallDone(node, payload) {
    this._inCall = false;
    // 通话内可能带来数值变化
    if (payload.stat) {
      Object.keys(payload.stat).forEach(k => app.applyStat(k, payload.stat[k]));
      this.setData({ stats: Object.assign({}, app.globalData.stats) });
      this._updateDim();
    }
    // 限时抉择：选中的 option 决定跳转
    if (node.mode === 'choice' && payload.option) {
      if (payload.option.reply) this._push({ side: 'me', text: payload.option.reply });
      this.engine.choose(payload.option);
    }
    const dead = app.checkDeath();
    if (dead) { setTimeout(() => this._death(dead), 500); return; }
    setTimeout(() => this._loop(), 600);
  },

  // ---------------- 结局 ----------------
  _death(type) {
    const map = {
      sanity: { kind: 'bad', title: '失 智', text: '你再也分不清屏幕内外。\n消息还在一条条弹出，可你已经笑出了声。' },
      yang: { kind: 'bad', title: '被 带 走', text: '最后一格信号消失的瞬间，\n有人——或者什么东西，握住了你的手腕。' },
      battery: { kind: 'bad', title: '失 联', text: '屏幕暗下去。\n黑屏映出你身后，多出来的那张脸。' }
    };
    this._showEnding(map[type] || map.sanity);
  },

  _showEnding(node) {
    if (this._over) return; // 防止重复结局
    this._over = true;
    this._stopAudio();
    this._stopBatteryDrain();
    app.stopBgm(); // 结局静音，留白
    const next = chapters.has((app.globalData.chapter || 1) + 1);
    this.setData({
      ended: true,
      endingType: node.kind || 'neutral',
      endingTitle: node.title || '· 完 ·',
      endingText: node.text || '',
      hasNext: (node.kind === 'good' || node.kind === 'neutral') && next,
      choices: [], typing: false
    });
    // 通关好结局 → 推进章节存档
    if (node.kind === 'good' || node.kind === 'neutral') {
      app.globalData.chapter = (app.globalData.chapter || 1) + (next ? 1 : 0);
      app.globalData.progressLabel = '';
      app.saveGame();
    }
  },

  onRestart() {
    app.resetGame(); app.saveGame();
    wx.reLaunch({ url: '/pages/boot/boot' });
  },
  onNext() { wx.redirectTo({ url: '/pages/chat/chat' }); },

  onBack() { wx.navigateBack({ delta: 1 }); },

  onPhoto(e) {
    const src = e.currentTarget.dataset.src;
    if (src) wx.previewImage({ current: src, urls: [src] });
  },

  // ---------------- 音频 ----------------
  _playSfx(src) {
    if (!app.canSfx()) return;
    try {
      const ctx = wx.createInnerAudioContext();
      ctx.src = src;
      ctx.volume = 1;
      ctx.onEnded(() => ctx.destroy());
      ctx.onError(() => ctx.destroy());
      ctx.play();
    } catch (e) {}
  },
  _stopAudio() {},

  _saveProgress() {
    app.globalData.progressLabel = this.engine.currentLabel();
    app.saveGame();
  }
});
