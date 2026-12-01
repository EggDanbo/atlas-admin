/**
 * 协同办公数据
 *
 * 公告的标题和正文决定了演示时的「真实感」，随机生成的字符串一眼假，
 * 所以这几条数据手写。
 */
import { toDateTimeString } from './random'

interface Announcement {
  id: string
  title: string
  type: string
  content: string
  publisher: string
  publish_time: string
  status: string
  read_count: number
  total_count: number
  is_top: string
  ctime: string
}

const DAY = 24 * 3600 * 1000

function time(daysAgo: number, hour = 9): string {
  const date = new Date(Date.now() - daysAgo * DAY)
  date.setHours(hour, 30, 0, 0)
  return toDateTimeString(date)
}

const RAW: Array<Partial<Announcement> & { title: string }> = [
  {
    title: '关于 2026 年元旦放假安排的通知',
    type: '通知',
    publisher: '行政管理部',
    publish_time: time(0, 9),
    status: '已发布',
    read_count: 118,
    total_count: 126,
    is_top: '是',
    content: '各部门：\n根据国务院办公厅通知精神，2027 年 1 月 1 日（星期四）放假一天，与周末连休。\n请各部门提前安排好工作，做好节前安全检查，值班安排另行通知。\n\n行政管理部\n2026 年 12 月 1 日',
  },
  {
    title: '《员工考勤管理办法》修订版发布',
    type: '制度',
    publisher: '人力资源部',
    publish_time: time(1, 10),
    status: '已发布',
    read_count: 104,
    total_count: 126,
    is_top: '是',
    content: '为适应弹性办公需要，对原《员工考勤管理办法》作如下修订：\n1. 新增「弹性班次」，上班时间可在 8:30—10:00 之间浮动；\n2. 外勤打卡需上传现场照片，部门负责人确认后生效；\n3. 月度补卡次数由 3 次调整为 5 次。\n新办法自发布之日起执行，旧版同时废止。',
  },
  {
    title: '第四季度全员大会通知',
    type: '通知',
    publisher: '总经办',
    publish_time: time(3, 14),
    status: '已发布',
    read_count: 96,
    total_count: 126,
    is_top: '否',
    content: '定于本周五下午 14:00 在一号会议室召开第四季度全员大会，\n会议内容包括：季度经营情况通报、优秀团队表彰、下季度工作部署。\n请各部门安排好工作，准时参会，出差同事可通过线上会议接入。',
  },
  {
    title: '关于规范费用报销流程的公告',
    type: '公告',
    publisher: '财务管理部',
    publish_time: time(5, 11),
    status: '已发布',
    read_count: 88,
    total_count: 126,
    is_top: '否',
    content: '近期报销单据退回率偏高，主要为发票抬头错误、事由描述不清。\n请各位同事注意：\n1. 发票抬头须为公司全称；\n2. 差旅报销需附行程单；\n3. 单笔 5000 元以上需部门总监审批。\n自下月起，不符合要求的单据将直接退回重提。',
  },
  {
    title: '办公区网络升级维护安排',
    type: '通知',
    publisher: '信息技术部',
    publish_time: time(7, 16),
    status: '已发布',
    read_count: 112,
    total_count: 126,
    is_top: '否',
    content: '为提升办公网络稳定性，将于本周六 20:00 至次日 02:00 进行核心交换机升级。\n维护期间办公区有线、无线网络将中断，VPN 不受影响。\n请提前保存工作内容，避免数据丢失。',
  },
  {
    title: '新员工入职指引（2026 修订版）',
    type: '制度',
    publisher: '人力资源部',
    publish_time: time(10, 9),
    status: '已发布',
    read_count: 63,
    total_count: 126,
    is_top: '否',
    content: '新版入职指引已更新，涵盖工位申领、系统账号开通、导师分配、试用期考核节点。\n新同事请在入职首周内完成阅读，并在 OA 上确认。',
  },
  {
    title: '关于开展年度信息安全培训的通知',
    type: '通知',
    publisher: '信息技术部',
    publish_time: time(12, 15),
    status: '已发布',
    read_count: 74,
    total_count: 126,
    is_top: '否',
    content: '按集团要求，全体在职员工需在 12 月 20 日前完成信息安全线上培训并通过考核。\n培训入口：OA 首页 → 学习中心 → 信息安全专题。\n未通过者将影响年度考核。',
  },
  {
    title: '停车场车位调整公告',
    type: '公告',
    publisher: '行政管理部',
    publish_time: time(15, 10),
    status: '已发布',
    read_count: 91,
    total_count: 126,
    is_top: '否',
    content: '因园区施工，B 区车位自本周起临时调整至 C 区，请按现场指引停放。\n恢复时间另行通知。',
  },
  {
    title: '关于启用电子印章的通知',
    type: '通知',
    publisher: '总经办',
    publish_time: time(18, 11),
    status: '已发布',
    read_count: 85,
    total_count: 126,
    is_top: '否',
    content: '自下月起，合同、证明类文件统一使用电子印章，纸质用印需另行申请。\n电子印章在 OA「合同用印」流程中自动加盖，无需线下跑签。',
  },
  {
    title: '年度体检安排（草稿）',
    type: '通知',
    publisher: '人力资源部',
    publish_time: time(1, 17),
    status: '草稿',
    read_count: 0,
    total_count: 126,
    is_top: '否',
    content: '体检机构与时间待定，本稿仅供内部讨论，勿外发。',
  },
  {
    title: '办公用品申领规则调整（草稿）',
    type: '制度',
    publisher: '行政管理部',
    publish_time: time(2, 16),
    status: '草稿',
    read_count: 0,
    total_count: 126,
    is_top: '否',
    content: '拟将申领周期由每周一次调整为每两周一次，待审批后发布。',
  },
  {
    title: '消防演练通知',
    type: '通知',
    publisher: '行政管理部',
    publish_time: time(22, 9),
    status: '已发布',
    read_count: 120,
    total_count: 126,
    is_top: '否',
    content: '定于下周三上午 10:00 组织消防疏散演练，预计用时 30 分钟。\n听到警报后请按疏散指示有序撤离至南广场集合。',
  },
]

