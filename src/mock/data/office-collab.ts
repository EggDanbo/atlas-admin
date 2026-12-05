/**
 * 日程与任务数据
 *
 * 日程按「本月内分散排布」造，方便日历上看出有空和有活的区别；
 * 任务按看板的四列造，每列都有几条，拖拽演示才有内容可拖。
 */
import { toDateTimeString } from './random'

function at(dayOffset: number, hour = 9, minute = 0): Date {
  const date = new Date()
  date.setDate(date.getDate() + dayOffset)
  date.setHours(hour, minute, 0, 0)
  return date
}

function fmt(date: Date): string {
  return toDateTimeString(date)
}

/* ==================== 日程 ==================== */

export interface ScheduleItem {
  id: string
  title: string
  type: string
  location: string
  owner: string
  attendees: string
  start_time: string
  end_time: string
  ctime: string
}

interface ScheduleSeed {
  title: string
  type: string
  location: string
  owner: string
  attendees: string
  day: number
  from: [number, number]
  to: [number, number]
}

const SCHEDULE_SEEDS: ScheduleSeed[] = [
  { title: '部门周例会', type: '会议', location: '三号会议室', owner: '王建国', attendees: '研发中心全员', day: 0, from: [9, 30], to: [10, 30] },
  { title: '客户方案评审', type: '会议', location: '一号会议室', owner: '张启明', attendees: '销售部、产品部', day: 0, from: [14, 0], to: [16, 0] },
  { title: '天津分公司出差', type: '出差', location: '天津', owner: '李慧敏', attendees: '李慧敏、陈思远', day: 1, from: [7, 0], to: [19, 0] },
  { title: '供应商年度洽谈', type: '会议', location: '二号会议室', owner: '陈思远', attendees: '采购部、财务部', day: 1, from: [15, 0], to: [17, 0] },
  { title: '新员工入职培训', type: '培训', location: '多功能厅', owner: '李慧敏', attendees: '12 名新员工', day: 3, from: [9, 0], to: [17, 0] },
  { title: '季度经营分析会', type: '会议', location: '一号会议室', owner: '张启明', attendees: '总监及以上', day: 4, from: [14, 0], to: [16, 30] },
  { title: '安全生产专题培训', type: '培训', location: '培训中心', owner: '王建国', attendees: '各生产单位负责人', day: 6, from: [9, 0], to: [12, 0] },
  { title: '集团预算沟通会', type: '会议', location: '线上（腾讯会议）', owner: '陈思远', attendees: '财务部', day: 7, from: [10, 0], to: [11, 30] },
  { title: '仓库盘点', type: '其他', location: '城北物流园', owner: '刘晓东', attendees: '资产管理部', day: 8, from: [8, 30], to: [17, 0] },
  { title: '年度总结材料评审', type: '会议', location: '二号会议室', owner: '张启明', attendees: '各部门负责人', day: 10, from: [14, 0], to: [17, 0] },
  { title: '上海展会出差', type: '出差', location: '上海国家会展中心', owner: '李慧敏', attendees: '市场部 3 人', day: 11, from: [6, 0], to: [20, 0] },
  { title: '信息安全培训', type: '培训', location: '多功能厅', owner: '王建国', attendees: '全体员工', day: 13, from: [15, 0], to: [16, 30] },
  { title: '客户回访', type: '其他', location: '客户现场', owner: '刘晓东', attendees: '销售部', day: 15, from: [10, 0], to: [15, 0] },
  { title: '消防演练', type: '其他', location: '公司园区', owner: '王建国', attendees: '全体员工', day: -2, from: [10, 0], to: [10, 30] },
  { title: '月度述职', type: '会议', location: '一号会议室', owner: '张启明', attendees: '各部门负责人', day: -4, from: [9, 0], to: [12, 0] },
]

