// data/chapter1.js — 第一章《妈妈》
// 设定：深夜，你收到已故母亲微信发来的消息。
// 数值键：sanity 理智 / yang 阳气 / clue 线索 / battery 电量
//
// 结局取决于：①最终是否"开门" ②全程累积的"线索"是否够高（看穿了它）

const AMB = '/assets/audio/ambience.mp3';
const SFX_IMPACT = '/assets/audio/sfx_impact.mp3'; // 跳吓重击
const SFX_SCREAM = '/assets/audio/sfx_scream.mp3'; // 尖叫
const SFX_HEART  = '/assets/audio/sfx_heart.mp3';  // 心跳

const meta = {
  contact: '妈妈',
  avatarText: '妈',
  avatarColor: '#c0504d',
  title: '妈妈',
  preview: '宝，到家了吗？妈给你留了灯…',
  time: '00:47',
  unread: 2
};

const script = [
  { type: 'sys', text: '凌晨 00:47' },
  { type: 'narration', text: '你加完班回到出租屋，反锁了门。' },
  { type: 'narration', text: '手机在黑暗里亮了一下。' },

  { type: 'msg', from: '妈妈', text: '宝，到家了吗？', typing: true },
  { type: 'msg', from: '妈妈', text: '妈给你留了灯，别摸黑。', typing: true },

  { type: 'narration', text: '你盯着那个备注名——「妈妈」。' },
  { type: 'narration', text: '上个月的葬礼，是你亲手合上的盖子。' },
  { type: 'narration', text: '你想起她生前最爱念的那句——「电费贵，人走灯灭」。' },
  { type: 'stat', target: 'sanity', value: -12, effect: 'shake' },

  { type: 'label', name: 'c1_first' },
  { type: 'choice', prompt: '你颤抖着打字', options: [
    { text: '妈？是你吗', reply: '妈？是你吗', stat: { yang: -6 }, goto: 'reply_path' },
    { text: '你是谁，别用她的微信', stat: { sanity: 4, clue: 5 }, goto: 'suspect_path' },
    { text: '（不回，盯着屏幕）', stat: { sanity: -6 }, goto: 'silent_path' }
  ]},

  { type: 'label', name: 'reply_path' },
  { type: 'msg', from: '妈妈', text: '是我呀，傻孩子。', typing: true },
  { type: 'msg', from: '妈妈', text: '你最近是不是又没好好吃饭。', typing: true },
  { type: 'narration', text: '这是妈妈才会说的话。可她不会再说了。' },
  { type: 'stat', target: 'yang', value: -6 },
  { type: 'goto', target: 'merge1' },

  { type: 'label', name: 'suspect_path' },
  { type: 'msg', from: '妈妈', text: '……你不想妈妈了吗。', typing: true },
  { type: 'msg', from: '妈妈', text: '妈妈好冷。', creepy: true, typing: true },
  { type: 'stat', target: 'sanity', value: -8 },
  { type: 'goto', target: 'merge1' },

  { type: 'label', name: 'silent_path' },
  { type: 'msg', from: '妈妈', text: '妈妈知道你在看。', typing: true, delay: 2200 },
  { type: 'msg', from: '妈妈', text: '把窗帘拉上，别让它看见你。', creepy: true, typing: true },
  { type: 'stat', target: 'sanity', value: -10, effect: 'shake' },
  { type: 'goto', target: 'merge1' },

  { type: 'label', name: 'merge1' },
  { type: 'sys', text: '00:53' },
  { type: 'narration', text: '电量在往下掉。明明出门前是满的。' },
  { type: 'battery', value: -20 },

  { type: 'narration', text: '右上角的电池红了一下。你想起包里好像有个充电宝。' },
  { type: 'choice', prompt: '', options: [
    { text: '摸黑去翻包，找充电宝', goto: 'charge_go' },
    { text: '别动，先盯着手机', reply: '（我没敢动。）', stat: { sanity: -4 }, goto: 'charge_skip' }
  ]},

  { type: 'label', name: 'charge_go' },
  { type: 'narration', text: '你把手伸进包里。指尖先碰到的，是一只冰凉的、不属于你的手。' },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'stat', target: 'sanity', value: -8, effect: 'shake' },
  { type: 'narration', text: '你猛地缩回手——包里只有你的充电宝。你颤抖着把线插上。' },
  { type: 'battery', value: 45 },
  { type: 'stat', target: 'clue', value: 4 },
  { type: 'goto', target: 'charge_done' },

  { type: 'label', name: 'charge_skip' },
  { type: 'narration', text: '你死死攥着手机，看电量一格、一格地往下掉。' },
  { type: 'goto', target: 'charge_done' },

  { type: 'label', name: 'charge_done' },
  { type: 'msg', from: '妈妈', text: '宝，帮妈妈做件事，好不好。', typing: true },
  { type: 'choice', prompt: '', options: [
    { text: '你说。', reply: '你说。', goto: 'task_yes' },
    { text: '我不信你是我妈。', reply: '我不信你是我妈。', stat: { clue: 8, sanity: -4 }, goto: 'task_no' }
  ]},

  { type: 'label', name: 'task_yes' },
  { type: 'msg', from: '妈妈', text: '去阳台，把那盆花搬进来。', typing: true },
  { type: 'msg', from: '妈妈', text: '它在外面，等我很久了。', creepy: true, typing: true },
  { type: 'stat', target: 'yang', value: -8, effect: 'shake' },
  { type: 'goto', target: 'verify' },

  { type: 'label', name: 'task_no' },
  { type: 'msg', from: '妈妈', text: '那你说——', typing: true },
  { type: 'msg', from: '妈妈', text: '妈妈左手腕那道疤，是怎么来的？', typing: true },
  { type: 'choice', prompt: '（这是只有家里人才知道的事）', options: [
    { text: '烫的。我小时候打翻了热汤。', reply: '烫的，我小时候打翻了热汤。', stat: { clue: 10 }, goto: 'verify_good' },
    { text: '……我不记得了。', reply: '……我不记得了。', stat: { sanity: -8, clue: -5 }, goto: 'verify' },
    { text: '你根本不知道，对不对。', reply: '你根本不知道，对不对。', stat: { clue: 6, yang: -6 }, goto: 'verify' }
  ]},

  { type: 'label', name: 'verify_good' },
  { type: 'msg', from: '妈妈', text: '……对。', typing: true, delay: 2600 },
  { type: 'narration', text: '对面停顿了很久，久得你以为断了。' },
  { type: 'msg', from: '妈妈', text: '可你妈妈的疤，在右手腕。', creepy: true, typing: true, delay: 2600 },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'stat', target: 'sanity', value: -14, effect: 'shake' },
  { type: 'stat', target: 'clue', value: 12 },
  { type: 'goto', target: 'scare_call_setup' },

  { type: 'label', name: 'verify' },
  { type: 'msg', from: '妈妈', text: '……你怎么不说话了。', typing: true },
  { type: 'msg', from: '妈妈', text: '是不是有人在你旁边。', creepy: true, typing: true },
  { type: 'stat', target: 'sanity', value: -6 },
  { type: 'goto', target: 'scare_call_setup' },

  { type: 'label', name: 'scare_call_setup' },
  { type: 'sys', text: '01:03' },
  { type: 'narration', text: '聊天框顶上跳出一行字：「对方请求语音通话」。' },
  { type: 'battery', value: -10 },
  { type: 'call', from: '妈妈', avatarText: '妈', avatarColor: '#c0504d', mode: 'scare',
    audio: AMB, duration: 11,
    subtitles: [
      { at: 600, text: '电话那头，是一片很深的杂音……' },
      { at: 3000, text: '（很轻、很近的呼吸声）', vibrate: true },
      { at: 6000, text: '“……宝……开……门……”' },
      { at: 8800, text: '“妈妈，就在门外。”', vibrate: true, sfx: SFX_IMPACT }
    ],
    stat: { yang: -6 }
  },
  { type: 'stat', target: 'sanity', value: -10, effect: 'shake' },
  { type: 'sfx', audio: SFX_HEART },
  { type: 'narration', text: '你下意识看向门。门缝底下——没有光。' },

  { type: 'msg', from: '妈妈', text: '给你拍了张家里。灯一直给你亮着。', typing: true },
  { type: 'msg', from: '妈妈', image: '/assets/img/mom_livingroom.jpg', typing: true, delay: 2200 },
  { type: 'narration', text: '……这是你家的客厅。没错。' },
  { type: 'narration', text: '可你此刻正缩在黑暗里——那盏灯，你根本没开。' },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'stat', target: 'sanity', value: -8, effect: 'shake' },
  { type: 'stat', target: 'clue', value: 6 },

  { type: 'narration', text: '你慌乱地退出聊天，点开朋友圈想找点正常的东西看。' },
  { type: 'narration', text: '最上面一条，是「妈妈」一小时前发的：炖了汤，等宝回家。' },
  { type: 'narration', text: '可她的号，明明一个月没动过了。第三张照片的窗后——站着个人影。' },
  { type: 'narration', text: '配文最后一句是：「灯也给你留着。」' },
  { type: 'narration', text: '……可你妈妈一辈子，人走灯灭。' },
  { type: 'stat', target: 'clue', value: 10 },
  { type: 'narration', text: '（你随时能从「发现 - 朋友圈」回去再看一眼。）' },

  { type: 'label', name: 'decision_call' },
  { type: 'sys', text: '01:09' },
  { type: 'narration', text: '手机又震了。这次是一个未知号码。' },
  { type: 'call', from: '未知号码', avatarText: '?', avatarColor: '#444', mode: 'choice', countdown: 8,
    options: [
      { text: '接听', reply: '（我接了。）', stat: { yang: -10, clue: 5 }, goto: 'after_accept' },
      { text: '拒绝', reply: '（我把手机扣在桌上。）', stat: { sanity: -6 }, goto: 'after_decline' }
    ],
    timeoutOption: { reply: '（我没敢动，铃声响到自己停。）', stat: { sanity: -10, yang: -5 }, goto: 'after_timeout' }
  },

  { type: 'label', name: 'after_accept' },
  { type: 'narration', text: '接通的一瞬，听筒里是你自己的声音：' },
  { type: 'narration', text: '“别信她。别开门。”' },
  { type: 'stat', target: 'clue', value: 8 },
  { type: 'goto', target: 'climax' },

  { type: 'label', name: 'after_decline' },
  { type: 'msg', from: '妈妈', text: '你为什么不接', typing: false, delay: 200 },
  { type: 'msg', from: '妈妈', text: '你为什么不接', typing: false, delay: 200 },
  { type: 'msg', from: '妈妈', text: '你为什么不接', creepy: true, typing: false, delay: 200 },
  { type: 'stat', target: 'sanity', value: -8, effect: 'shake' },
  { type: 'goto', target: 'climax' },

  { type: 'label', name: 'after_timeout' },
  { type: 'narration', text: '铃声停了。屋里静得能听见自己的心跳。' },
  { type: 'narration', text: '然后，门把手轻轻响了一下。' },
  { type: 'stat', target: 'sanity', value: -6, effect: 'shake' },
  { type: 'goto', target: 'climax' },

  { type: 'label', name: 'climax' },
  { type: 'sys', text: '01:20' },
  { type: 'narration', text: '你终于明白，「妈妈」两个字背后的，不是她。' },
  { type: 'msg', from: '妈妈', text: '电费很贵的，宝。', creepy: true, typing: true },
  { type: 'msg', from: '妈妈', text: '你的电，省下来，留给妈妈就好。', creepy: true, typing: true },
  { type: 'narration', text: '你这才明白手机为什么一直在掉电——是它，在你这儿取暖。' },
  { type: 'stat', target: 'clue', value: 6 },
  { type: 'msg', from: '妈妈', text: '天快亮了。最后一次——', typing: true },
  { type: 'msg', from: '妈妈', text: '开门，还是不开？', creepy: true, typing: true },
  { type: 'battery', value: -15 },
  { type: 'choice', prompt: '', options: [
    { text: '我不会开门。你不是我妈。', reply: '我不会开门。你不是我妈。', stat: { clue: 10, sanity: 5 }, goto: 'ending_branch' },
    { text: '妈，我开。', reply: '妈，我开。', stat: { yang: -30 }, goto: 'ending_taken' },
    { text: '（长按，强行关机）', reply: '（长按，强行关机。）', stat: { sanity: 8 }, goto: 'ending_off' }
  ]},

  { type: 'label', name: 'ending_branch' },
  { type: 'branch', when: { stat: 'clue', op: '>=', value: 65 }, goto: 'ending_good', else: 'ending_bad_sanity' },

  { type: 'label', name: 'ending_good' },
  { type: 'narration', text: '你死死盯着门，一个字一个字念出来：你不是我妈。' },
  { type: 'narration', text: '门外的东西，安静了。' },
  { type: 'sys', text: '05:14 · 天亮了' },
  { type: 'narration', text: '阳光照进来时，那个「妈妈」的对话框，连同备注，消失了。' },
  { type: 'narration', text: '你删掉了聊天记录。手还在抖——但你活下来了。' },
  { type: 'narration', text: '临出门，你下意识伸手，把屋里的灯，全关了。' },
  { type: 'ending', kind: 'good', title: '活 下 来', text: '人走灯灭——你终于做对了一次。\n可你忽然想起：你从没把妈妈的微信删掉过，而它，还在列表里。\n（第一章 完）' },

  { type: 'label', name: 'ending_bad_sanity' },
  { type: 'narration', text: '你嘴上说着「你不是我妈」，心里却开始动摇。' },
  { type: 'narration', text: '万一……万一真的是她呢？' },
  { type: 'narration', text: '你反复读那句话，读到天亮，读到它不再像一句话。' },
  { type: 'ending', kind: 'bad', title: '失 智', text: '你守住了门，却没守住自己。\n后来邻居说，整夜都听见你在门后笑。\n（坏结局 · 理智归零）' },

  { type: 'label', name: 'ending_taken' },
  { type: 'narration', text: '你走到门口，深吸一口气，拧开了锁。' },
  { type: 'narration', text: '门外，没有人。' },
  { type: 'sfx', audio: SFX_SCREAM },
  { type: 'narration', text: '但你的影子，已经先一步迈了出去。' },
  { type: 'ending', kind: 'bad', title: '被 带 走', text: '你开了门。\n第二天，出租屋还在，只是再没人见过你。\n（坏结局 · 阳气归零）' },

  { type: 'label', name: 'ending_off' },
  { type: 'narration', text: '你长按电源键，屏幕一点点暗下去。' },
  { type: 'narration', text: '世界终于安静了。' },
  { type: 'narration', text: '黑下去的屏幕，映出你身后——多出来的那张脸。' },
  { type: 'ending', kind: 'neutral', title: '· 待 续 ·', text: '你关了机，躲过了这一夜。\n可你知道，下一次开机，它还在。\n（未完）' }
];

module.exports = { meta, script };