const ANNOUNCEMENTS: Announcement[] = RAW.map((item, index) => ({
  id: `ANN${String(index + 1).padStart(3, '0')}`,
  title: item.title,
  type: item.type ?? '公告',
  content: item.content ?? '',
  publisher: item.publisher ?? '行政管理部',
  publish_time: item.publish_time ?? time(index + 1),
  status: item.status ?? '已发布',
  read_count: item.read_count ?? 0,
  total_count: item.total_count ?? 126,
  is_top: item.is_top ?? '否',
  ctime: item.publish_time ?? time(index + 1),
}))

/** 列表：置顶的排前面，其余按发布时间倒序 */
export function resolveAnnouncementList(params: Recordable) {
  let list = [...ANNOUNCEMENTS]

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.title.includes(keyword)
      || item.publisher.includes(keyword)
      || item.content.includes(keyword),
    )
  }

  const type = String(params.type ?? '').trim()
  if (type)
    list = list.filter(item => item.type === type)

  const status = String(params.status ?? '').trim()
  if (status)
    list = list.filter(item => item.status === status)

  list.sort((a, b) => {
    if (a.is_top !== b.is_top)
      return a.is_top === '是' ? -1 : 1
    return b.publish_time.localeCompare(a.publish_time)
  })

  return {
    list,
    totalcount: list.length,
    page: 1,
    pageindex: 0,
    pagesize: list.length,
    totalpages: 1,
    isempty: list.length === 0,
  }
}

export function resolveAnnouncementDetail(id: string) {
  return ANNOUNCEMENTS.find(item => item.id === id) ?? ANNOUNCEMENTS[0]
}
