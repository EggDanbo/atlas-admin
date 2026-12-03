/**
 * 行政事务数据
 *
 * 用车、会议室、办公用品 —— OA 里最日常的三张单子。
 * 数据写成真实语境（真实的目的地、会议室名、办公用品），演示时才有说服力。
 */
import { toDateTimeString } from './random'

const DAY = 24 * 3600 * 1000

function time(daysAgo: number, hour = 9, minute = 0): string {
  const date = new Date(Date.now() - daysAgo * DAY)
  date.setHours(hour, minute, 0, 0)
  return toDateTimeString(date)
}

function futureTime(daysAhead: number, hour = 9, minute = 0): string {
  const date = new Date(Date.now() + daysAhead * DAY)
  date.setHours(hour, minute, 0, 0)
  return toDateTimeString(date)
}

/** 把起止时间合成一列：同一天只写一次日期，如「12-04 10:00 ~ 11:30」 */
function periodOf(start: string, end: string): string {
  const s = String(start ?? '').slice(5, 16)
  const e = String(end ?? '').slice(5, 16)
  if (!s && !e)
    return '—'
  if (!s)
    return e
  if (!e)
    return s
  return s.slice(0, 5) === e.slice(0, 5) ? `${s} ~ ${e.slice(6)}` : `${s} ~ ${e}`
}

/* ==================== 用车申请 ==================== */

export interface VehicleApply {
  id: string
  apply_no: string
  applicant: string
  reason: string
  destination: string
  start_time: string
  end_time: string
  passengers: number
  vehicle: string
  driver: string
  status: string
  ctime: string
}

const VEHICLE_RAW: Array<Partial<VehicleApply> & { reason: string, destination: string }> = [
  {
    reason: '客户现场技术支援',
    destination: '市高新区科技园 B 座',
    applicant: '王建国',
    passengers: 3,
    vehicle: '京 A·8F236',
    driver: '赵师傅',
    status: '已派车',
    start_time: futureTime(0, 14),
    end_time: futureTime(0, 18),
  },
  {
    reason: '参加行业展会布展',
    destination: '国际会展中心 3 号馆',
    applicant: '李慧敏',
    passengers: 5,
    vehicle: '京 A·6K118',
    driver: '孙师傅',
    status: '待审批',
    start_time: futureTime(2, 8),
    end_time: futureTime(2, 20),
  },
  {
    reason: '银行办理开户资料递交',
    destination: '建设银行城东支行',
    applicant: '陈思远',
    passengers: 1,
    vehicle: '京 A·2D903',
    driver: '自行前往',
    status: '已完成',
    start_time: time(1, 10),
    end_time: time(1, 12),
  },
  {
    reason: '仓库季度盘点',
    destination: '城北物流园 5 号库',
    applicant: '刘晓东',
    passengers: 4,
    vehicle: '京 A·8F236',
    driver: '赵师傅',
    status: '已完成',
    start_time: time(3, 8, 30),
    end_time: time(3, 17),
  },
  {
    reason: '接送外宾考察团',
    destination: '首都机场 T3 航站楼',
    applicant: '张启明',
    passengers: 2,
    vehicle: '京 A·9G552',
    driver: '周师傅',
    status: '已派车',
    start_time: futureTime(1, 6),
    end_time: futureTime(1, 11),
  },
  {
    reason: '分公司季度经营分析会',
    destination: '天津分公司',
    applicant: '李慧敏',
    passengers: 3,
    vehicle: '京 A·6K118',
    driver: '孙师傅',
    status: '待审批',
    start_time: futureTime(4, 7),
    end_time: futureTime(5, 19),
  },
  {
    reason: '设备送检',
    destination: '市计量检测研究院',
    applicant: '王建国',
    passengers: 2,
    vehicle: '京 A·2D903',
    driver: '赵师傅',
    status: '已驳回',
    start_time: time(2, 9),
    end_time: time(2, 16),
  },
  {
    reason: '参加安全生产培训',
    destination: '市应急管理局培训中心',
    applicant: '陈思远',
    passengers: 6,
    vehicle: '京 A·9G552',
    driver: '周师傅',
    status: '已完成',
    start_time: time(5, 8),
    end_time: time(5, 17, 30),
  },
]

