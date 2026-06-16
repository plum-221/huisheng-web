// engine/story-engine.js
// 剧情引擎：把「节点数组」当剧本，按顺序吐出可执行节点；分支/跳转内部消化。
// 它只管「流程」，不碰渲染与音频——那些交给 chat 页面。
//
// 节点类型契约见 task_plan.md。引擎内部处理 label/goto，其余原样吐给页面。

class StoryEngine {
  /**
   * @param {Array} script 剧本节点数组
   * @param {object} opts { getStat(name):number } 供 branch 节点读数值
   */
  constructor(script, opts) {
    this.script = script || [];
    this.opts = opts || {};
    this.idx = 0;
    this.labels = {};
    this._buildLabels();
  }

  _evalCond(c) {
    if (!c) return false;
    const get = this.opts.getStat || (() => 0);
    const v = get(c.stat);
    switch (c.op) {
      case '>=': return v >= c.value;
      case '<=': return v <= c.value;
      case '>': return v > c.value;
      case '<': return v < c.value;
      case '==': return v === c.value;
      default: return false;
    }
  }

  _buildLabels() {
    this.script.forEach((n, i) => {
      if (n && n.type === 'label' && n.name) this.labels[n.name] = i;
    });
  }

  // 跳到某锚点（下一次 advance 从该锚点之后开始）
  jump(label) {
    if (this.labels[label] === undefined) {
      console.warn('[StoryEngine] 未知锚点:', label);
      return false;
    }
    this.idx = this.labels[label] + 1; // 跳过 label 节点本身
    return true;
  }

  // 从某锚点开始播放（断点续玩）
  startAt(label) {
    if (label && this.labels[label] !== undefined) this.idx = this.labels[label] + 1;
    else this.idx = 0;
  }

  // 取下一个「可执行」节点；内部吞掉 label / goto。剧本耗尽返回 null。
  advance() {
    let guard = 0;
    while (this.idx < this.script.length) {
      if (guard++ > 10000) { console.error('[StoryEngine] 疑似死循环'); return null; }
      const n = this.script[this.idx++];
      if (!n) continue;
      if (n.type === 'label') continue;
      if (n.type === 'goto') { this.jump(n.target); continue; }
      if (n.type === 'branch') {
        const target = this._evalCond(n.when) ? n.goto : n.else;
        if (target) this.jump(target);
        continue;
      }
      return n;
    }
    return null;
  }

  // 玩家选了某选项后调用：若选项带 goto 则跳转。返回该选项对象。
  choose(option) {
    if (option && option.goto) this.jump(option.goto);
    return option;
  }

  // 当前最近一个 label 名（存档断点用）。简单实现：记录最近经过的 label。
  currentLabel() {
    let last = '';
    for (let i = 0; i < this.idx && i < this.script.length; i++) {
      const n = this.script[i];
      if (n && n.type === 'label' && n.name) last = n.name;
    }
    return last;
  }
}

module.exports = StoryEngine;
