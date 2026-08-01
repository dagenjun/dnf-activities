/**
 * COLG 福利整合贴活动数据
 * 来源：https://bbs.colg.cn/thread-9121783-1-1.html
 * 最后更新：2026-07-23
 */

export const colgActivities = [
  // ========== 限时活动 ==========
  {
    id: 'colg-1',
    title: '社区20周年庆',
    startDate: '2026-07-23',
    endDate: '2026-08-18',
    source: 'colg',
    url: 'https://hub.bbs.colg.cn/activity/Colg20th/index.html',
    description: '完成每日任务提升战力，战力达到指定数值可挑战NPC领取更多奖励，组队可叠加战力',
    rewards: '梦想白金、黑钻、疲劳药等',
    category: '每日参与',
    createdAt: Date.now() - 100000
  },
  {
    id: 'colg-2',
    title: 'DNF逐浪节海岛牌登场',
    startDate: '2026-07-23',
    endDate: '2026-08-26',
    source: 'official',
    url: 'https://dnf.qq.com/cp/celebration/',
    description: '每日通关4次深渊后可在活动页面抽奖一次，累计抽奖达到指定次数可额外领取更多奖励',
    rewards: '+10增幅券、深渊票、装备提升礼盒等',
    category: '每日参与',
    createdAt: Date.now() - 200000
  },
  {
    id: 'colg-3',
    title: '千海天X闪光网吧活动',
    startDate: '2026-07-23',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://dnf.qq.com/cp/a2025wangbafuli/hl_index.html',
    description: '仅在QQ特权网吧内参与该活动',
    rewards: 'QB、增幅券、耕耘套购买基金等',
    category: '每日参与',
    createdAt: Date.now() - 300000
  },
  {
    id: 'colg-4',
    title: 'DNF×START活动',
    startDate: '2026-07-23',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://my.start.qq.com/act/my_activity_v2/?group_id=1&act_id=174',
    description: '每日在活动页面占卜后可抽奖1次，抽奖券可用于抽取道具奖励',
    rewards: '黑钻、疲劳药、装备提升礼盒等',
    category: '每日参与',
    createdAt: Date.now() - 400000
  },
  {
    id: 'colg-5',
    title: '微信游戏圈活动',
    startDate: '2026-07-23',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://game.gtimg.cn/images/dnf/act/a20250116index/pc/activity/qrcode2.png',
    description: '进入页面后点击游戏介绍，可查看到累积签到和每日抽奖标签',
    rewards: '疲劳药、增幅券、契约等',
    category: '每日参与',
    createdAt: Date.now() - 500000
  },
  {
    id: 'colg-6',
    title: 'DNF助手专栏订阅有礼',
    startDate: '2026-07-23',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://dzhu.qq.com/fe/dnf/column-subscribtion/dz_share/dz_5gjp1z9o5igv/',
    description: '订阅全部6个专栏后可领取全部道具奖励',
    rewards: '黑钻、深渊票、宠物饲料等',
    category: '助手活动',
    createdAt: Date.now() - 600000
  },
  {
    id: 'colg-7',
    title: '果味一整夏',
    startDate: '2026-07-09',
    endDate: '2026-08-19',
    source: 'official',
    url: 'https://dnf.qq.com/cp/a20260709gift/',
    description: '查看5位虚拟角色的心动剧情后可领取对应奖励，分享活动还可额外领取更多奖励',
    rewards: '深渊票、疲劳药、装备提升礼盒等',
    category: '限时活动',
    createdAt: Date.now() - 700000
  },
  {
    id: 'colg-8',
    title: 'DNF抖音官号活动',
    startDate: '2026-07-23',
    endDate: '2026-08-06',
    source: 'official',
    url: 'https://bbs.colg.cn/thread-9618266-1-1.html',
    description: '关注DNF抖音官号后可领取专属组队框一次，完成活动页面的任务可获得抽奖次数',
    rewards: '组队边框、黑钻、雷米等',
    category: '限时活动',
    createdAt: Date.now() - 800000
  },
  {
    id: 'colg-9',
    title: '末世录攻略指引',
    startDate: '2026-05-28',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://dnf.qq.com/cp/a20260528mslgl/',
    description: '完成活动页面的教学任务后可领取对应奖励',
    rewards: '黑钻、灵魂武器自选、调整箱等',
    category: '攻略指引',
    createdAt: Date.now() - 900000
  },
  {
    id: 'colg-10',
    title: '千海天回流引导秘籍',
    startDate: '2026-01-07',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://dnf.qq.com/cp/a20260107guide/',
    description: '在活动页面查看攻略后可领取礼包一份',
    rewards: '装备提升礼盒、疲劳药、黑钻',
    category: '回流活动',
    createdAt: Date.now() - 1000000
  },
  {
    id: 'colg-11',
    title: '绑定手机领好礼',
    startDate: '2023-08-17',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://dnf.qq.com/cp/a20230817info/',
    description: '在活动页面绑定手机后可领取666欢乐代币券，已绑定用户直接领取即可',
    rewards: '666欢乐代币券',
    category: '长期活动',
    createdAt: Date.now() - 1100000
  },
  {
    id: 'colg-12',
    title: '助手活动-编年史',
    startDate: '2026-07-23',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://mwegame.qq.com/fe/dnf/calculation',
    description: '需下载DNF助手APP参与',
    rewards: '时装券、引导石、调整箱等',
    category: '助手活动',
    createdAt: Date.now() - 1200000
  },
  // ========== 长期活动 ==========
  {
    id: 'colg-13',
    title: '心悦游戏特权专区',
    startDate: '2023-11-03',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://act.xinyue.qq.com/act/a20231103dnf/index.html',
    description: '特邀会员以及心悦会员每周在线30分钟/每月在线120分钟/每月领取周礼包和月礼包总次数达5次/每日完成任务可获成就点/充值返利',
    rewards: '引导石、装备提升礼盒、复活币等',
    category: '长期活动',
    createdAt: Date.now() - 1300000
  },
  {
    id: 'colg-14',
    title: 'DNF道聚城',
    startDate: '2023-01-01',
    endDate: '2026-12-31',
    source: 'official',
    url: 'https://daoju.qq.com/mall/judou.shtml?sBizCode=dnf',
    description: '每天可登陆道聚城手机APP完成任务获取聚豆兑换奖励',
    rewards: '装备品级调整箱、高级装扮兑换券等',
    category: '长期活动',
    createdAt: Date.now() - 1400000
  }
];
