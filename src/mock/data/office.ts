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

/* ==================== 公文：发文 ==================== */

export interface DispatchDoc {
  id: string
  doc_no: string
  title: string
  secret_level: string
  urgency: string
  drafter: string
  draft_date: string
  receiver: string
  status: string
  pages: number
  content: string
  ctime: string
}

/** 发文稿件的流转状态，按顺序推进 */
export const DISPATCH_STATUS = ['拟稿', '核稿中', '待签发', '已签发', '已分发', '已归档']

const DISPATCH_RAW: Array<Partial<DispatchDoc> & { title: string }> = [
  {
    title: '关于报送 2026 年度工作总结的通知',
    secret_level: '内部',
    urgency: '普通',
    drafter: '王建国',
    receiver: '各部门',
    status: '已分发',
    pages: 3,
    content: '各部门：\n为全面总结本年度工作，请于 12 月 20 日前将本部门工作总结报送至总经办。\n总结应包含：年度重点任务完成情况、存在问题、下年度工作思路，字数控制在 3000 字以内。\n\n特此通知。',
  },
  {
    title: '关于调整安全生产领导小组成员的通知',
    secret_level: '内部',
    urgency: '普通',
    drafter: '李慧敏',
    receiver: '各部门、各分公司',
    status: '已签发',
    pages: 2,
    content: '因人员变动，经研究决定调整安全生产领导小组成员，调整后的名单如下：\n组长：张启明\n副组长：王建国、李慧敏\n成员：各部门负责人\n领导小组办公室设在安全环保部，负责日常工作。',
  },
  {
    title: '关于开展 2026 年度内部审计工作的通知',
    secret_level: '秘密',
    urgency: '急件',
    drafter: '陈思远',
    receiver: '财务部、采购部、资产管理部',
    status: '待签发',
    pages: 5,
    content: '按照年度审计计划，将于 12 月对采购、资产两个业务线开展内部审计。\n请相关部门提前准备合同台账、验收单据、资产盘点表等资料，配合审计组工作。',
  },
  {
    title: '关于印发《差旅费管理办法》的通知',
    secret_level: '公开',
    urgency: '普通',
    drafter: '刘晓东',
    receiver: '全体员工',
    status: '已归档',
    pages: 8,
    content: '《差旅费管理办法》已经总经理办公会审议通过，现予印发，自 2027 年 1 月 1 日起施行。\n原《差旅费报销规定》同时废止。',
  },
  {
    title: '关于举办第十届职工运动会的通知',
    secret_level: '公开',
    urgency: '普通',
    drafter: '李慧敏',
    receiver: '各分工会',
    status: '已分发',
    pages: 2,
    content: '定于 12 月中旬举办第十届职工运动会，设田径、球类、趣味项目共 12 项。\n请各分工会于 12 月 5 日前完成报名。',
  },
  {
    title: '关于进一步加强合同管理的意见',
    secret_level: '内部',
    urgency: '普通',
    drafter: '张启明',
    receiver: '各业务部门',
    status: '核稿中',
    pages: 4,
    content: '针对近期合同审查中发现的条款缺失、用印不规范等问题，提出以下意见：\n一、合同须经法务审核后方可用印；\n二、重大合同实行双人会签；\n三、建立合同履约跟踪台账。',
  },
  {
    title: '关于做好冬季安全生产工作的通知',
    secret_level: '内部',
    urgency: '急件',
    drafter: '王建国',
    receiver: '各生产单位',
    status: '已签发',
    pages: 3,
    content: '入冬以来气温骤降，为防范各类安全事故，现就有关工作通知如下：\n一、开展设备防冻检查；\n二、加强用电用火管理；\n三、落实值班值守制度。',
  },
  {
    title: '关于申报 2027 年度培训计划的通知',
    secret_level: '公开',
    urgency: '普通',
    drafter: '李慧敏',
    receiver: '各部门',
    status: '拟稿',
    pages: 2,
    content: '请各部门结合业务需要，于本月 25 日前将 2027 年度培训需求报送人力资源部。',
  },
  {
    title: '关于表彰 2026 年度先进集体的决定',
    secret_level: '公开',
    urgency: '普通',
    drafter: '张启明',
    receiver: '各部门',
    status: '已分发',
    pages: 2,
    content: '经各部门推荐、评优委员会评审，决定授予技术研发中心等 5 个单位「2026 年度先进集体」称号。',
  },
  {
    title: '关于规范公务用车管理的通知',
    secret_level: '内部',
    urgency: '普通',
    drafter: '陈思远',
    receiver: '各部门',
    status: '已归档',
    pages: 3,
    content: '为加强公务用车管理，即日起所有用车须通过 OA 提交用车申请，经部门负责人审批后由行政部统一调度。',
  },
]

