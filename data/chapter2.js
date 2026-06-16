// data/chapter2.js — 第二章《停电那夜·她来接你》
// 设定：第一章活下来后的某夜，小区深夜大停电。手机成了唯一的光源 + 唯一的外联。
// 电量从字面意义上变成命。新机制：手电筒（软压力）——
//   开灯耗电快但安心、理智稳；关灯省电但黑暗里"它"会靠近、掉理智。
// 数值键：sanity 理智 / yang 阳气 / clue 线索 / battery 电量
//
// 结局取决于：①最终是「开灯认她 / 关灯逃出门 / 强行关机」 ②全程累积的"线索"是否够高（看穿真相）

const AMB = '/assets/audio/ambience.mp3';
const SFX_IMPACT = '/assets/audio/sfx_impact.mp3'; // 跳吓重击
const SFX_SCREAM = '/assets/audio/sfx_scream.mp3'; // 尖叫
const SFX_HEART  = '/assets/audio/sfx_heart.mp3';  // 心跳

const meta = {
  contact: '妈妈',
  avatarText: '妈',
  avatarColor: '#c0504d',
  title: '停电那夜',
  preview: '宝，停电了吧？别怕，妈给你留着灯…',
  time: '23:58',
  unread: 1,
  // 本章开局数值（新章节进入时重置）：电量压到 55%，让"省电 vs 驱赶"从一开始就紧
  initStats: { sanity: 100, yang: 100, clue: 50, battery: 55 }
};

