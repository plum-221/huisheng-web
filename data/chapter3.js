// data/chapter3.js — 第三章《回声》（大结局 · 三部曲收束）
// 设定：你一次次"逃过"那一夜，却又一次次在同一个深夜醒来。这一次，你开始怀疑——
//   不对劲的从来不是"妈妈"，是你自己。
// 收两个悬念：①朋友圈"窗后人影" = 你 ②未知号码（疑似你自己）的真相。
// 真相：停电那夜，妈妈在黑里等你；你在回家路上出了事，没到家。
//   你们一个在屋里等、一个在门外回不去。手机掉电=你冷，想回家、想要那点暖。
// 反转：前两章"走进灯里=被带走"；这一章看穿真相后，走进灯里=回家团聚（释怀）。
// 数值键：sanity 理智 / yang 阳气 / clue 线索 / battery 电量

const AMB = '/assets/audio/ambience.mp3';
const SFX_IMPACT = '/assets/audio/sfx_impact.mp3';
const SFX_SCREAM = '/assets/audio/sfx_scream.mp3';
const SFX_HEART  = '/assets/audio/sfx_heart.mp3';

const meta = {
  contact: '妈妈',
  avatarText: '妈',
  avatarColor: '#c0504d',
  title: '回声',
  preview: '宝，到家了吗？妈给你留着灯…',
  time: '00:47',
  unread: 1,
  // 大结局：开局电量低，时间无多
  initStats: { sanity: 100, yang: 100, clue: 50, battery: 40 }
};