export const DISPATCH_DOCS: DispatchDoc[] = DISPATCH_RAW.map((item, index) => ({
  id: `DIS${String(index + 1).padStart(3, '0')}`,
  doc_no: `示例发〔2026〕${String(28 - index).padStart(3, '0')}号`,
  title: item.title,
  secret_level: item.secret_level ?? '内部',
  urgency: item.urgency ?? '普通',
  drafter: item.drafter ?? '王建国',
  draft_date: time(index * 2 + 1, 10),
  receiver: item.receiver ?? '各部门',
  status: item.status ?? '拟稿',
  pages: item.pages ?? 2,
  content: item.content ?? '',
  ctime: time(index * 2 + 1, 10),
}))

/** 发文列表：按拟稿时间倒序 */
export function resolveDispatchList(params: Recordable) {
  let list = [...DISPATCH_DOCS]

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.title.includes(keyword) || item.doc_no.includes(keyword) || item.drafter.includes(keyword),
    )
  }

  const status = String(params.status ?? '').trim()
  if (status)
    list = list.filter(item => item.status === status)

  list.sort((a, b) => b.draft_date.localeCompare(a.draft_date))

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

export function resolveDispatchDetail(id: string) {
  return DISPATCH_DOCS.find(item => item.id === id) ?? DISPATCH_DOCS[0]
}

/* ==================== 公文：收文 ==================== */

export interface ReceiveDoc {
  id: string
  doc_no: string
  from_unit: string
  title: string
  receive_date: string
  secret_level: string
  urgency: string
  status: string
  handler: string
  pages: number
  content: string
  ctime: string
}

export const RECEIVE_STATUS = ['待拟办', '待批办', '承办中', '已归档']

const RECEIVE_RAW: Array<Partial<ReceiveDoc> & { title: string, from_unit: string }> = [
  {
    from_unit: '市市场监督管理局',
    title: '关于开展企业年度报告公示工作的通知',
    secret_level: '公开',
    urgency: '普通',
    status: '已归档',
    handler: '刘晓东',
    pages: 2,
    content: '各企业：\n请于 2027 年 1 月 1 日至 6 月 30 日期间，通过国家企业信用信息公示系统报送上一年度年度报告。',
  },
  {
    from_unit: '省人力资源和社会保障厅',
    title: '关于调整社会保险缴费基数上下限的通知',
    secret_level: '公开',
    urgency: '急件',
    status: '承办中',
    handler: '李慧敏',
    pages: 3,
    content: '自 2027 年 1 月起，社会保险缴费基数上下限调整为……请各参保单位及时申报调整。',
  },
  {
    from_unit: '市税务局',
    title: '关于开展 2026 年度个人所得税汇算清缴的提示',
    secret_level: '内部',
    urgency: '普通',
    status: '待批办',
    handler: '陈思远',
    pages: 2,
    content: '请贵单位组织员工于 2027 年 3 月 1 日至 6 月 30 日期间办理个人所得税综合所得汇算清缴。',
  },
  {
    from_unit: '集团公司',
    title: '关于下达 2027 年度经营预算指标的通知',
    secret_level: '秘密',
    urgency: '特急',
    status: '待拟办',
    handler: '张启明',
    pages: 6,
    content: '现将 2027 年度经营预算指标下达你单位，请据此编制年度经营计划，于 12 月 15 日前上报。',
  },
  {
    from_unit: '市生态环境局',
    title: '关于做好重污染天气应急减排工作的通知',
    secret_level: '内部',
    urgency: '特急',
    status: '承办中',
    handler: '王建国',
    pages: 4,
    content: '根据气象预报，近期将出现重污染天气过程，请相关企业按预案落实减排措施。',
  },
  {
    from_unit: '行业协会',
    title: '关于召开 2026 年度行业年会的通知',
    secret_level: '公开',
    urgency: '普通',
    status: '已归档',
    handler: '李慧敏',
    pages: 2,
    content: '定于 12 月中旬召开行业年会，请各会员单位派员参加，参会回执请于 12 月 5 日前反馈。',
  },
  {
    from_unit: '市应急管理局',
    title: '关于开展安全生产大检查的函',
    secret_level: '内部',
    urgency: '急件',
    status: '待批办',
    handler: '王建国',
    pages: 3,
    content: '为防范岁末年初安全风险，我局将于 12 月组织开展安全生产大检查，请予配合。',
  },
  {
    from_unit: '集团公司财务部',
    title: '关于报送 2026 年度财务决算报表的通知',
    secret_level: '秘密',
    urgency: '急件',
    status: '承办中',
    handler: '陈思远',
    pages: 5,
    content: '请于 2027 年 1 月 20 日前完成年度财务决算编制并上报，报表格式见附件。',
  },
  {
    from_unit: '市总工会',
    title: '关于开展困难职工帮扶摸底的通知',
    secret_level: '内部',
    urgency: '普通',
    status: '待拟办',
    handler: '李慧敏',
    pages: 2,
    content: '请各单位工会于本月底前完成困难职工情况摸底，并将名单报市总工会权益保障部。',
  },
]