const script = [
  { type: 'sys', text: '深夜 23:58' },
  { type: 'narration', text: '上一夜之后，你搬了家、删了那个对话框。' },
  { type: 'narration', text: '可「妈妈」两个字，还安安静静躺在你的通讯录里。你没敢再删第二次。' },
  { type: 'narration', text: '今晚你又加班到很晚。刚躺下——' },

  { type: 'narration', text: '啪。' },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'narration', text: '整栋楼的灯，连同走廊声控灯，一起灭了。小区停电了。' },
  { type: 'narration', text: '窗外一片死黑，连对面楼的轮廓都看不见。' },
  { type: 'stat', target: 'sanity', value: -6 },

  { type: 'narration', text: '你摸到手机。屏幕的光，是这屋里唯一的光。' },
  { type: 'narration', text: '右上角：电量 55%。没插充电器——停电了，插了也没用。' },

  { type: 'msg', from: '妈妈', text: '宝，停电了吧？', typing: true },
  { type: 'msg', from: '妈妈', text: '别怕。妈给你留着灯呢。', typing: true },
  { type: 'narration', text: '你的呼吸停了一下。那个对话框，自己跳了出来。' },
  { type: 'stat', target: 'sanity', value: -8, effect: 'shake' },

  // —— 手电筒上线 ——
  { type: 'narration', text: '你点开手机手电筒。屏幕右下角，多出一个开关。' },
  { type: 'narration', text: '（右下角可随时开关手电。开灯费电、但看得见；关灯省电、可黑暗里…说不准有什么。）' },
  { type: 'torch', on: true },
  { type: 'wait', ms: 600 },

  { type: 'label', name: 'c2_first' },
  { type: 'choice', prompt: '一束光，还是省下这点电？', options: [
    { text: '打开手电，照一圈客厅', stat: { sanity: 4 }, goto: 'sweep_on' },
    { text: '先不开，黑着回她', stat: { sanity: -6, clue: 4 }, goto: 'sweep_off' }
  ]},

  { type: 'label', name: 'sweep_on' },
  { type: 'narration', text: '光柱扫过客厅。沙发、茶几、关着的门——空的。你松了口气。' },
  { type: 'narration', text: '只是电量，肉眼可见地往下掉了一格。' },
  { type: 'goto', target: 'reply1' },

  { type: 'label', name: 'sweep_off' },
  { type: 'narration', text: '你忍住没开灯，在黑暗里打字。' },
  { type: 'narration', text: '黑暗里，好像有什么，比你更早适应了黑。' },
  { type: 'stat', target: 'sanity', value: -4 },
  { type: 'goto', target: 'reply1' },

  { type: 'label', name: 'reply1' },
  { type: 'msg', from: '妈妈', text: '你新家这间客厅，妈妈也来过的。', typing: true },
  { type: 'msg', from: '妈妈', text: '沙发后面那个角落，最暖和。', creepy: true, typing: true },
  { type: 'stat', target: 'sanity', value: -6, effect: 'shake' },

  // —— 沙发后的影子 ——
  { type: 'narration', text: '你下意识把手电对准了沙发后那个角落。' },
  { type: 'choice', prompt: '', options: [
    { text: '照过去', goto: 'sofa_look' },
    { text: '不敢照，把手电关了', stat: { sanity: -8, clue: 4 }, goto: 'sofa_dark' }
  ]},

  { type: 'label', name: 'sofa_look' },
  { type: 'narration', text: '光柱钉在沙发背后。' },
  { type: 'msg', from: '妈妈', image: '/assets/img/ch2_sofa.jpg', typing: true, delay: 1800 },
  { type: 'narration', text: '——什么都没有。只是地上你随手扔的外套，堆成了一个蜷着的形状。' },
  { type: 'narration', text: '可你盯着它的时候，它好像，呼吸了一下。' },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'stat', target: 'sanity', value: -10, effect: 'shake' },
  { type: 'stat', target: 'clue', value: 6 },
  { type: 'goto', target: 'moments_clue' },

  { type: 'label', name: 'sofa_dark' },
  { type: 'narration', text: '你把手电关了，假装那个角落不存在。' },
  { type: 'narration', text: '可黑暗里，你清清楚楚听见——那个角落，传来一声很轻的、满足的叹息。' },
  { type: 'sfx', audio: SFX_HEART },
  { type: 'stat', target: 'sanity', value: -6, effect: 'shake' },
  { type: 'goto', target: 'moments_clue' },

  // —— 朋友圈线索回收（揭一半真相）——
  { type: 'label', name: 'moments_clue' },
  { type: 'sys', text: '00:11' },
  { type: 'narration', text: '你想找点正常的东西压一压，手指划到了朋友圈。' },
  { type: 'narration', text: '又是那条一个月前的旧动态：炖了汤，等宝回家。第三张照片的窗后，那个人影还在。' },
  { type: 'narration', text: '只是这一次，你认出来了——那扇窗的位置，那盏亮着的灯。' },
  { type: 'narration', text: '那是妈妈走的那一夜。也停电了。她一个人，在黑里，点着应急灯，等你回家。' },
  { type: 'narration', text: '你那晚加班，没回。' },
  { type: 'stat', target: 'clue', value: 12 },
  { type: 'stat', target: 'sanity', value: -8 },
  { type: 'narration', text: '"灯给你留着"——她不是在威胁你。她是在补上那一夜，没等到的你。' },
  { type: 'stat', target: 'clue', value: 6 },

  // —— 门外 / 猫眼 ——
  { type: 'label', name: 'door_beat' },
  { type: 'narration', text: '咚。咚。门，被敲响了。' },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'battery', value: -8 },
  { type: 'msg', from: '妈妈', text: '宝，妈到楼下了。这就上来。', typing: true },
  { type: 'msg', from: '妈妈', text: '你从猫眼看看，是不是妈妈。', creepy: true, typing: true },
  { type: 'choice', prompt: '', options: [
    { text: '开手电，凑到猫眼看', stat: { sanity: -4 }, goto: 'peep_look' },
    { text: '不看，背靠着门坐下', stat: { sanity: -8, yang: -4, clue: 4 }, goto: 'peep_no' }
  ]},

  { type: 'label', name: 'peep_look' },
  { type: 'narration', text: '你屏住呼吸，把眼睛贴上猫眼。手电的光，从门缝下面漏进走廊。' },
  { type: 'msg', from: '妈妈', image: '/assets/img/ch2_door.jpg', typing: true, delay: 2000 },
  { type: 'narration', text: '走廊是空的。可猫眼的鱼眼里，门正对面——贴着一张脸，正从外面，往里看你。' },
  { type: 'sfx', audio: SFX_SCREAM },
  { type: 'stat', target: 'sanity', value: -14, effect: 'shake' },
  { type: 'stat', target: 'clue', value: 8 },
  { type: 'goto', target: 'scare_call_setup' },

  { type: 'label', name: 'peep_no' },
  { type: 'narration', text: '你不敢看，整个人背靠着门，滑坐到地上。' },
  { type: 'narration', text: '隔着一层门板，你听见有人，也在门外，慢慢坐了下来。和你背靠着背。' },
  { type: 'sfx', audio: SFX_HEART },
  { type: 'stat', target: 'sanity', value: -10, effect: 'shake' },
  { type: 'goto', target: 'scare_call_setup' },

  // —— 惊吓来电 ——
  { type: 'label', name: 'scare_call_setup' },
  { type: 'sys', text: '00:33' },
  { type: 'narration', text: '手机震了起来——「妈妈 请求语音通话」。接通它会更费电，可你怕错过什么。' },
  { type: 'battery', value: -6 },
  { type: 'call', from: '妈妈', avatarText: '妈', avatarColor: '#c0504d', mode: 'scare',
    audio: AMB, duration: 12,
    subtitles: [
      { at: 600, text: '听筒里，是停电那种很沉的安静……' },
      { at: 3000, text: '（很近的、贴着话筒的呼吸）', vibrate: true },
      { at: 6200, text: '"宝……黑不黑……"' },
      { at: 9000, text: '"妈给你……把灯……点上……"', vibrate: true, sfx: SFX_IMPACT }
    ],
    stat: { yang: -8 }
  },
  { type: 'stat', target: 'sanity', value: -8, effect: 'shake' },
  { type: 'sfx', audio: SFX_HEART },
  { type: 'narration', text: '挂断的瞬间，你客厅的灯——明明停着电——亮了。' },
  { type: 'narration', text: '一盏暖黄的灯，凭空亮在漆黑的客厅里，照着空无一人的沙发。' },
  { type: 'stat', target: 'clue', value: 8 },

  // —— 限时抉择来电：未知号码（疑似你自己）——
  { type: 'label', name: 'decision_call' },
  { type: 'narration', text: '紧接着，又一个来电。未知号码。和上一夜，一模一样的号——像是你自己的。' },
  { type: 'call', from: '未知号码', avatarText: '?', avatarColor: '#444', mode: 'choice', countdown: 8,
    options: [
      { text: '接听', reply: '（我接了。）', stat: { clue: 8, yang: -6 }, goto: 'after_accept' },
      { text: '拒绝', reply: '（我没接。）', stat: { sanity: -6 }, goto: 'after_decline' }
    ],
    timeoutOption: { reply: '（铃声响到自己停，我没敢动。）', stat: { sanity: -10, yang: -4 }, goto: 'after_timeout' }
  },

  { type: 'label', name: 'after_accept' },
  { type: 'narration', text: '接通的一瞬，是你自己的声音，又快又急：' },
  { type: 'narration', text: '"那盏灯——别让它点亮。灯一亮，你就走不了了。趁电还没耗光，关掉手电，去门口。"' },
  { type: 'stat', target: 'clue', value: 10 },
  { type: 'goto', target: 'climax' },

  { type: 'label', name: 'after_decline' },
  { type: 'msg', from: '妈妈', text: '别接他的。', typing: true },
  { type: 'msg', from: '妈妈', text: '他想抢走你，不让你陪妈妈。', creepy: true, typing: true },
  { type: 'stat', target: 'sanity', value: -8, effect: 'shake' },
  { type: 'goto', target: 'climax' },

  { type: 'label', name: 'after_timeout' },
  { type: 'narration', text: '铃声停了。客厅那盏不该亮的灯，又暖了一分，像是在等你过去。' },
  { type: 'stat', target: 'sanity', value: -6, effect: 'shake' },
  { type: 'goto', target: 'climax' },

  // —— Climax ——
  { type: 'label', name: 'climax' },
  { type: 'sys', text: '00:49' },
  { type: 'narration', text: '电量见底了。手电的光开始发虚，屏幕一下下地暗。' },
  { type: 'msg', from: '妈妈', text: '宝，过来。', typing: true },
  { type: 'msg', from: '妈妈', text: '到灯底下来，妈妈给你留的位子，一直空着。', creepy: true, typing: true },
  { type: 'msg', from: '妈妈', image: '/assets/img/ch2_momface.jpg', creepy: true, typing: true, delay: 2400 },
  { type: 'narration', text: '照片里，是那盏灯下的妈妈。她在笑。可她的脸，是你合上棺盖前，最后看到的那张脸。' },
  { type: 'sfx', audio: SFX_IMPACT },
  { type: 'stat', target: 'sanity', value: -12, effect: 'shake' },
  { type: 'battery', value: -10 },
  { type: 'msg', from: '妈妈', text: '电也快没了。最后一次——', typing: true },
  { type: 'msg', from: '妈妈', text: '到灯底下来，还是，逃出这扇门？', creepy: true, typing: true },
  { type: 'choice', prompt: '（手电还剩最后一点光）', options: [
    { text: '关掉手电，摸黑冲向门口', reply: '（我关了灯，朝门口冲。）', stat: { clue: 8, sanity: 4 }, goto: 'ending_branch' },
    { text: '走到灯下，认下她', reply: '妈，我来了。', stat: { yang: -30 }, goto: 'ending_taken' },
    { text: '（长按电源键，强行关机）', reply: '（我把手机，按灭了。）', stat: { sanity: 6 }, goto: 'ending_off' }
  ]},

  { type: 'label', name: 'ending_branch' },
  { type: 'branch', when: { stat: 'clue', op: '>=', value: 70 }, goto: 'ending_good', else: 'ending_bad_sanity' },

  { type: 'label', name: 'ending_good' },
  { type: 'torch', on: false },
  { type: 'narration', text: '你关掉手电，把那盏暖黄的灯，连同它照亮的一切，全留在了身后。' },
  { type: 'narration', text: '你摸黑撞开门，冲下漆黑的楼梯。一步都没敢回头。' },
  { type: 'sys', text: '05:30 · 天快亮了' },
  { type: 'narration', text: '小区的电，在天蒙蒙亮时来了。家家户户的灯，齐刷刷亮起。' },
  { type: 'narration', text: '只有你那间客厅的灯，在所有灯亮起的那一秒——灭了。' },
  { type: 'narration', text: '像是有人，终于肯走了。又像是，终于死心了。' },
  { type: 'ending', kind: 'good', title: '逃 出 门', text: '你没去赴那场迟到了一整年的约。\n你知道那不是赎罪——那是另一种被带走。\n可手机相册里，多了一张你从没拍过的照片：一盏灯下，两个空位。\n（第二章 完）' },

  { type: 'label', name: 'ending_bad_sanity' },
  { type: 'narration', text: '你想冲向门口，脚却像钉在了地上。' },
  { type: 'narration', text: '那盏灯太暖了。黑了一整夜的你，太想，走进那点光里。' },
  { type: 'narration', text: '"就坐一会儿，"你对自己说，"就一会儿。"' },
  { type: 'ending', kind: 'bad', title: '失 智', text: '天亮来电时，邻居说你家灯一直亮着。\n他们破门进来，看见你坐在空沙发边的地上，腾出半个身子，\n像是在给谁，让出灯下的位子。\n（坏结局 · 理智归零）' },

  { type: 'label', name: 'ending_taken' },
  { type: 'narration', text: '你走到灯下。那把空了一年的椅子，就在那里。' },
  { type: 'narration', text: '你坐下的瞬间，手机彻底黑了。屋里所有的光，一起熄灭。' },
  { type: 'sfx', audio: SFX_SCREAM },
  { type: 'narration', text: '黑暗里，一只很暖的手，轻轻搭上了你的手背。"乖。这回，没让你等。"' },
  { type: 'ending', kind: 'bad', title: '到 灯 下', text: '第二天，那间出租屋退了租。\n房东打扫时说，客厅角落总也擦不干净，\n像是常年，坐着个人。\n（坏结局 · 阳气归零）' },

  { type: 'label', name: 'ending_off' },
  { type: 'narration', text: '你长按电源键。最后那点光，一寸寸缩回屏幕里。' },
  { type: 'narration', text: '客厅那盏灯，也跟着你的屏幕，一起暗了下去。' },
  { type: 'narration', text: '彻底的黑暗里，你听见有人，在你耳边，很轻地叹了口气。' },
  { type: 'narration', text: '"……那妈妈，再等等你。"' },
  { type: 'ending', kind: 'neutral', title: '· 待 续 ·', text: '你关了机，熬过了这一夜。\n可下次开机，那盏灯，还会为你亮着。\n（未完）' }
];

module.exports = { meta, script };