const script = [
  { type: 'sys', text: '凌晨 00:47' },
  { type: 'narration', text: '又是这个点。又是这一夜。' },
  { type: 'narration', text: '你换过城市、删过对话框、关过所有的灯。可一闭眼再睁开——还是这间屋，还是 00:47。' },
  { type: 'narration', text: '你已经数不清，这是第几次了。' },
  { type: 'stat', target: 'sanity', value: -6 },

  { type: 'msg', from: '妈妈', text: '宝，到家了吗？', typing: true },
  { type: 'narration', text: '一模一样的第一句。' },
  { type: 'narration', text: '可这一次，你忽然很冷静。你终于敢去想那个一直不敢想的问题——' },
  { type: 'narration', text: '不对劲的，会不会从来都不是她。' },
  { type: 'stat', target: 'clue', value: 8 },

  // 手电上线（沿用第2章机制）
  { type: 'narration', text: '屋里又黑了下去。你点开手电——这个动作，你做过太多次了。' },
  { type: 'torch', on: true },
  { type: 'wait', ms: 500 },

  // —— 真相第一层：照自己 ——
  { type: 'label', name: 'mirror' },
  { type: 'narration', text: '你鬼使神差地，把手机摄像头，翻向了自己。' },
  { type: 'choice', prompt: '看，还是不看？', options: [
    { text: '打开前置，照一照自己的脸', stat: { clue: 10, sanity: -10 }, goto: 'mirror_look' },
    { text: '不敢看，把摄像头翻回去', stat: { sanity: -6, clue: -2 }, goto: 'mirror_no' }
  ]},

  { type: 'label', name: 'mirror_look' },
  { type: 'narration', text: '屏幕里，是你的脸。' },
  { type: 'msg', from: '妈妈', image: '/assets/img/ch3_selfie.jpg', typing: true, delay: 2000 },
  { type: 'narration', text: '可那张脸太白了，白得不像活人。眼睛是睁着的，却没有一点光。' },
  { type: 'narration', text: '——和你在朋友圈那张照片里，窗后那个人影，一模一样的脸。' },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'stat', target: 'sanity', value: -12, effect: 'shake' },
  { type: 'stat', target: 'clue', value: 10 },
  { type: 'goto', target: 'moments3' },

  { type: 'label', name: 'mirror_no' },
  { type: 'narration', text: '你飞快地把摄像头翻了回去。但在它翻转的半秒里，你还是瞥见了——' },
  { type: 'narration', text: '镜头里的那个人，没有跟着你眨眼。' },
  { type: 'sfx', audio: SFX_HEART },
  { type: 'stat', target: 'sanity', value: -8, effect: 'shake' },
  { type: 'goto', target: 'moments3' },

  // —— 真相第二层：窗后人影 = 你 ——
  { type: 'label', name: 'moments3' },
  { type: 'sys', text: '00:55' },
  { type: 'narration', text: '你打开朋友圈，翻到最底下，那条妈妈一个月前的旧动态。' },
  { type: 'narration', text: '第三张照片，窗后的人影还在。你把它放到最大。' },
  { type: 'narration', text: '那是从屋里，往窗外拍的。玻璃外面，站着的那个人——是你。' },
  { type: 'narration', text: '你一直在窗外。隔着一层玻璃，看着屋里那盏，为你留着的灯。' },
  { type: 'stat', target: 'clue', value: 14 },
  { type: 'stat', target: 'sanity', value: -8 },

  // —— 回拨未知号码 ——
  { type: 'label', name: 'callback' },
  { type: 'narration', text: '通讯录里，那个未知号码还在。前两夜，它一直想拦住你。' },
  { type: 'narration', text: '这一次，你决定回拨过去。' },
  { type: 'battery', value: -6 },
  { type: 'choice', prompt: '', options: [
    { text: '拨过去，听清那是谁', stat: { clue: 8 }, goto: 'callback_yes' },
    { text: '不拨，我已经猜到了', stat: { clue: 12, sanity: -6 }, goto: 'callback_no' }
  ]},

  { type: 'label', name: 'callback_yes' },
  { type: 'call', from: '未知号码', avatarText: '?', avatarColor: '#444', mode: 'scare',
    audio: AMB, duration: 11,
    subtitles: [
      { at: 500, text: '嘟——接通了。' },
      { at: 2600, text: '电话那头，是马路上的风声、远处的车流……' },
      { at: 5600, text: '一个很急的声音，是你自己：', vibrate: true },
      { at: 8200, text: '“我快到家了，妈，你别等门——”', vibrate: true, sfx: SFX_IMPACT }
    ],
    stat: { sanity: -8 }
  },
  { type: 'narration', text: '那是活着的你。永远停在回家路上，永远只差最后一段。' },
  { type: 'narration', text: '那通电话，那一夜之后，再也没能接通。' },
  { type: 'stat', target: 'clue', value: 10 },
  { type: 'goto', target: 'truth' },

  { type: 'label', name: 'callback_no' },
  { type: 'narration', text: '你没有拨。你已经知道那头是谁了。' },
  { type: 'narration', text: '是那一夜，在回家路上的你。手机举着，正给妈妈报平安——“我快到了”。' },
  { type: 'narration', text: '那句话，没说完。' },
  { type: 'stat', target: 'sanity', value: -6 },
  { type: 'goto', target: 'truth' },

  // —— 真相揭全 ——
  { type: 'label', name: 'truth' },
  { type: 'sys', text: '01:08' },
  { type: 'narration', text: '停电的那一夜，妈妈一个人在黑里，点着应急灯，给你留着门、留着灯、留着一桌的菜。' },
  { type: 'narration', text: '她等到了天亮，等到了灯油烧尽，也没等到你推门进来。' },
  { type: 'narration', text: '因为你，在回家的路上，再也回不来了。' },
  { type: 'narration', text: '你们一个在屋里等，一个在门外回不去。隔着一夜的黑，隔着一层再也推不开的门。' },
  { type: 'stat', target: 'clue', value: 8 },
  { type: 'narration', text: '"妈给你留着灯"——不是威胁。是她一直，一直没舍得关。' },
  { type: 'narration', text: '手机为什么总在掉电？因为是你。你太冷了。你只是想回家，想要那一点点暖。' },
  { type: 'stat', target: 'sanity', value: -6 },

  // —— Climax：那盏灯，那扇门 ——
  { type: 'label', name: 'climax' },
  { type: 'sys', text: '01:20' },
  { type: 'narration', text: '客厅那盏灯，又一次，凭空亮了。这一次，你没有害怕。' },
  { type: 'msg', from: '妈妈', text: '宝，门开着呢。', typing: true },
  { type: 'msg', from: '妈妈', text: '菜要凉了。回来吃饭吧。', typing: true },
  { type: 'msg', from: '妈妈', image: '/assets/img/ch3_light.jpg', typing: true, delay: 2400 },
  { type: 'narration', text: '照片里，是你家。门开着，灯亮着，桌上摆着两副碗筷。' },
  { type: 'narration', text: '一副是她的。另一副，空了很久很久，一直在等人坐下。' },
  { type: 'stat', target: 'sanity', value: -6 },
  { type: 'battery', value: -8 },
  { type: 'msg', from: '妈妈', text: '宝，最后问你一次——', typing: true },
  { type: 'msg', from: '妈妈', text: '回家，还是，再走一遍那条路？', typing: true },
  { type: 'choice', prompt: '（电量只剩最后一格了）', options: [
    { text: '关掉手电，走进那盏灯里', reply: '妈，我回来了。', stat: { yang: -10 }, goto: 'ending_branch' },
    { text: '转身，再走一遍回家的路', reply: '（我转过身，又走进了那条黑路。）', stat: { sanity: -8 }, goto: 'ending_echo' },
    { text: '（长按电源键，把这一夜按灭）', reply: '（我把手机，按灭了。）', stat: { sanity: 4 }, goto: 'ending_loop' }
  ]},

  { type: 'label', name: 'ending_branch' },
  { type: 'branch', when: { stat: 'clue', op: '>=', value: 75 }, goto: 'ending_home', else: 'ending_lost' },

  // —— 真·好结局：看穿真相、释怀回家 ——
  { type: 'label', name: 'ending_home' },
  { type: 'torch', on: false },
  { type: 'narration', text: '你关掉手电。不再需要它了——前面就是光。' },
  { type: 'narration', text: '你推开那扇等了你太久的门。妈妈坐在灯下，回过头，像你每一个迟归的夜里那样，轻轻说：' },
  { type: 'narration', text: '"回来啦。快洗手，吃饭。"' },
  { type: 'sys', text: '— 灯，终于可以关了 —' },
  { type: 'narration', text: '你在那副空了很久的碗筷前，坐了下来。' },
  { type: 'narration', text: '窗外，再没有谁，站在玻璃外面看灯了。' },
  { type: 'ending', kind: 'good', title: '回 家', text: '你不是被带走，是终于到家了。\n那盏为你留了太久的灯，第二天清晨，安安静静地灭了。\n像一句迟到了很久、终于说出口的——我回来了。\n（《回声》· 全篇完）' },

  // —— 坏结局·理智：没认清自己就走进去 ——
  { type: 'label', name: 'ending_lost' },
  { type: 'narration', text: '你走向那盏灯。可你始终没敢想清楚，走进去的，到底是不是"回家"。' },
  { type: 'narration', text: '光裹住你的那一刻，你忽然认不出那张脸了——它在笑，可那不是妈妈，也不是你。' },
  { type: 'sfx', audio: SFX_SCREAM },
  { type: 'narration', text: '你没分清谁在等你，就把手交了出去。' },
  { type: 'ending', kind: 'bad', title: '认 错', text: '你以为那是回家，其实你连自己是谁都没想明白。\n灯还亮着，桌边多了个看不清脸的人影。\n下一夜，它会用你的脸，等下一个迟归的人。\n（坏结局 · 没看穿真相）' },

  // —— 坏结局·阳气：又一次没回家 ——
  { type: 'label', name: 'ending_echo' },
  { type: 'narration', text: '你转过身，又一次走进那条黑下来的路。你总觉得，只要再走一遍，这次就能到家。' },
  { type: 'narration', text: '可这条路没有尽头。你会在 00:47 再次醒来，再收到那句"到家了吗"，再一次，走不到门口。' },
  { type: 'narration', text: '屋里的灯，会一直为你亮着。窗外的人影，会一直，是你。' },
  { type: 'ending', kind: 'bad', title: '回 声', text: '你成了那个一直在回家、却永远到不了的回声。\n妈妈的灯，你的冷，这一夜，会一直循环下去。\n（坏结局 · 永困门外）' },

  // —— 中性结局：把这一夜按灭（循环重启）——
  { type: 'label', name: 'ending_loop' },
  { type: 'narration', text: '你长按电源键。那盏灯，连同那句没说完的"回来吃饭"，一起暗了下去。' },
  { type: 'narration', text: '黑暗里很安静。安静得，像是什么都没发生过。' },
  { type: 'narration', text: '可你知道——下一次睁眼，还会是 00:47。她还会在那头，问你：到家了吗。' },
  { type: 'ending', kind: 'neutral', title: '· 又一夜 ·', text: '你又一次，把这一夜按灭了。\n灯还会亮，门还会开，她还会等。\n直到有一夜，你终于敢走进去。\n（未完 · 循环）' }
];

module.exports = { meta, script };