export const RECEIVE_DOCS: ReceiveDoc[] = RECEIVE_RAW.map((item, index) => ({
  id: `REC${String(index + 1).padStart(3, '0')}`,
  doc_no: `收〔2026〕${String(64 - index).padStart(3, '0')}号`,
  from_unit: item.from_unit,
  title: item.title,
  receive_date: time(index * 2, 14),
  secret_level: item.secret_level ?? '公开',
  urgency: item.urgency ?? '普通',
  status: item.status ?? '待拟办',
  handler: item.handler ?? '王建国',
  pages: item.pages ?? 2,
  content: item.content ?? '',
  ctime: time(index * 2, 14),
}))

export function resolveReceiveList(params: Recordable) {
  let list = [...RECEIVE_DOCS]

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.title.includes(keyword) || item.from_unit.includes(keyword) || item.doc_no.includes(keyword),
    )
  }

  const status = String(params.status ?? '').trim()
  if (status)
    list = list.filter(item => item.status === status)

  list.sort((a, b) => b.receive_date.localeCompare(a.receive_date))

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

export function resolveReceiveDetail(id: string) {
  return RECEIVE_DOCS.find(item => item.id === id) ?? RECEIVE_DOCS[0]
}

/* ==================== 公告的已读明细 ==================== */

const SURNAMES = ['张', '王', '李', '赵', '刘', '陈', '杨', '黄', '周', '吴', '徐', '孙', '马', '朱', '胡', '郭', '林', '何', '高', '罗']
const GIVEN = ['伟', '芳', '娜', '敏', '静', '强', '磊', '洋', '艳', '勇', '军', '杰', '娟', '涛', '明', '超', '秀英', '霞', '平', '刚']
const DEPTS = ['技术研发中心', '财务管理部', '人力资源部', '采购部', '资产管理部', '市场营销部', '行政管理部', '生产运营部']

/**
 * 公告的阅读情况
 *
 * 按公告的应读人数生成名单：前 read_count 个是已读，其余未读。
 * 姓名和部门由序号派生，同一个公告每次打开看到的是同一批人。
 */
export function resolveAnnouncementReaders(id: string) {
  const target = ANNOUNCEMENTS.find(item => item.id === id) ?? ANNOUNCEMENTS[0]
  const total = target.total_count || 0
  const read = Math.min(target.read_count || 0, total)

  const rows = Array.from({ length: total }, (_, index) => {
    const name = `${SURNAMES[index % SURNAMES.length]}${GIVEN[(index * 7) % GIVEN.length]}`
    const dept = DEPTS[index % DEPTS.length]
    const hasRead = index < read

    // 阅读时间散在发布后的两小时内，按序号错开
    const publishAt = new Date(String(target.publish_time).replace(' ', 'T')).getTime()
    const readAt = hasRead
      ? toDateTimeString(new Date(publishAt + (index % 120) * 60 * 1000 + 60 * 1000))
      : ''

    return {
      id: `${target.id}-R${index + 1}`,
      name,
      dept_name: dept,
      status: hasRead ? '已读' : '未读',
      read_time: readAt,
    }
  })

  const readRows = rows.filter(item => item.status === '已读')
  const unreadRows = rows.filter(item => item.status === '未读')

  return {
    id: target.id,
    title: target.title,
    publish_time: target.publish_time,
    total,
    read: readRows.length,
    unread: unreadRows.length,
    rate: total ? Math.round((readRows.length / total) * 100) : 0,
    readers: readRows,
    unreaders: unreadRows,
  }
}
