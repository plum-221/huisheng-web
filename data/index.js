// data/index.js — 章节注册表。加新章节就在这里加一行 require。
const chapter1 = require('./chapter1.js');
const chapter2 = require('./chapter2.js');
const chapter3 = require('./chapter3.js');

const chapters = {
  1: chapter1,
  2: chapter2,
  3: chapter3
};

module.exports = {
  get(n) { return chapters[n] || null; },
  has(n) { return !!chapters[n]; },
  max() { return Math.max.apply(null, Object.keys(chapters).map(Number)); },
  // 选关页用：[{ n, title, contact }]
  list() {
    return Object.keys(chapters).map(Number).sort((a, b) => a - b).map(n => ({
      n,
      title: (chapters[n].meta && chapters[n].meta.title) || ('第' + n + '章'),
      contact: chapters[n].meta && chapters[n].meta.contact
    }));
  }
};