export const VEHICLE_APPLIES: VehicleApply[] = VEHICLE_RAW.map((item, index) => ({
  id: `CAR${String(index + 1).padStart(3, '0')}`,
  apply_no: `用车〔2026〕${String(42 - index).padStart(3, '0')}号`,
  applicant: item.applicant ?? '王建国',
  reason: item.reason,
  destination: item.destination,
  start_time: item.start_time ?? futureTime(1),
  end_time: item.end_time ?? futureTime(1, 18),
  passengers: item.passengers ?? 2,
  vehicle: item.vehicle ?? '京 A·8F236',
  driver: item.driver ?? '赵师傅',
  status: item.status ?? '待审批',
  ctime: item.start_time ?? time(index + 1),
}))

export function resolveVehicleList(params: Recordable) {
  // period 是给列表用的合成列（起止时间合成一格），列表页只显示这一列
  let list = VEHICLE_APPLIES.map(item => ({ ...item, period: periodOf(item.start_time, item.end_time) }))

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.reason.includes(keyword) || item.destination.includes(keyword) || item.applicant.includes(keyword),
    )
  }

  const status = String(params.status ?? '').trim()
  if (status)
    list = list.filter(item => item.status === status)

  list.sort((a, b) => b.start_time.localeCompare(a.start_time))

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

/* ==================== 会议室预定 ==================== */

export interface MeetingBooking {
  id: string
  booking_no: string
  room: string
  subject: string
  booker: string
  start_time: string
  end_time: string
  attendees: number
  status: string
  ctime: string
}

const MEETING_RAW: Array<Partial<MeetingBooking> & { subject: string, room: string }> = [
  {
    subject: '第四季度经营分析会',
    room: '一号会议室（20 人）',
    booker: '张启明',
    attendees: 16,
    status: '已预定',
    start_time: futureTime(0, 14),
    end_time: futureTime(0, 16, 30),
  },
  {
    subject: '产品迭代评审',
    room: '三号会议室（10 人）',
    booker: '王建国',
    attendees: 8,
    status: '已预定',
    start_time: futureTime(1, 10),
    end_time: futureTime(1, 11, 30),
  },
  {
    subject: '新员工入职培训',
    room: '多功能厅（50 人）',
    booker: '李慧敏',
    attendees: 12,
    status: '已预定',
    start_time: futureTime(3, 9),
    end_time: futureTime(3, 17),
  },
  {
    subject: '供应商年度洽谈',
    room: '二号会议室（12 人）',
    booker: '陈思远',
    attendees: 9,
    status: '待审核',
    start_time: futureTime(2, 15),
    end_time: futureTime(2, 17),
  },
  {
    subject: '安全生产专题会',
    room: '二号会议室（12 人）',
    booker: '王建国',
    attendees: 11,
    status: '已结束',
    start_time: time(2, 14),
    end_time: time(2, 16),
  },
  {
    subject: '年度预算编制讨论',
    room: '三号会议室（10 人）',
    booker: '陈思远',
    attendees: 7,
    status: '已结束',
    start_time: time(4, 9, 30),
    end_time: time(4, 12),
  },
  {
    subject: '客户方案汇报',
    room: '一号会议室（20 人）',
    booker: '刘晓东',
    attendees: 14,
    status: '已取消',
    start_time: futureTime(5, 10),
    end_time: futureTime(5, 11, 30),
  },
  {
    subject: '技术分享：前端性能优化',
    room: '多功能厅（50 人）',
    booker: '王建国',
    attendees: 22,
    status: '已结束',
    start_time: time(6, 16),
    end_time: time(6, 17, 30),
  },
]

