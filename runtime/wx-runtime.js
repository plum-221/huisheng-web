/* ============================================================================
 * wx-runtime.js — 微信小程序 → 网页 兼容运行时
 * 让原版小程序的 app.js / pages/*.js / engine / data 在浏览器里原样运行。
 * 提供：模块加载器(require/module) · App/Page/getApp · wx.* API · 页面栈路由
 *       · WXML 解释器(支持 {{}} / wx:if/elif/else / wx:for / bind / data-*)
 *       · WXSS 加载(rpx→px) · 轻量 DOM morph(保留滚动/动画/过渡)
 * ==========================================================================*/
(function () {
  'use strict';

  // ----------------------------------------------------------------------
  // 资源路径：小程序里写 "/assets/x"（绝对），网页里改成相对，便于 Pages 子路径
  // ----------------------------------------------------------------------
  function assetUrl(p) {
    if (!p) return p;
    if (/^(https?:|data:|blob:)/.test(p)) return p;
    return p.replace(/^\//, '');
  }

  // ----------------------------------------------------------------------
  // 极简 CommonJS：按文件名(basename)注册 / 解析
  // engine 与 data 用 module.exports / require，页面与 app 用全局 Page/App
  // ----------------------------------------------------------------------
  var registry = {};                  // basename -> module.exports
  function basename(p) { return String(p).split('/').pop(); }
  window.require = function (p) {
    var b = basename(p);
    if (b in registry) return registry[b];
    throw new Error('[require] 未找到模块: ' + p);
  };

  // ----------------------------------------------------------------------
  // App / getApp
  // ----------------------------------------------------------------------
  var appInstance = null;
  window.App = function (cfg) {
    appInstance = cfg;
    if (!appInstance.globalData) appInstance.globalData = {};
    if (typeof appInstance.onLaunch === 'function') {
      try { appInstance.onLaunch.call(appInstance, {}); } catch (e) { console.error(e); }
    }
  };
  window.getApp = function () { return appInstance; };

  // ----------------------------------------------------------------------
  // Page 注册：每个 pages/x/x.js 加载前设置 __route，Page() 据此登记
  // ----------------------------------------------------------------------
  var pageConfigs = {};               // route -> 原始配置对象
  window.__route = '';
  window.Page = function (cfg) { pageConfigs[window.__route] = cfg; };

  var pageStack = [];                 // 运行中的页面实例栈
  window.getCurrentPages = function () { return pageStack.slice(); };

  // ----------------------------------------------------------------------
  // 表达式求值：编译 {{expr}}，作用域 = 页面 data + wx:for 循环变量
  // ----------------------------------------------------------------------
  var exprCache = {};
  function compileExpr(src) {
    if (exprCache[src]) return exprCache[src];
    var fn;
    try {
      fn = new Function('$s', 'with($s){return (' + src + ');}');
    } catch (e) {
      fn = function () { return ''; };
    }
    return (exprCache[src] = fn);
  }
  function evalExpr(src, scope) {
    try { return compileExpr(src)(scope); } catch (e) { return ''; }
  }
  // 把含 {{}} 的字符串求值为字符串
  function interpolate(str, scope) {
    return String(str).replace(/\{\{([\s\S]+?)\}\}/g, function (_, e) {
      var v = evalExpr(e.trim(), scope);
      return (v === undefined || v === null) ? '' : v;
    });
  }

  // ----------------------------------------------------------------------
  // WXML 解释器：解析为 XML，按 data 渲染为真实 DOM
  // ----------------------------------------------------------------------
  // 用宽松的 HTML 解析（WXML 允许 scroll-y 等无值布尔属性、自闭合标签，XML 会报错）
  function parseWxml(wxml) {
    var doc = new DOMParser().parseFromString(wxml, 'text/html');
    return doc.body; // 顶层 WXML 节点即 body 的子节点
  }

  function attrName(a) { return a.name; }
  function tagOf(node) { return node.tagName ? node.tagName.toLowerCase() : ''; }
  function getWxAttr(node, name) { return node.getAttribute(name); }
  function hasWxAttr(node, name) { return node.hasAttribute(name); }

  // 渲染一个父节点的所有子节点（处理 if/elif/else 链 + wx:for）
  function renderChildren(parent, scope) {
    var out = [];
    var chainActive = false, chainMatched = false;
    var kids = parent.childNodes;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (c.nodeType === 3) { // text
        var t = c.nodeValue;
        if (/\{\{/.test(t)) out.push(document.createTextNode(interpolate(t, scope)));
        else out.push(document.createTextNode(t));
        // 纯空白不打断 if 链（元素间换行）；含实义文本才打断
        if (t.trim() !== '') { chainActive = false; chainMatched = false; }
        continue;
      }
      if (c.nodeType !== 1) continue; // 跳过注释等

      var wxFor = getWxAttr(c, 'wx:for');
      if (wxFor !== null && wxFor !== undefined) {
        chainActive = false; chainMatched = false;
        var list = evalExpr(stripBraces(wxFor), scope) || [];
        var itemName = getWxAttr(c, 'wx:for-item') || 'item';
        var idxName = getWxAttr(c, 'wx:for-index') || 'index';
        var ifExpr = getWxAttr(c, 'wx:if');
        for (var k = 0; k < list.length; k++) {
          var s2 = Object.create(scope);
          s2[itemName] = list[k]; s2[idxName] = k;
          if (ifExpr != null && !evalExpr(stripBraces(ifExpr), s2)) continue;
          pushAll(out, renderElement(c, s2));
        }
        continue;
      }

      if (hasWxAttr(c, 'wx:if')) {
        chainActive = true;
        chainMatched = !!evalExpr(stripBraces(getWxAttr(c, 'wx:if')), scope);
        if (chainMatched) pushAll(out, renderElement(c, scope));
        continue;
      }
      if (hasWxAttr(c, 'wx:elif')) {
        if (chainActive && !chainMatched) {
          if (evalExpr(stripBraces(getWxAttr(c, 'wx:elif')), scope)) {
            chainMatched = true; pushAll(out, renderElement(c, scope));
          }
        }
        continue;
      }
      if (hasWxAttr(c, 'wx:else')) {
        if (chainActive && !chainMatched) { pushAll(out, renderElement(c, scope)); chainMatched = true; }
        chainActive = false;
        continue;
      }
      // 普通元素：打断 if 链
      chainActive = false; chainMatched = false;
      pushAll(out, renderElement(c, scope));
    }
    return out;
  }

  function stripBraces(v) {
    var m = /^\s*\{\{([\s\S]+)\}\}\s*$/.exec(v);
    return m ? m[1] : v;
  }
  function pushAll(arr, items) { for (var i = 0; i < items.length; i++) arr.push(items[i]); }

  // 渲染单个元素（已过 for/if 过滤）。返回 DOM 节点数组。
  function renderElement(node, scope) {
    var tag = tagOf(node);
    if (tag === 'block') return renderChildren(node, scope); // 无包裹

    var isImage = (tag === 'img' || tag === 'image');
    var el;
    if (isImage) {
      el = document.createElement('img');
    } else {
      el = document.createElement(tag); // view/text/scroll-view/switch 等保留为自定义元素
    }

    var binds = null;
    var attrs = node.attributes;
    for (var i = 0; i < attrs.length; i++) {
      var name = attrName(attrs[i]);
      var raw = attrs[i].value;
      if (name.indexOf('wx:') === 0) continue; // 结构指令已处理
      if (name === 'xmlns:wx') continue;

      if (name.indexOf('bind') === 0 || name.indexOf('catch') === 0) {
        var evt = name.replace(/^bind:?/, '').replace(/^catch:?/, '');
        binds = binds || [];
        binds.push({ evt: evt, method: raw, stop: name.indexOf('catch') === 0 });
        continue;
      }

      var val = /\{\{/.test(raw) ? interpolate(raw, scope) : raw;

      if (isImage && name === 'src') { el.setAttribute('src', assetUrl(val)); continue; }
      if (isImage && name === 'mode') { applyImageMode(el, val); continue; }
      if (isImage && name === 'lazy-load') { el.setAttribute('loading', 'lazy'); continue; }
      if (name === 'scroll-top') { el.setAttribute('scroll-top', val); continue; } // 渲染后落到 el.scrollTop
      if (tag === 'switch' && name === 'checked') { el.__checked = !!evalExpr(stripBraces(raw), scope); continue; }
      if (tag === 'switch' && name === 'color') { el.__onColor = val; continue; }
      el.setAttribute(name, val);
    }

    // 事件：用代理（见 bindContainerEvents），把绑定挂在元素上
    if (binds) {
      el.__binds = binds;
      el.__scope = scope;
    }

    if (tag === 'switch') {
      decorateSwitch(el);
    } else if (isImage) {
      // 自闭合，无子节点
    } else {
      var children = renderChildren(node, scope);
      for (var j = 0; j < children.length; j++) el.appendChild(children[j]);
    }
    return [el];
  }

  function applyImageMode(img, mode) {
    img.setAttribute('data-mode', mode);
    if (mode === 'aspectFill') img.style.objectFit = 'cover';
    else if (mode === 'aspectFit') img.style.objectFit = 'contain';
    else if (mode === 'widthFix') { img.style.height = 'auto'; }
  }

  function decorateSwitch(el) {
    el.classList.toggle('wx-switch-on', !!el.__checked);
    if (el.__onColor && el.__checked) el.style.background = el.__onColor;
    else el.style.background = '';
    if (!el.firstChild) { var knob = document.createElement('i'); knob.className = 'wx-switch-knob'; el.appendChild(knob); }
  }

  // ----------------------------------------------------------------------
  // DOM morph：把新树并入旧树，尽量复用节点（保留滚动位置/CSS过渡/动画）
  // ----------------------------------------------------------------------
  function morph(container, newNodes) {
    morphList(container, newNodes);
  }
  function morphList(parent, newNodes) {
    var old = parent.childNodes;
    var n = Math.max(old.length, newNodes.length);
    for (var i = 0; i < newNodes.length; i++) {
      var nw = newNodes[i];
      var oldNode = parent.childNodes[i];
      if (!oldNode) { parent.appendChild(nw); continue; }
      morphNode(oldNode, nw);
    }
    // 删除多余的旧节点
    while (parent.childNodes.length > newNodes.length) {
      parent.removeChild(parent.lastChild);
    }
  }
  function morphNode(oldNode, nw) {
    if (oldNode.nodeType !== nw.nodeType ||
        (oldNode.nodeType === 1 && oldNode.tagName !== nw.tagName)) {
      oldNode.replaceWith(nw);
      return;
    }
    if (oldNode.nodeType === 3) {
      if (oldNode.nodeValue !== nw.nodeValue) oldNode.nodeValue = nw.nodeValue;
      return;
    }
    if (oldNode.nodeType !== 1) return;

    // 同步属性
    syncAttrs(oldNode, nw);
    // 迁移绑定/状态
    oldNode.__binds = nw.__binds;
    oldNode.__scope = nw.__scope;
    if (tagOf(nw) === 'switch') {
      oldNode.__checked = nw.__checked; oldNode.__onColor = nw.__onColor;
      oldNode.classList.toggle('wx-switch-on', !!nw.__checked);
      oldNode.style.background = (nw.__onColor && nw.__checked) ? nw.__onColor : '';
      if (!oldNode.firstChild) { var k = document.createElement('i'); k.className = 'wx-switch-knob'; oldNode.appendChild(k); }
      return; // switch 内部不再 morph
    }
    if (tagOf(nw) === 'img') {
      // img 自身已由 syncAttrs 处理
    } else {
      morphList(oldNode, Array.prototype.slice.call(nw.childNodes));
    }
    // scroll-top：渲染后应用到真实滚动位置
    var st = nw.getAttribute && nw.getAttribute('scroll-top');
    if (st != null) oldNode.scrollTop = Number(st);
  }
  function syncAttrs(oldEl, nw) {
    if (nw.nodeType !== 1) return;
    var oldAttrs = oldEl.attributes, i;
    // 删除新树没有的
    for (i = oldAttrs.length - 1; i >= 0; i--) {
      var an = oldAttrs[i].name;
      if (!nw.hasAttribute(an)) oldEl.removeAttribute(an);
    }
    // 设置/更新
    var na = nw.attributes;
    for (i = 0; i < na.length; i++) {
      if (oldEl.getAttribute(na[i].name) !== na[i].value) oldEl.setAttribute(na[i].name, na[i].value);
    }
    // 内联 style 由属性同步覆盖；object-fit 等已写入 style 属性
  }

  // ----------------------------------------------------------------------
  // 事件代理：容器上监听 click，向上找带 __binds 的元素并触发
  // ----------------------------------------------------------------------
  function makeEvent(el, native, detail) {
    var ds = {};
    if (el.dataset) for (var key in el.dataset) ds[key] = el.dataset[key];
    return {
      type: native && native.type,
      currentTarget: { dataset: ds, id: el.id || '' },
      target: { dataset: ds, id: el.id || '' },
      detail: detail || {},
      stopPropagation: function () { native && native.stopPropagation(); }
    };
  }
  function fireBind(inst, el, evtName, native, detail) {
    var binds = el.__binds; if (!binds) return false;
    for (var i = 0; i < binds.length; i++) {
      if (binds[i].evt === evtName) {
        var m = inst[binds[i].method];
        if (typeof m === 'function') {
          if (binds[i].stop && native) native.stopPropagation();
          m.call(inst, makeEvent(el, native, detail));
        }
        return true;
      }
    }
    return false;
  }
  function bindContainerEvents(inst) {
    var c = inst.__container;
    c.addEventListener('click', function (native) {
      var el = native.target;
      while (el && el !== c) {
        if (tagOf(el) === 'switch' && el.__binds) {
          var nv = !el.__checked;
          fireBind(inst, el, 'change', native, { value: nv });
          return;
        }
        if (el.__binds && fireBind(inst, el, 'tap', native)) return;
        el = el.parentNode;
      }
    });
  }

  // ----------------------------------------------------------------------
  // setData：合并补丁(支持 "a.b" 路径) → 重渲染该页面
  // ----------------------------------------------------------------------
  function setByPath(obj, path, value) {
    var parts = path.split('.'), o = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (o[parts[i]] == null || typeof o[parts[i]] !== 'object') o[parts[i]] = {};
      o = o[parts[i]];
    }
    o[parts[parts.length - 1]] = value;
  }
  function renderPage(inst) {
    if (!inst.__wxroot) return;
    var nodes = renderChildren(inst.__wxroot, inst.data);
    morph(inst.__container, nodes);
  }

  // ----------------------------------------------------------------------
  // 页面实例：克隆配置、绑定方法、提供 setData / 生命周期
  // ----------------------------------------------------------------------
  function deepClone(v) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(deepClone);
    var o = {}; for (var k in v) o[k] = deepClone(v[k]); return o;
  }
  function createInstance(route, query, openerChannel) {
    var cfg = pageConfigs[route];
    if (!cfg) throw new Error('未注册页面: ' + route);
    var inst = {};
    for (var k in cfg) {
      if (k === 'data') inst.data = deepClone(cfg.data || {});
      else inst[k] = cfg[k];
    }
    if (!inst.data) inst.data = {};
    inst.route = route;
    inst.__query = query || {};
    inst.__channel = openerChannel || new EventChannel();

    inst.setData = function (patch, cb) {
      for (var key in patch) {
        if (key.indexOf('.') >= 0) setByPath(this.data, key, patch[key]);
        else this.data[key] = patch[key];
      }
      renderPage(this);
      if (typeof cb === 'function') cb();
    };
    inst.getOpenerEventChannel = function () { return this.__channel; };
    inst.selectComponent = function () { return null; };
    return inst;
  }

  // ----------------------------------------------------------------------
  // 路由：页面栈。每页一个 .wx-page 容器，栈顶可见，下层保留(隐藏)
  // ----------------------------------------------------------------------
  var rootEl;
  var wxmlCache = {};
  function loadPageAssets(route, done) {
    if (wxmlCache[route]) { done(wxmlCache[route]); return; }
    Promise.all([
      fetch(route + '.wxml').then(function (r) { return r.text(); }),
      fetch(route + '.wxss').then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; })
    ]).then(function (res) {
      injectWxss(route, res[1]);
      var rootNode = parseWxml(res[0]);
      wxmlCache[route] = rootNode;
      done(rootNode);
    });
  }

  function mountPage(route, opts) {
    opts = opts || {};
    loadPageAssets(route, function (wxroot) {
      var inst = createInstance(route, opts.query, opts.channel);
      inst.__wxroot = wxroot;
      var container = document.createElement('div');
      container.className = 'wx-page';
      container.setAttribute('data-route', route);
      inst.__container = container;
      rootEl.appendChild(container);
      bindContainerEvents(inst);
      pageStack.push(inst);

      // 隐藏下层
      updateVisibility();

      // 生命周期
      callHook(inst, 'onLoad', inst.__query);
      renderPage(inst);
      callHook(inst, 'onReady');
      callHook(inst, 'onShow');

      if (typeof opts.afterMount === 'function') opts.afterMount(inst);
    });
  }
  function updateVisibility() {
    for (var i = 0; i < pageStack.length; i++) {
      pageStack[i].__container.style.display = (i === pageStack.length - 1) ? '' : 'none';
    }
  }
  function callHook(inst, name, arg) {
    if (typeof inst[name] === 'function') {
      try { inst[name].call(inst, arg); } catch (e) { console.error('[' + inst.route + '.' + name + ']', e); }
    }
  }

  function navTo(route, opts) { mountPage(route, opts); }
  function navBack(delta) {
    delta = delta || 1;
    while (delta-- > 0 && pageStack.length > 1) {
      var top = pageStack.pop();
      callHook(top, 'onUnload');
      if (top.__container.parentNode) top.__container.parentNode.removeChild(top.__container);
    }
    updateVisibility();
    var cur = pageStack[pageStack.length - 1];
    if (cur) callHook(cur, 'onShow');
  }
  function reLaunch(route, opts) {
    while (pageStack.length) {
      var p = pageStack.pop();
      callHook(p, 'onUnload');
      if (p.__container.parentNode) p.__container.parentNode.removeChild(p.__container);
    }
    mountPage(route, opts);
  }
  function redirectTo(route, opts) {
    if (pageStack.length) {
      var top = pageStack.pop();
      callHook(top, 'onUnload');
      if (top.__container.parentNode) top.__container.parentNode.removeChild(top.__container);
    }
    mountPage(route, opts);
  }

  // route 解析："/pages/chat/chat?x=1" → { route:"pages/chat/chat", query:{x:1} }
  function parseUrl(url) {
    var clean = url.replace(/^\//, '');
    var q = {};
    var qi = clean.indexOf('?');
    if (qi >= 0) {
      clean.slice(qi + 1).split('&').forEach(function (kv) {
        var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
      clean = clean.slice(0, qi);
    }
    return { route: clean, query: q };
  }

  // ----------------------------------------------------------------------
  // WXSS：rpx → px（用 --rpx 变量），page 选择器 → #app；注入 <style>
  // ----------------------------------------------------------------------
  var injectedWxss = {};
  function convertWxss(css) {
    css = css.replace(/(-?[\d.]+)rpx/g, 'calc(var(--rpx) * $1)');
    // 顶层 page 选择器 → #app（仅 app.wxss 用到）
    css = css.replace(/(^|\})\s*page(\s*[\{,])/g, '$1 #app$2');
    return css;
  }
  function injectWxss(key, css) {
    if (injectedWxss[key]) return;
    injectedWxss[key] = true;
    var style = document.createElement('style');
    style.setAttribute('data-wxss', key);
    style.textContent = convertWxss(css);
    document.head.appendChild(style);
  }

  // rpx 基准：手机=整屏宽，桌面=限定"手机框"宽
  function updateRpx() {
    var frame = document.getElementById('app');
    var w = frame ? frame.clientWidth : window.innerWidth;
    document.documentElement.style.setProperty('--rpx', (w / 750) + 'px');
  }
  window.addEventListener('resize', updateRpx);

  // ----------------------------------------------------------------------
  // EventChannel：navigateTo 的 events / eventChannel（chat ↔ call 通信）
  // ----------------------------------------------------------------------
  function EventChannel() { this._h = {}; this._buf = {}; }
  EventChannel.prototype.on = function (name, cb) {
    (this._h[name] = this._h[name] || []).push(cb);
    if (this._buf[name]) { var b = this._buf[name]; delete this._buf[name]; var self = this; b.forEach(function (d) { cb(d); }); }
  };
  EventChannel.prototype.once = function (name, cb) {
    var self = this; function w(d) { cb(d); self.off(name, w); } this.on(name, w);
  };
  EventChannel.prototype.off = function (name, cb) {
    if (!this._h[name]) return; this._h[name] = this._h[name].filter(function (f) { return f !== cb; });
  };
  EventChannel.prototype.emit = function (name, data) {
    var hs = this._h[name];
    if (hs && hs.length) hs.slice().forEach(function (f) { f(data); });
    else (this._buf[name] = this._buf[name] || []).push(data);
  };

  // ----------------------------------------------------------------------
  // wx.* API
  // ----------------------------------------------------------------------
  function frameSize() {
    var f = document.getElementById('app');
    return { w: f ? f.clientWidth : window.innerWidth, h: f ? f.clientHeight : window.innerHeight };
  }
  var wx = {
    // 存储
    setStorageSync: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    getStorageSync: function (k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : ''; } catch (e) { return ''; } },
    removeStorageSync: function (k) { try { localStorage.removeItem(k); } catch (e) {} },

    // 系统信息（无状态栏；宽高取手机框）
    getWindowInfo: function () {
      var s = frameSize();
      return { statusBarHeight: 0, windowWidth: s.w, windowHeight: s.h, screenWidth: s.w, screenHeight: s.h, safeArea: { top: 0, bottom: s.h, left: 0, right: s.w } };
    },
    getSystemInfoSync: function () { return this.getWindowInfo(); },
    // 不提供胶囊 → 业务代码 try/catch 回落默认导航尺寸
    getMenuButtonBoundingClientRect: undefined,

    // 震动
    vibrateShort: function (o) { try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} },
    vibrateLong: function (o) { try { navigator.vibrate && navigator.vibrate(400); } catch (e) {} },

    // 音频
    createInnerAudioContext: function () { return new InnerAudio(); },

    // 导航
    navigateTo: function (o) {
      var u = parseUrl(o.url);
      var channel = new EventChannel();
      // 父页通过 events 注册「子页 emit 回来」的处理
      if (o.events) { for (var name in o.events) channel.on(name, o.events[name]); }
      navTo(u.route, {
        query: u.query, channel: channel,
        afterMount: function (inst) {
          if (typeof o.success === 'function') o.success({ eventChannel: channel });
          if (typeof o.complete === 'function') o.complete({});
        }
      });
    },
    navigateBack: function (o) { navBack((o && o.delta) || 1); if (o && o.success) o.success({}); },
    reLaunch: function (o) { var u = parseUrl(o.url); reLaunch(u.route, { query: u.query }); if (o.success) o.success({}); },
    redirectTo: function (o) { var u = parseUrl(o.url); redirectTo(u.route, { query: u.query }); if (o.success) o.success({}); },
    switchTab: function (o) { var u = parseUrl(o.url); reLaunch(u.route, { query: u.query }); },

    // UI
    showToast: function (o) { showToast(o || {}); },
    hideToast: function () { hideToast(); },
    showModal: function (o) { showModal(o || {}); },
    showLoading: function () {}, hideLoading: function () {},
    previewImage: function (o) { previewImage(o || {}); },

    // selectorQuery
    createSelectorQuery: function () { return new SelectorQuery(); }
  };
  window.wx = wx;

  // ---- InnerAudio ----
  function InnerAudio() {
    var a = new Audio();
    this._a = a; this._src = '';
    Object.defineProperty(this, 'src', {
      get: function () { return this._src; },
      set: function (v) { this._src = v; a.src = assetUrl(v); }
    });
    Object.defineProperty(this, 'loop', { get: function () { return a.loop; }, set: function (v) { a.loop = v; } });
    Object.defineProperty(this, 'volume', { get: function () { return a.volume; }, set: function (v) { a.volume = Math.max(0, Math.min(1, v)); } });
    Object.defineProperty(this, 'autoplay', { get: function () { return a.autoplay; }, set: function (v) { a.autoplay = v; } });
  }
  InnerAudio.prototype.play = function () { try { var p = this._a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} };
  InnerAudio.prototype.pause = function () { try { this._a.pause(); } catch (e) {} };
  InnerAudio.prototype.stop = function () { try { this._a.pause(); this._a.currentTime = 0; } catch (e) {} };
  InnerAudio.prototype.destroy = function () { try { this._a.pause(); this._a.src = ''; } catch (e) {} };
  InnerAudio.prototype.seek = function (s) { try { this._a.currentTime = s; } catch (e) {} };
  InnerAudio.prototype.onError = function (cb) { this._a.addEventListener('error', function (e) { cb && cb(e); }); };
  InnerAudio.prototype.onEnded = function (cb) { this._a.addEventListener('ended', function () { cb && cb(); }); };
  InnerAudio.prototype.onPlay = function (cb) { this._a.addEventListener('play', function () { cb && cb(); }); };
  InnerAudio.prototype.onStop = function () {};
  InnerAudio.prototype.onTimeUpdate = function (cb) { this._a.addEventListener('timeupdate', function () { cb && cb(); }); };

  // ---- SelectorQuery（仅支持 select('#id').boundingClientRect(cb).exec()）----
  function SelectorQuery() { this._inst = null; this._sel = null; this._cb = null; this._fields = null; }
  SelectorQuery.prototype.in = function (inst) { this._inst = inst; return this; };
  SelectorQuery.prototype.select = function (sel) { this._sel = sel; return this; };
  SelectorQuery.prototype.selectViewport = function () { this._sel = '__viewport'; return this; };
  SelectorQuery.prototype.boundingClientRect = function (cb) { this._cb = cb; this._fields = 'rect'; return this; };
  SelectorQuery.prototype.scrollOffset = function (cb) { this._cb = cb; this._fields = 'scroll'; return this; };
  SelectorQuery.prototype.exec = function (cb) {
    var root = this._inst ? this._inst.__container : (pageStack[pageStack.length - 1] && pageStack[pageStack.length - 1].__container) || document;
    var el = null;
    if (this._sel === '__viewport') el = root;
    else if (this._sel && this._sel[0] === '#') el = root.querySelector('#' + CSS.escape(this._sel.slice(1)));
    else if (this._sel) el = root.querySelector(this._sel);
    var res = null;
    if (el) {
      var r = el.getBoundingClientRect();
      if (this._fields === 'scroll') res = { scrollTop: el.scrollTop, scrollLeft: el.scrollLeft, scrollHeight: el.scrollHeight };
      else res = { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: el.scrollHeight || r.height };
    }
    if (this._cb) this._cb(res);
    if (cb) cb([res]);
  };

  // ---- Toast / Modal / PreviewImage ----
  var toastEl;
  function showToast(o) {
    hideToast();
    toastEl = document.createElement('div');
    toastEl.className = 'wx-toast';
    toastEl.textContent = o.title || '';
    document.getElementById('app').appendChild(toastEl);
    var dur = o.duration || 1500;
    if (o.mask) toastEl.classList.add('wx-toast-mask');
    toastEl.__t = setTimeout(hideToast, dur);
  }
  function hideToast() { if (toastEl) { clearTimeout(toastEl.__t); toastEl.remove(); toastEl = null; } }

  function showModal(o) {
    var mask = document.createElement('div');
    mask.className = 'wx-modal-mask';
    mask.innerHTML =
      '<div class="wx-modal">' +
      '<div class="wx-modal-title"></div>' +
      '<div class="wx-modal-content"></div>' +
      '<div class="wx-modal-btns">' +
      (o.showCancel === false ? '' : '<div class="wx-modal-btn wx-cancel"></div>') +
      '<div class="wx-modal-btn wx-confirm"></div>' +
      '</div></div>';
    mask.querySelector('.wx-modal-title').textContent = o.title || '提示';
    mask.querySelector('.wx-modal-content').textContent = o.content || '';
    var confirm = mask.querySelector('.wx-confirm');
    confirm.textContent = o.confirmText || '确定';
    if (o.confirmColor) confirm.style.color = o.confirmColor;
    confirm.addEventListener('click', function () { mask.remove(); o.success && o.success({ confirm: true, cancel: false }); o.complete && o.complete({}); });
    var cancel = mask.querySelector('.wx-cancel');
    if (cancel) {
      cancel.textContent = o.cancelText || '取消';
      if (o.cancelColor) cancel.style.color = o.cancelColor;
      cancel.addEventListener('click', function () { mask.remove(); o.success && o.success({ confirm: false, cancel: true }); o.complete && o.complete({}); });
    }
    document.getElementById('app').appendChild(mask);
  }

  function previewImage(o) {
    var urls = (o.urls || []).map(assetUrl);
    var cur = assetUrl(o.current || urls[0]);
    var mask = document.createElement('div');
    mask.className = 'wx-preview-mask';
    var img = document.createElement('img');
    img.src = cur; img.className = 'wx-preview-img';
    mask.appendChild(img);
    mask.addEventListener('click', function () { mask.remove(); });
    document.getElementById('app').appendChild(mask);
  }

  // ----------------------------------------------------------------------
  // 启动器
  // ----------------------------------------------------------------------
  var APP_PAGES = [
    'pages/boot/boot',
    'pages/chatlist/chatlist',
    'pages/chat/chat',
    'pages/call/call',
    'pages/moments/moments',
    'pages/settings/settings',
    'pages/select/select',
    'pages/privacy/privacy'
  ];
  // 模块脚本(用 module.exports)：engine 与 data，按依赖顺序
  var MODULE_FILES = [
    'engine/story-engine.js',
    'data/chapter1.js', 'data/chapter2.js', 'data/chapter3.js',
    'data/index.js'
  ];

  function fetchText(src) {
    return fetch(src).then(function (r) {
      if (!r.ok) throw new Error('加载失败: ' + src);
      return r.text();
    });
  }
  // 在独立函数作用域中执行源文件（等价小程序的模块隔离），
  // 避免顶层 const/let 互相冲突（app/chapters/StoryEngine 等）。
  function execScript(code, src, asModule, route) {
    if (route !== undefined) window.__route = route;
    var mod = { exports: {} };
    var factory = new Function('module', 'exports', 'require', code + '\n//# sourceURL=' + src);
    factory.call(window, mod, mod.exports, window.require);
    if (asModule) registry[basename(src)] = mod.exports;
  }

  function removeSplash() {
    var s = document.getElementById('boot-splash');
    if (s && s.parentNode) s.parentNode.removeChild(s);
  }

  function boot() {
    rootEl = document.getElementById('app');
    updateRpx();

    // 待加载脚本清单（保持执行顺序：engine→data→app→pages）
    var scripts = MODULE_FILES.map(function (f) { return { f: f, mod: true }; })
      .concat([{ f: 'app.js', mod: false }])
      .concat(APP_PAGES.map(function (r) { return { f: r + '.js', mod: false, route: r }; }));

    // 并行抓取：所有脚本文本 + 全局样式 + 首页(boot)的 wxml/wxss（首屏提速）
    var texts = {};
    var jobs = scripts.map(function (s) { return fetchText(s.f).then(function (t) { texts[s.f] = t; }); });
    jobs.push(fetch('app.wxss').then(function (r) { return r.ok ? r.text() : ''; }).then(function (c) { injectWxss('app', c); }));
    var firstRoute = APP_PAGES[0];
    jobs.push(Promise.all([
      fetchText(firstRoute + '.wxml'),
      fetch(firstRoute + '.wxss').then(function (r) { return r.ok ? r.text() : ''; })
    ]).then(function (res) { injectWxss(firstRoute, res[1]); wxmlCache[firstRoute] = parseWxml(res[0]); }).catch(function () {}));

    Promise.all(jobs).then(function () {
      // 顺序执行（同步、极快），保证依赖与 route 关联
      scripts.forEach(function (s) { execScript(texts[s.f], s.f, s.mod, s.route); });
      updateRpx();
      removeSplash();
      reLaunch(firstRoute, {});
    }).catch(function (e) {
      console.error(e);
      removeSplash();
      document.getElementById('app').innerHTML = '<pre style="color:#f88;padding:20px;white-space:pre-wrap">启动失败：' + e.message + '</pre>';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