export const SCHEDULES: ScheduleItem[] = SCHEDULE_SEEDS.map((seed, index) => ({
  id: `SCH${String(index + 1).padStart(3, '0')}`,
  title: seed.title,
  type: seed.type,
  location: seed.location,
  owner: seed.owner,
  attendees: seed.attendees,
  start_time: fmt(at(seed.day, seed.from[0], seed.from[1])),
  end_time: fmt(at(seed.day, seed.to[0], seed.to[1])),
  ctime: fmt(at(seed.day, seed.from[0], seed.from[1])),
}))

/** 日程列表：按月筛，前端日历要整月数据 */
export function resolveScheduleList(params: Recordable) {
  const month = String(params.month ?? '').trim() // 2026-12
  let list = [...SCHEDULES]

  if (month)
    list = list.filter(item => item.start_time.startsWith(month))

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.title.includes(keyword) || item.location.includes(keyword) || item.owner.includes(keyword),
    )
  }

  list.sort((a, b) => a.start_time.localeCompare(b.start_time))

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

/* ==================== 任务 ==================== */

export interface TaskItem {
  id: string
  title: string
  assignee: string
  creator: string
  due_date: string
  priority: string
  status: string
  progress: number
  ctime: string
}

interface TaskSeed {
  title: string
  assignee: string
  creator: string
  dueOffset: number
  priority: string
  status: string
  progress: number
}

const TASK_SEEDS: TaskSeed[] = [
  { title: '完成 Q4 经营分析报告', assignee: '陈思远', creator: '张启明', dueOffset: 3, priority: '高', status: '进行中', progress: 60 },
  { title: '梳理 2027 年度培训需求', assignee: '李慧敏', creator: '张启明', dueOffset: 6, priority: '中', status: '进行中', progress: 35 },
  { title: '资产台账与实物核对', assignee: '刘晓东', creator: '王建国', dueOffset: 10, priority: '中', status: '待开始', progress: 0 },
  { title: '供应商准入资料归档', assignee: '陈思远', creator: '王建国', dueOffset: 8, priority: '低', status: '待开始', progress: 0 },
  { title: '新版差旅制度宣贯', assignee: '李慧敏', creator: '张启明', dueOffset: -1, priority: '中', status: '待验收', progress: 95 },
  { title: '办公区网络改造验收', assignee: '王建国', creator: '张启明', dueOffset: 2, priority: '高', status: '待验收', progress: 90 },
  { title: '年度合同台账整理', assignee: '陈思远', creator: '张启明', dueOffset: -3, priority: '高', status: '已完成', progress: 100 },
  { title: '员工考勤数据核对', assignee: '李慧敏', creator: '王建国', dueOffset: -6, priority: '低', status: '已完成', progress: 100 },
  { title: '客户满意度回访', assignee: '刘晓东', creator: '张启明', dueOffset: -8, priority: '中', status: '已完成', progress: 100 },
  { title: '安全生产隐患排查', assignee: '王建国', creator: '张启明', dueOffset: 5, priority: '高', status: '进行中', progress: 45 },
  { title: 'IT 资产盘点表更新', assignee: '王建国', creator: '陈思远', dueOffset: 12, priority: '低', status: '待开始', progress: 0 },
  { title: '十周年活动方案初稿', assignee: '李慧敏', creator: '张启明', dueOffset: 15, priority: '中', status: '待开始', progress: 0 },
]

export const TASKS: TaskItem[] = TASK_SEEDS.map((seed, index) => ({
  id: `TASK${String(index + 1).padStart(3, '0')}`,
  title: seed.title,
  assignee: seed.assignee,
  creator: seed.creator,
  due_date: fmt(at(seed.dueOffset, 18)),
  priority: seed.priority,
  status: seed.status,
  progress: seed.progress,
  ctime: fmt(at(-10 + index, 9)),
}))

export const TASK_STATUSES = ['待开始', '进行中', '待验收', '已完成']

export function resolveTaskList(params: Recordable) {
  let list = [...TASKS]

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item => item.title.includes(keyword) || item.assignee.includes(keyword))
  }

  const status = String(params.status ?? '').trim()
  if (status)
    list = list.filter(item => item.status === status)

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