export const MEETING_BOOKINGS: MeetingBooking[] = MEETING_RAW.map((item, index) => ({
  id: `MEET${String(index + 1).padStart(3, '0')}`,
  booking_no: `会议〔2026〕${String(88 - index).padStart(3, '0')}号`,
  room: item.room,
  subject: item.subject,
  booker: item.booker ?? '王建国',
  start_time: item.start_time ?? futureTime(1),
  end_time: item.end_time ?? futureTime(1, 18),
  attendees: item.attendees ?? 8,
  status: item.status ?? '待审核',
  ctime: item.start_time ?? time(index + 1),
}))

export function resolveMeetingList(params: Recordable) {
  let list = MEETING_BOOKINGS.map(item => ({ ...item, period: periodOf(item.start_time, item.end_time) }))

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.subject.includes(keyword) || item.room.includes(keyword) || item.booker.includes(keyword),
    )
  }

  const status = String(params.status ?? '').trim()
  if (status)
    list = list.filter(item => item.status === status)

  list.sort((a, b) => b.start_time.localeCompare(a.start_time))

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

/* ==================== 办公用品领用 ==================== */

export interface SuppliesApply {
  id: string
  apply_no: string
  applicant: string
  dept_name: string
  item_name: string
  quantity: number
  unit: string
  purpose: string
  status: string
  apply_date: string
  ctime: string
}

const SUPPLIES_RAW: Array<Partial<SuppliesApply> & { item_name: string }> = [
  { item_name: 'A4 复印纸（70g）', quantity: 10, unit: '包', applicant: '李慧敏', dept_name: '人力资源部', purpose: '员工档案打印', status: '已发放' },
  { item_name: '中性笔（黑色 0.5mm）', quantity: 30, unit: '支', applicant: '王建国', dept_name: '技术研发中心', purpose: '部门日常办公', status: '已发放' },
  { item_name: '文件夹（A4 蓝色）', quantity: 20, unit: '个', applicant: '陈思远', dept_name: '财务管理部', purpose: '凭证归档', status: '待审批' },
  { item_name: '订书机（大号）', quantity: 3, unit: '个', applicant: '刘晓东', dept_name: '行政管理部', purpose: '日常办公', status: '已发放' },
  { item_name: 'U 盘（64G）', quantity: 5, unit: '个', applicant: '王建国', dept_name: '技术研发中心', purpose: '项目资料交付', status: '待审批' },
  { item_name: '白板笔（可擦）', quantity: 12, unit: '支', applicant: '李慧敏', dept_name: '人力资源部', purpose: '培训使用', status: '已发放' },
  { item_name: '打印墨盒（HP 88A）', quantity: 2, unit: '个', applicant: '陈思远', dept_name: '财务管理部', purpose: '发票打印', status: '已驳回' },
  { item_name: '档案盒（5cm）', quantity: 40, unit: '个', applicant: '刘晓东', dept_name: '行政管理部', purpose: '年度档案整理', status: '已发放' },
  { item_name: '计算器（12 位）', quantity: 4, unit: '个', applicant: '陈思远', dept_name: '财务管理部', purpose: '日常核算', status: '待审批' },
]

export const SUPPLIES_APPLIES: SuppliesApply[] = SUPPLIES_RAW.map((item, index) => ({
  id: `SUP${String(index + 1).padStart(3, '0')}`,
  apply_no: `领用〔2026〕${String(56 - index).padStart(3, '0')}号`,
  applicant: item.applicant ?? '王建国',
  dept_name: item.dept_name ?? '行政管理部',
  item_name: item.item_name,
  quantity: item.quantity ?? 1,
  unit: item.unit ?? '个',
  purpose: item.purpose ?? '日常办公',
  status: item.status ?? '待审批',
  apply_date: time(index, 10),
  ctime: time(index, 10),
}))

export function resolveSuppliesList(params: Recordable) {
  let list = [...SUPPLIES_APPLIES]

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.item_name.includes(keyword) || item.applicant.includes(keyword) || item.purpose.includes(keyword),
    )
  }

  const status = String(params.status ?? '').trim()
  if (status)
    list = list.filter(item => item.status === status)

  list.sort((a, b) => b.apply_date.localeCompare(a.apply_date))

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
