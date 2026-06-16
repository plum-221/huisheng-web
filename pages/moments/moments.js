const app = getApp();

const POSTS = [
  {
    id: 'p1', name: '外卖小哥·骑士', avatarText: '骑', avatarColor: '#f0a020',
    text: '今晚这片小区雾好大，楼道灯一直闪，导航都飘了，差点找不到楼。大家写清楚门牌啊🥲',
    imgs: [{ src: '/assets/img/door.jpg' }],
    time: '1小时前', location: '同心小区',
    likes: ['李姐', '楼下便利店'],
    comments: [{ name: '李姐', text: '雾大慢点骑' }]
  },
  {
    id: 'p2', name: '同事·李姐', avatarText: '李', avatarColor: '#576b95',
    text: '加班到现在，整栋楼就我们组的灯还亮着。回家路上一个人都没有，瘆得慌。',
    imgs: [], time: '2小时前', location: '',
    likes: ['我', '前台小王'],
    comments: [
      { name: '前台小王', text: '我刚走，楼道感应灯一直闪' },
      { name: '李姐', text: '@前台小王 对！我也看见了，以为眼花' }
    ]
  },
  {
    id: 'p3', name: '我', avatarText: '我', avatarColor: '#07c160',
    text: '搬完家一个月了，还是不习惯一个人住。妈，我好想你。',
    imgs: [{ src: '/assets/img/mom_livingroom.jpg' }],
    time: '昨天 23:10', location: '',
    likes: ['李姐', '表哥', '妈妈'],
    comments: [
      { name: '表哥', text: '常回来吃饭，姨走了你也要照顾好自己' },
      { name: '妈妈', text: '妈一直都在呀，灯给你留着。', dead: true }
    ]
  },
  {
    id: 'p4', name: '妈妈', avatarText: '妈', avatarColor: '#c0504d', creepy: true,
    text: '炖了汤等宝回家。门没锁，灯也给你留着。',
    imgs: [
      { src: '/assets/img/mom_soup.jpg' },
      { src: '/assets/img/door.jpg' },
      { src: '/assets/img/window_figure.jpg' }
    ],
    time: '此刻', location: '家',
    likes: ['我'],
    comments: [
      { name: '我', text: '？这条是什么时候发的，我怎么没印象' },
      { name: '妈妈', text: '宝，第三张照片里站着的，是你吗？', dead: true }
    ]
  }
];

Page({
  data: { statusBarH: 20, navBarH: 44, posts: [] },

  onLoad() {
    const nav = app.getNav();
    const posts = POSTS.map(p => Object.assign({}, p, {
      likeStr: (p.likes || []).join('，')
    }));
    this.setData({ statusBarH: nav.statusBarH, navBarH: nav.navBarH, posts });
  },

  onBack() { wx.navigateBack({ delta: 1 }); },
  onCamera() { wx.showToast({ title: '你现在没心情发动态', icon: 'none' }); },
  onAct(e) {
    const id = e.currentTarget.dataset.id;
    if (id === 'p4') wx.showToast({ title: '评论框打不开了…', icon: 'none' });
    else wx.showToast({ title: '已赞', icon: 'none' });
  }
});
