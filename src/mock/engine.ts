import type { RowContext } from './data/fieldValue'
import type { Rng } from './data/random'
/**
 * 本地 mock 引擎
 *
 * 接收被拦截的请求（url / method / 参数），返回与后端一致的响应结构：
 *   { code: 0, message: 'success', data: ... }
 *
 * 不发起任何网络请求，全部数据由本地确定性算法生成。
 */
import type { DataFormatColumn } from '@/components/SpTable'
import { DICTS, getDict } from '../dicts'
import { resolveFieldEnum } from '../dicts/field-enums'
import { resolveAssetMock } from './data/asset'
import { resolveCrmMock } from './data/crm'
import { ASSET_BRANDS, ASSET_MODELS, ASSET_NAMES, BRANCHES, CITIES, CURRENCIES, DEPARTMENTS, DIGESTS, MEASURE_UNITS, PAY_TYPES, POSITIONS, STATE_LABELS } from './data/dict'
import { SYSTEM_ENUMS } from './data/enums'
import { resolveExpenseMock } from './data/expense'
import {
  createRowContext,
  generateValue,
  inferColumnType,
  isSummable,
  resolveTitle,
} from './data/fieldValue'
import { resolveFinanceMock } from './data/finance'
import { resolveHrMock } from './data/hr'
import { applyMutation, withMutation } from './data/mutation'
import { resolveAnnouncementDetail, resolveAnnouncementList, resolveAnnouncementReaders, resolveDispatchDetail, resolveDispatchList, resolveReceiveDetail, resolveReceiveList } from './data/office'
import { resolveMeetingList, resolveSuppliesList, resolveVehicleList } from './data/office-admin'
import { resolveScheduleList, resolveTaskList } from './data/office-collab'
import { resolveFlowTemplateList, updateFlowTemplate } from './data/office-flow'
import { buildPermissionTree, MOCK_PERMISSION_CODES } from './data/permissions'
import { resolvePurchaseMock } from './data/purchase'
import { createRng, dateOffset, floatBetween, intBetween, pick, toDateString, toDateTimeString } from './data/random'
import { filterDeleted, markDeleted, unmarkDeleted } from './deleted-store'
import { emptyLike, getDemoMode } from './demo-mode'
import { buildColumns, resolveAllFields, resolveModuleDir } from './schema/columns'
import { FIELD_TITLE_DICT } from './schema/schema.generated'

export interface MockRequestInput {
  url: string
  type: string
  data: Record<string, any>
  params: Record<string, any>
}

export interface MockPayload {
  code: number
  message: string
  data: any
}

/** 列表类动作 */
const LIST_ACTIONS = new Set([
  'search',
  'list',
  'getlist',
  'page',
  'query',
  'grid',
  'find',
  'select',
  'options',
  'getoptions',
  'loadlist',
  'report',
  'valid',
  'alert',
  'log',
  'logs',
  'record',
  'records',
  'detail',
  'getdetail',
  'items',
  'rows',
])

/** 详情类动作 */
const DETAIL_ACTIONS = new Set(['get', 'info', 'view', 'load', 'read', 'detail', 'getbyid'])

/** 无返回体的写操作 */
const MUTATION_ACTIONS = new Set([
  'create',
  'update',
  'delete',
  'save',
  'remove',
  'cancel',
  'confirm',
  'submit',
  'audit',
  'accept',
  'refuse',
  'back',
  'copy',
  'import',
  'export',
  'print',
  'batch',
  'createbatchimport',
  'uploadbatchpdf',
  'allotbatchimport',
  'imagebatchimport',
  'rebuild',
  'reset',
  'resetcache',
  'savesettings',
  'savesetting',
  'updatestatus',
  'updatesort',
  'updatestoped',
  'updatescale',
  'updatereason',
  'updateno',
  'updateexpire',
  'updaterenew',
  'updateabbr',
  'changepassword',
  'changepasswordsafety',
  'verify',
  'verifyuser',
])

/** 是否为写操作：模块级 mock 只负责读，写要交给覆盖层 */
function isMutationAction(action: string) {
  return MUTATION_ACTIONS.has(action) || action.startsWith('update') || action.startsWith('create')
}

// ==================== URL 解析 ====================

function normalizeUrl(url: string): { path: string, query: Record<string, string> } {
  const [rawPath, rawQuery = ''] = String(url || '').split('?')
  const query: Record<string, string> = {}
  for (const pair of rawQuery.split('&')) {
    if (!pair)
      continue
    const [key, value = ''] = pair.split('=')
    if (key)
      query[decodeURIComponent(key)] = decodeURIComponent(value)
  }

  const segments = rawPath.split('/').filter(Boolean)
  // 去掉统一前缀
  while (segments.length && ['mock-api', 'api', 'atlas', 'demo'].includes(segments[0]!))
    segments.shift()

  return { path: segments.join('/'), query }
}

function splitPath(path: string): { action: string, module: string } {
  const segments = path.split('/').filter(Boolean)
  const action = (segments.pop() || '').toLowerCase()
  return { action, module: segments.join('/') }
}

/** 合并 GET 参数与请求体 */
function collectParams(input: MockRequestInput, query: Record<string, string>): Record<string, any> {
  return {
    ...query,
    ...(input.params || {}),
    ...(input.data && typeof input.data === 'object' ? input.data : {}),
  }
}

// ==================== 数据生成 ====================

/** 已生成的行缓存，保证列表与详情数据一致 */
const rowCache = new Map<string, Record<string, any>>()

/** 每个模块的数据总量 */
function totalOf(module: string): number {
  const rng = createRng(`total#${module}`)
  return intBetween(rng, 86, 460)
}

/** 生成一行完整数据（基于模块全部业务字段，保证详情表单也能回填） */
function buildRow(module: string, index: number): Record<string, any> {
  const ctx: RowContext = createRowContext(module, index)
  const fields = resolveAllFields(module)
  const row: Record<string, any> = {}
  const id = `${Math.abs(hash(module)) % 100000}${String(index + 1).padStart(4, '0')}`

  const columns = buildColumns(module)

  for (const item of fields) {
    if (item.field === 'id')
      continue
    // 登记了枚举的字段按枚举取值，这样状态列、详情页才能翻译成中文
    const enumItems = getDict(resolveFieldEnum(module, item.field))?.items
    if (enumItems?.length) {
      row[item.field] = enumItems[intBetween(ctx.rng, 0, enumItems.length - 1)]!.value
      continue
    }
    const type = inferColumnType(item.field)
    const title = resolveTitle(item.field, item.title, FIELD_TITLE_DICT)
    row[item.field] = generateValue(item.field, ctx, type, title)
  }

  // 保证表格列都有值
  for (const column of columns) {
    if (row[column.column] === undefined)
      row[column.column] = generateValue(column.column, ctx, undefined, column.title)
  }

  // 统一状态字段为枚举值，便于展示中文状态（模块登记了枚举的已在上面处理）
  for (const key of ['status', 'states', 'state']) {
    if (key in row && !resolveFieldEnum(module, key))
      row[key] = String(intBetween(ctx.rng, 1, STATE_LABELS.length))
  }

  // 价税合计与税额保持勾稽关系（税额 = 价税合计 ÷ 1.13 × 13%）
  if ('totals' in row && 'taxes' in row && Number(row.totals) > 0)
    row.taxes = Number((Number(row.totals) / 1.13 * 0.13).toFixed(2))

  // 停用标记只落到极少数行：列表面板会把停用行整行高亮，
  // 按 25% 概率生成会让整张表泛黄，失去「异常标记」的意义
  if ('stoped' in row)
    row.stoped = index % 13 === 7

  // id 最后赋值，避免被同名业务字段覆盖
  row.id = id
  // 部分列表以 bill_id 作为详情主键（hr 系列），与 id 保持一致，否则「查看」取不到主键会退化成新增
  if (!row.bill_id)
    row.bill_id = id

  rowCache.set(`${module}:${id}`, row)
  return row
}

function hash(text: string): number {
  let value = 0
  for (let i = 0; i < text.length; i++)
    value = (value * 31 + text.charCodeAt(i)) % 1000000
  return value
}

/** 生成列表数据 */
function buildRows(module: string, count: number, offset = 0): Record<string, any>[] {
  const rows: Record<string, any>[] = []
  for (let i = 0; i < count; i++)
    rows.push(buildRow(module, offset + i))
  return rows
}

/** 合计行 */
function buildSum(module: string, rows: Record<string, any>[]): Record<string, number> {
  const sum: Record<string, number> = {}
  for (const column of buildColumns(module)) {
    if (!isSummable(column.column, column.type as any))
      continue
    sum[column.column] = Number(
      rows.reduce((acc, row) => acc + (Number(row[column.column]) || 0), 0).toFixed(2),
    )
  }
  return sum
}

/** 构建分页响应 */
function buildPage(module: string, params: Record<string, any>) {
  const page = Math.max(1, Number(params.page) || 1)
  const pagesize = Math.max(1, Number(params.pagesize) || 30)
  const totalcount = totalOf(module)
  const totalpages = Math.max(1, Math.ceil(totalcount / pagesize))
  const current = Math.min(page, totalpages)
  const offset = (current - 1) * pagesize
  const size = Math.min(pagesize, Math.max(0, totalcount - offset))
  const rows = buildRows(module, size, offset)

  return {
    list: rows,
    totalcount,
    page: current,
    pageindex: current - 1,
    pagesize,
    totalpages,
    isempty: totalcount === 0,
    haspreviouspage: current > 1,
    hasnextpage: current < totalpages,
    sum: buildSum(module, rows),
  }
}

// ==================== 各类响应 ====================

/** 当前登录用户（演示身份，拥有全部菜单与操作权限的普通用户） */
const MOCK_USER = {
  userid: '10001',
  code: 'demo',
  name: '演示用户',
  nickname: '演示用户',
  authrole: ['admin'],
  avatarurl: '',
  mobile_number: '138****0000',
  wkno: 'D0001',
  watermark: false,
  types: 0,
}

function buildAppInfo() {
  return {
    appname: '一体化管理系统',
    companyname: '示例企业',
    longitude: 120.1551,
    latitude: 30.2741,
    pagelimit: 500,
    logincaptcha: false,
    version: '4.4.1-demo',
  }
}

function buildToken() {
  return {
    access_token: `demo-access-token-${Date.now()}`,
    token_type: 'Bearer',
    expires_in: 7200,
    refresh_token: `demo-refresh-token-${Date.now()}`,
  }
}

function buildTeamTree() {
  const rng = createRng('team-tree')
  return [
    {
      id: 'root',
      pid: null,
      key: 'root',
      name: '示例企业',
      title: '示例企业',
      label: '示例企业',
      value: 'root',
      children: DEPARTMENTS.slice(0, 8).map((name, index) => ({
        id: `T${201 + index}`,
        pid: 'root',
        key: `T${201 + index}`,
        name,
        title: name,
        label: name,
        value: `T${201 + index}`,
        children: [
          {
            id: `T${201 + index}01`,
            pid: `T${201 + index}`,
            key: `T${201 + index}01`,
            name: `${name}-${pick(rng, POSITIONS)}组`,
            title: `${name}-${pick(rng, POSITIONS)}组`,
            label: `${name}-${pick(rng, POSITIONS)}组`,
            value: `T${201 + index}01`,
            children: [],
          },
        ],
      })),
    },
  ]
}

function buildBranchTree() {
  const rng = createRng('branch-tree')
  return BRANCHES.map((name, index) => ({
    id: `B${101 + index}`,
    pid: null,
    key: `B${101 + index}`,
    name,
    title: name,
    label: name,
    value: `B${101 + index}`,
    children: [],
    remark: pick(rng, ['正常', '筹备中']),
  }))
}

/** 各类树节点的示例名称 */
const TREE_NODE_NAMES: Record<string, string[]> = {
  article: ['办公设备', '电子设备', '运输工具', '房屋建筑', '其他资产'],
  asset: ['固定资产', '低值易耗品', '无形资产', '在建工程'],
  store: ['一号仓库', '二号仓库', '备件库', '成品库'],
  room: ['第一会议室', '第二会议室', '多功能厅', '洽谈室'],
  product: ['软件产品', '硬件产品', '咨询服务', '运维服务'],
  expense: ['差旅费', '办公费', '业务招待费', '运输费'],
  salary: ['基本工资', '绩效奖金', '津贴补贴', '社保公积金'],
  team: ['综合管理部', '财务部', '人力资源部', '市场部', '技术部'],
  default: ['日常办公', '项目支出', '专项费用', '其他事项'],
}

/** 通用树：按接口路径推断节点语义，输出 alova/naive-ui 均可识别的节点结构 */
function buildModuleTree(path: string) {
  const key = Object.keys(TREE_NODE_NAMES).find(item => path.includes(item)) || 'default'
  const names = TREE_NODE_NAMES[key]
  return names.map((name, index) => ({
    id: `${key}-${index + 1}`,
    pid: null,
    key: `${key}-${index + 1}`,
    name,
    title: name,
    label: name,
    value: `${key}-${index + 1}`,
    children: [
      {
        id: `${key}-${index + 1}-1`,
        pid: `${key}-${index + 1}`,
        key: `${key}-${index + 1}-1`,
        name: `${name}-A`,
        title: `${name}-A`,
        label: `${name}-A`,
        value: `${key}-${index + 1}-1`,
        children: [],
      },
    ],
  }))
}

/** 字典下拉的候选值：按字典名关键字挑选语义相近的中文选项 */
const DICT_OPTIONS: Array<{ test: RegExp, options: readonly string[] }> = [
  { test: /status|state|状态/i, options: ['草稿', '已提交', '已审核', '已完成', '已作废'] },
  { test: /type|kind|category|分类|类型/i, options: ['办公用品', '电子设备', '低值易耗品', '运输工具', '其他'] },
  { test: /level|grade|rank|等级|级别/i, options: ['一级', '二级', '三级', '四级'] },
  { test: /city|area|region|地区|城市/i, options: CITIES },
  { test: /dept|team|部门|组织/i, options: DEPARTMENTS },
  { test: /pay|支付|结算/i, options: PAY_TYPES },
  { test: /currency|币种/i, options: CURRENCIES },
  { test: /digest|摘要|用途/i, options: DIGESTS },
  { test: /store|warehouse|仓库/i, options: ['一号仓库', '二号仓库', '备件库', '成品库'] },
  { test: /room|会议室/i, options: ['第一会议室', '第二会议室', '多功能厅', '洽谈室'] },
]

/** 生成字典下拉选项 */
function buildDictionaryOptions(name: string) {
  const matched = DICT_OPTIONS.find(item => item.test.test(name))
  const labels = matched ? matched.options : ['示例选项一', '示例选项二', '示例选项三', '示例选项四']
  return labels.map((label, index) => ({
    id: index + 1,
    label,
    value: label,
    sort: index + 1,
  }))
}

/** 选项分类树：一级为分类，二级为具体选项类别 */
const DICT_GROUPS: Array<{ group: string, items: string[] }> = [
  { group: '基础选项', items: ['性别', '学历', '民族', '婚姻状况', '政治面貌'] },
  { group: '人事选项', items: ['假期类型', '职务级别', '用工性质', '考勤状态'] },
  { group: '业务选项', items: ['费用类别', '资产分类', '结算方式', '业务类型'] },
  { group: '财务选项', items: ['币种', '科目类别', '凭证字'] },
]

/** 各选项类别下的具体条目 */
const DICT_ITEMS: Record<string, string[]> = {
  性别: ['男', '女'],
  学历: ['专科', '本科', '硕士', '博士'],
  民族: ['汉族', '回族', '满族', '壮族'],
  婚姻状况: ['未婚', '已婚', '离异'],
  政治面貌: ['群众', '共青团员', '中共党员'],
  假期类型: ['年假', '事假', '病假', '婚假', '产假'],
  职务级别: ['初级', '中级', '高级', '资深'],
  用工性质: ['正式', '试用', '实习', '外包'],
  考勤状态: ['正常', '迟到', '早退', '缺卡', '外勤'],
  费用类别: ['差旅费', '办公费', '业务招待费', '运输费'],
  资产分类: ['电子设备', '办公家具', '运输工具', '房屋建筑'],
  结算方式: ['银行转账', '现金', '票据'],
  业务类型: ['销售', '采购', '租赁', '服务'],
  币种: ['人民币', '美元', '港币'],
  科目类别: ['资产类', '负债类', '损益类'],
  凭证字: ['记', '收', '付', '转'],
}

/** 完整选项树（左侧分类树） */
function buildDictionaryTree() {
  return DICT_GROUPS.map((entry, gi) => ({
    id: entry.group,
    pid: '0',
    key: entry.group,
    name: entry.group,
    label: entry.group,
    title: entry.group,
    kind: 1,
    sort: (gi + 1) * 10,
    depth: 1,
    max_depth: 3,
    child: true,
    children: entry.items.map((item, ii) => ({
      id: item,
      pid: entry.group,
      key: item,
      name: item,
      label: item,
      title: item,
      kind: 0,
      sort: (ii + 1) * 10,
      depth: 2,
      max_depth: 3,
      child: false,
      children: [],
    })),
  }))
}

/** 某个选项类别下的条目列表（右侧表格） */
function buildDictionaryNodes(parentId: string) {
  const items = DICT_ITEMS[parentId] ?? Object.values(DICT_ITEMS).flat().slice(0, 4)
  const rng = createRng(`dict:${parentId}`)
  return items.map((name, index) => ({
    id: `${parentId}-${index + 1}`,
    pid: parentId || '0',
    name,
    kind: 0,
    sort: (index + 1) * 10,
    ctime: toDateTimeString(new Date(Date.now() - intBetween(rng, 30, 400) * 86400000)),
    utime: toDateTimeString(new Date(Date.now() - intBetween(rng, 0, 29) * 86400000)),
  }))
}

/**
 * 单据明细行
 *
 * 详情页的明细表格从详情接口的 list 字段取数。按明细的形态分三类生成：
 * 资产条目、费用条目；其余模块不生成，避免给纯配置页塞入无意义的行。
 */
const LINE_ITEM_NAMES = ['办公用品', '设备配件', '技术服务费', '运输费', '咨询服务费', '材料费']

/** 资产类单据明细：资产编码 / 名称 / 品牌 / 型号 */
function buildAssetDetailLines(module: string, id: string): Record<string, any>[] {
  return [0, 1, 2].map((index) => {
    const rng = createRng(`${module}#${id}#asset#line#${index}`)
    const pcs = intBetween(rng, 1, 6)
    const price = floatBetween(rng, 600, 12000, 2)
    return {
      id: `${id || 'A'}-${index + 1}`,
      no: index + 1,
      code: `ZC${intBetween(createRng(`asset#code#${id}#${index}`), 10000, 99999)}`,
      name: pick(rng, ASSET_NAMES),
      brand: pick(rng, ASSET_BRANDS),
      model: pick(rng, ASSET_MODELS),
      unit: pick(rng, MEASURE_UNITS),
      pcs,
      price,
      amount: Number((pcs * price).toFixed(2)),
      remark: '正常在用',
    }
  })
}

/**
 * 审批单据：模块 → 业务分类
 *
 * 只给真正走审批流的单据补流程数据；主数据、台账等没有审批，
 * 补了反而会让页面上出现不该有的审批区。
 */
const BILL_BIZ_CLASS: Array<[RegExp, string]> = [
  [/^asset\//, 'Asset'],
  [/^expense\//, 'Pense'],
  [/^hr\/(movement|exit|relation)\//, 'Staff'],
  [/^hr\/attendance-apply\//, 'Checkin'],
  [/^crm\/project$/, 'Trade'],
  [/^archive\/borrow$/, 'Paper'],
]

function resolveBizClass(module: string): string | undefined {
  return BILL_BIZ_CLASS.find(([pattern]) => pattern.test(module))?.[1]
}

/** 单据编号前缀，按业务域区分，便于一眼认出单据类型 */
const BILL_NO_PREFIX: Array<[RegExp, string]> = [
  [/^asset\//, 'ZC'],
  [/^expense\//, 'FY'],
  [/^hr\//, 'RS'],
  [/^crm\//, 'KH'],
  [/^archive\//, 'DA'],
]

/** 审批流程节点名称 */
const PROCESS_STEPS = ['部门主管审批', '财务复核', '分管领导审批', '归档'] as const

/** 审批人 */
const PROCESS_AUDITORS = ['王建国', '李慧敏', '张启明', '陈思远', '刘晓东', '赵文博'] as const

/** 单据附件样例：名称 + MIME */
const BILL_FILES: Array<[string, string]> = [
  ['设备采购合同.pdf', 'application/pdf'],
  ['供应商报价单.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  ['验收单.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  ['现场照片.jpg', 'image/jpeg'],
  ['发票扫描件.pdf', 'application/pdf'],
  ['项目需求说明.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
]

/** 单据附件 */
function buildBillFiles(rng: Rng): Record<string, any>[] {
  const count = intBetween(rng, 1, 3)
  return Array.from({ length: count }, (_, index) => {
    const [name, mime] = pick(rng, BILL_FILES)
    return {
      id: `F${index + 1}`,
      name,
      url: '#',
      size: `${intBetween(rng, 46, 3860)}KB`,
      image: mime.startsWith('image/'),
      content_type: mime,
    }
  })
}

/**
 * 审批流程节点
 *
 * 草稿未提交时全部待处理；审批中推进到最后一步之前；已审批/已完成全部通过。
 */
function buildBillProcesses(rng: Rng, status: string): Record<string, any>[] {
  const total = intBetween(rng, 2, PROCESS_STEPS.length)
  const statusValue = Number(status)

  let passed = 0
  if (statusValue === 3)
    passed = Math.max(1, total - 1)
  else if (statusValue === 4 || statusValue === 5)
    passed = total

  return PROCESS_STEPS.slice(0, total).map((stepName, index) => {
    const approved = index < passed
    return {
      step_name: stepName,
      audit_name: approved ? pick(rng, PROCESS_AUDITORS) : null,
      status: approved ? '同意' : null,
      remark: approved && rng() > 0.6 ? '情况属实，同意办理' : null,
      audit_time: approved
        ? toDateTimeString(new Date(Date.now() - (passed - index) * 6 * 3600 * 1000))
        : null,
    }
  })
}

/**
 * 单据类详情补充审批元数据
 *
 * 详情页的印章、审批按钮、流程侧栏、附件区都依赖这些字段，
 * 缺省时页面上这些区域整块不可见，演示时看不出完整形态。
 * 操作权限位按单据状态给出，与后端的 opt_confirm / opt_cancel / opt_revoke 语义一致。
 */
function buildBillMeta(module: string, row: Record<string, any>, id: string): Record<string, any> {
  const rng = createRng(`bill#${module}#${id}`)
  const prefix = BILL_NO_PREFIX.find(([pattern]) => pattern.test(module))?.[1] ?? 'DJ'
  const created = new Date(Date.now() - intBetween(rng, 0, 20) * 86400000)
  const yearMonth = `${created.getFullYear()}${String(created.getMonth() + 1).padStart(2, '0')}`
  const status = String(row.status ?? '2')

  const meta: Record<string, any> = {
    no: `${prefix}${yearMonth}${String(intBetween(rng, 1, 9999)).padStart(4, '0')}`,
    opt_submit: false,
    opt_confirm: false,
    opt_cancel: false,
    opt_revoke: false,
    opt_return: false,
    files: buildBillFiles(rng),
    processes: buildBillProcesses(rng, status),
  }

  // 1 草稿 / 2 待审核 / 3 审批中 / 4 已审批 / 5 已完成 / 6 已作废
  if (status === '1') {
    meta.opt_submit = true
  }
  else if (status === '2' || status === '3') {
    meta.opt_confirm = true
    meta.opt_cancel = true
  }
  else if (status === '4' || status === '5') {
    meta.opt_revoke = true
  }

  return meta
}

function buildDetailLines(module: string, id: string): Record<string, any>[] | undefined {
  const fields = resolveAllFields(module)
  const hasModel = fields.some(item => item.field === 'model')
  if (!hasModel)
    return undefined

  if (/^asset\//.test(module))
    return buildAssetDetailLines(module, id)

  // 费用类单据：需要规格 + 数量/单价才生成
  const hasPrice = fields.some(item => ['price', 'unit_price', 'qty', 'nums'].includes(item.field))
  if (!hasPrice)
    return undefined

  return [0, 1, 2].map((index) => {
    const rng = createRng(`${module}#${id}#line#${index}`)
    const qty = intBetween(rng, 1, 20)
    const price = floatBetween(rng, 12, 2600, 2)
    const amount = Number((qty * price).toFixed(2))
    const rate = pick(rng, [0.06, 0.09, 0.13])
    // 字段名与视图里的明细列保持一致（unit / pcs / rates / taxes）
    return {
      id: `${id || 'L'}-${index + 1}`,
      no: index + 1,
      name: pick(rng, LINE_ITEM_NAMES),
      model: pick(rng, ASSET_MODELS),
      unit: pick(rng, MEASURE_UNITS),
      pcs: qty,
      price,
      amount,
      rates: rate,
      taxes: Number((amount * rate).toFixed(2)),
    }
  })
}

/**
 * 详情行的取值归一化（只作用于详情接口，列表返回保持原样）
 *
 * 1. 日期转时间戳：详情表单用 n-date-picker，页面的转换器写作 `format(Number(val))`，
 *    收到 `yyyy-MM-dd` 字符串会算出 NaN 而显示为空。
 * 2. 补齐单据状态：详情页右上角有一枚「印章」，取 workflow_status 的标签，
 *    没有状态时会渲染出一个空的红色印章框。
 */
function normalizeDetailRow(row: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = { ...row }

  for (const [key, value] of Object.entries(result)) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(value))
      continue
    const type = inferColumnType(key)
    if (type !== 'date' && type !== 'datetime')
      continue
    const timestamp = Date.parse(value.replace(' ', 'T'))
    if (!Number.isNaN(timestamp))
      result[key] = timestamp
  }

  if (!result.status) {
    const rng = createRng(`status#${String(row.id ?? '')}`)
    // 只取草稿 / 待审核 / 审批中 / 已审批，作废与完成由业务动作产生
    result.status = String(intBetween(rng, 1, 4))
  }

  // 部分模块的详情表单有「标题」，但字段结构里没有这一项，用名称兜底
  if (!result.title && typeof result.name === 'string')
    result.title = result.name

  return result
}

/** 角色数据范围候选值 */
const ROLE_DATA_SCOPES = ['全部数据', '本部门及下级', '本部门', '仅本人']

/**
 * 角色列表：用于角色下拉、按类型分组与角色台账页
 *
 * 返回数组而非分页对象，页面对返回值直接 forEach / 当数组消费。
 */
function buildRoleList() {
  const groups: Array<[string, Array<[string, string]>]> = [
    ['业务角色', [['业务录入员', 'biz_entry'], ['业务审核员', 'biz_audit'], ['业务主管', 'biz_manager']]],
    ['财务角色', [['会计', 'fin_accountant'], ['出纳', 'fin_cashier'], ['财务主管', 'fin_manager']]],
    ['管理角色', [['系统管理员', 'sys_admin'], ['档案管理员', 'doc_admin'], ['只读查询员', 'readonly']]],
  ]
  const list: Record<string, any>[] = []
  groups.forEach(([kind, roles], gi) => {
    roles.forEach(([name, code], ni) => {
      list.push({
        id: `R${gi + 1}${String(ni + 1).padStart(2, '0')}`,
        name,
        code,
        kind,
        role_desc: kind,
        data: ROLE_DATA_SCOPES[(gi + ni) % ROLE_DATA_SCOPES.length],
        perms: `${12 + (((gi * 3) + ni) * 7) % 40} 项`,
        sort: (gi + 1) * 10 + ni,
      })
    })
  })
  return list
}

/**
 * 导出：生成 CSV 的 data URL
 *
 * 行数据走 exportRows 而不是通用 buildRows —— 重建后的模块由各自的构造器
 * 提供数据，通用构造器出来的字段和列表对不上，导出的表格会整片空白。
 */
function buildExportUrl(module: string, columns: DataFormatColumn[], params: Record<string, any>): string {
  const rows = exportRows(module, params)
  // 逗号、引号、换行都要处理，否则一条含逗号的地址就能把列错开
  const cell = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`
  const header = columns.map(item => cell(item.title)).join(',')
  const body = rows.map(row => columns.map(item => cell(row[item.column])).join(',')).join('\r\n')
  const csv = `\uFEFF${header}\r\n${body}`
  return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`
}

/** 打印：生成可打印的 HTML data URL */
function buildPrintUrl(module: string, columns: DataFormatColumn[]): string {
  const rows = buildRows(module, 20)
  const head = columns.map(item => `<th>${item.title}</th>`).join('')
  const body = rows
    .map(row => `<tr>${columns.map(item => `<td>${row[item.column] ?? ''}</td>`).join('')}</tr>`)
    .join('')
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>打印预览</title>
<style>body{font-family:system-ui,sans-serif;padding:24px}h2{text-align:center;font-weight:600}
table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #ddd;padding:6px 8px;text-align:left}
th{background:#f5f6f8}</style></head><body><h2>业务单据打印预览（演示数据）</h2>
<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></body></html>`
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
}

/**
 * 取某模块的导出行
 *
 * 各业务模块的数据由自己的构造器产生，通用 buildPage 拿不到，
 * 这里按前缀分派；导出上限 2000 行，演示数据量足够。
 */
function exportRows(module: string, params: Record<string, any>): Record<string, any>[] {
  const query = { ...params, page: 1, pagesize: 2000 }
  if (/^crm\//.test(module))
    return (withMutation(module, resolveCrmMock(module, query), query) as any)?.list ?? []
  if (/^finance\//.test(module))
    return (withMutation(module, resolveFinanceMock(module, query), query) as any)?.list ?? []
  if (/^hr\//.test(module))
    return (withMutation(module, resolveHrMock(module, 'search', query), query) as any)?.list ?? []
  if (/^expense\//.test(module))
    return (withMutation(module, resolveExpenseMock(module, query), query) as any)?.list ?? []
  if (/^asset\//.test(module))
    return (withMutation(module, resolveAssetMock(module, query), query) as any)?.list ?? []
  if (/^purchase\//.test(module))
    return (withMutation(module, resolvePurchaseMock(module, query), query) as any)?.list ?? []
  return (withMutation(module, buildPage(module, query), query) as any)?.list ?? []
}

/**
 * 工作台：我的申请 / 我的审批 使用的业务类型
 *
 * - `key`   详情弹窗映射键，必须与 BizDetailHost 的 BIZ_DETAIL_MAP 一致，
 *           工作台点开条目时按它懒加载对应的 detail.vue
 * - `module` 业务模块目录，用于取一条真实行数据的 id，保证详情能回填到同一单据
 */
const WORKFLOW_BIZ = [
  { label: '资产调拨', key: 'asset_allot', module: 'asset/flow/list' },
  { label: '资产领用', key: 'asset_apply', module: 'asset/flow/list' },
  { label: '资产采购', key: 'asset_order', module: 'asset/flow/list' },
  { label: '费用报销', key: 'pense_apply', module: 'expense/claim/list' },
  { label: '借款申请', key: 'pense_borrow', module: 'expense/claim/list' },
  { label: '合同签订', key: 'pense_contract', module: 'expense/contract/list' },
  { label: '档案借阅', key: 'paper_borrow', module: 'archive/borrow' },
]

/**
 * 工作台待办的单号
 *
 * 通用行构造器给不同模块填的单号五花八门（资产流转那边干脆填成了同类名称），
 * 所以按业务类型统一生成：前缀 + 年月 + 流水，同类单据在列表里一眼能认出。
 */
const WORKFLOW_NO_PREFIX: Record<string, string> = {
  asset_allot: 'DB',
  asset_apply: 'LY',
  asset_order: 'CG',
  pense_apply: 'BX',
  pense_borrow: 'JK',
  pense_contract: 'HT',
  paper_borrow: 'JY',
}

function buildWorkflowNo(bizKey: string, index: number) {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${WORKFLOW_NO_PREFIX[bizKey] ?? 'NO'}${now.getFullYear()}${month}${String(index + 1).padStart(4, '0')}`
}

/**
 * 按日期区间过滤（前端下钻会带 date=[开始时间戳, 结束时间戳]）
 * 没带或者格式不对就原样返回
 */
function filterByRange<T extends { ctime: string }>(list: T[], begin: unknown, end: unknown): T[] {
  const start = toTime(begin)
  const stop = toTime(end)
  // 没带区间就不过滤
  if (start === null && stop === null)
    return list

  return list.filter((item) => {
    const time = new Date(item.ctime.replace(' ', 'T')).getTime()
    if (!Number.isFinite(time))
      return false
    if (start !== null && time < start)
      return false
    if (stop !== null && time > stop)
      return false
    return true
  })
}

/** 时间参数可能是毫秒时间戳、秒级时间戳或日期字符串，统一成毫秒 */
function toTime(value: unknown): number | null {
  if (value === undefined || value === null || value === '')
    return null

  if (typeof value === 'number')
    return value < 1e11 ? value * 1000 : value

  const text = String(value).trim()
  if (!text)
    return null

  if (/^\d+$/.test(text)) {
    const num = Number(text)
    return num < 1e11 ? num * 1000 : num
  }

  const parsed = new Date(text.replace(' ', 'T')).getTime()
  return Number.isFinite(parsed) ? parsed : null
}

const flowPatches = new Map<string, Recordable[]>()

const PATCH_SURNAMES = ['张', '王', '李', '赵', '刘', '陈', '杨', '黄', '周', '吴']
const PATCH_GIVEN = ['伟', '芳', '强', '敏', '静', '磊', '洋', '艳', '军', '杰']

/** 加签/转办的人员：按单据 id 派生，同一张单据反复操作看到的是同一批人 */
function pickApproverName(id: string, salt: number): string {
  let hash = salt
  for (let i = 0; i < id.length; i++)
    hash = (hash * 31 + id.charCodeAt(i)) % 997

  return `${PATCH_SURNAMES[hash % PATCH_SURNAMES.length]}${PATCH_GIVEN[(hash + salt) % PATCH_GIVEN.length]}`
}

/**
 * 构建工作台待办条目
 *
 * 等待时长按序号递增而不是随机：列表按时间倒序展示才符合直觉，
 * 也让「超期」稳定落在最后几条上，刷新前后不会一会儿红一会儿灰。
 */
function buildWorkflowItems(kind: string, count = 9) {
  return Array.from({ length: count }, (_, index) => {
    const ctx = createRowContext(`workflow/${kind}`, index)
    const biz = WORKFLOW_BIZ[index % WORKFLOW_BIZ.length]!
    // 复用该模块的确定性行数据：id 与详情页打开的是同一条记录
    const row = buildRow(biz.module, index)
    const no = buildWorkflowNo(biz.key, index)
    const amount = floatBetween(ctx.rng, 200, 26000, 2)
    // 等待时长跨到一周：工作台图表是「近 7 天」，按天下的钻得能筛出东西；
    // 超期阈值相应提到 96 小时，否则 9 条里有 8 条标红，看着像系统出问题
    const waitHours = kind === 'approve' ? 2 + index * 22 : 1 + index * 18
    return {
      id: `${kind === 'apply' ? 'A' : 'P'}${index + 1}`,
      biz_name: biz.label,
      biz_key: biz.key,
      biz_id: String(row.id),
      biz_no: no,
      team_name: ctx.team.name,
      user_name: ctx.person.name,
      content: `单号 ${no} · 金额 ${amount} 元`,
      amount,
      wait_hours: waitHours,
      overdue: waitHours > 96,
      ctime: toDateTimeString(new Date(Date.now() - waitHours * 3600 * 1000)),
      // 状态值需落在 BillStatus 枚举内（2 待审核 / 4 已审批），否则页面无法映射中文
      status: kind === 'apply' ? '2' : '4',
      status_text: kind === 'apply' ? '审批中' : '待审批',
    }
  })
}

/**
 * 工作台：近 7 天提交与审批节奏
 *
 * 只给汇总值，不含个人待办条数 —— 那两个数由页面按列表实际长度算，
 * 两边各自造数就一定对不上，「待我审批 9 项」下面却列着 7 条。
 */
function buildWorkbenchSummary() {
  const days: string[] = []
  const submitted: number[] = []
  const approved: number[] = []

  for (let offset = 6; offset >= 0; offset--) {
    const date = dateOffset(-offset)
    const rng = createRng(`workbench:${toDateString(date)}`)
    // 周末单量本来就少，一根根一样高的柱子看不出节奏
    const weekend = date.getDay() === 0 || date.getDay() === 6
    const base = weekend ? intBetween(rng, 1, 4) : intBetween(rng, 5, 13)
    days.push(`${date.getMonth() + 1}/${date.getDate()}`)
    submitted.push(base)
    approved.push(Math.max(1, base - intBetween(rng, 1, 4)))
  }

  return {
    updated: toDateTimeString(new Date()),
    days,
    submitted,
    approved,
    done_week: approved.reduce((sum, item) => sum + item, 0),
    avg_hours: floatBetween(createRng('workbench:avg'), 3.6, 9.4, 1),
  }
}

/** 工作台：最新动态（同样带上业务键，点击可打开对应详情） */
const WORKFLOW_DYNAMIC = [
  { title: '费用报销单已提交', types: '报', key: 'pense_apply', module: 'expense/claim/list' },
  { title: '资产调拨审批通过', types: '审', key: 'asset_allot', module: 'asset/flow/list' },
  { title: '资产领用申请已登记', types: '资', key: 'asset_apply', module: 'asset/flow/list' },
  { title: '合同签订待用印', types: '审', key: 'pense_contract', module: 'expense/contract/list' },
  { title: '档案借阅已归还', types: '资', key: 'paper_borrow', module: 'archive/borrow' },
]

/** 工作台：最新动态 */
function buildWorkplaceDynamic() {
  return WORKFLOW_DYNAMIC.map((item, index) => {
    const ctx = createRowContext('workplace/dynamic', index)
    const row = buildRow(item.module, index)
    return {
      id: `D${index + 1}`,
      types: item.types,
      title: item.title,
      biz_name: item.title,
      biz_key: item.key,
      biz_id: String(row.id),
      biz_no: buildWorkflowNo(item.key, index),
      content: `${ctx.team.name} · ${ctx.person.name}`,
      ctime: toDateTimeString(new Date(Date.now() - index * 7200 * 1000)),
    }
  })
}

// ==================== 监控台 ====================

interface MonitorModule {
  code: string
  name: string
  children: string[]
}

/** 统计口径：与左侧一级导航一一对应，二级名称取自各模块真实菜单 */
const MONITOR_MODULES: MonitorModule[] = [
  { code: 'crm', name: '客户与项目', children: ['客户', '商机', '项目', '开票'] },
  { code: 'hr', name: '人力资源', children: ['花名册', '异动', '考勤', '薪酬'] },
  { code: 'expense', name: '费用管理', children: ['预算', '费用申请', '合同', '支付'] },
  { code: 'asset', name: '资产管理', children: ['台账', '流转', '折旧', '盘点'] },
  { code: 'purchase', name: '采购管理', children: ['供应商', '申请', '订单', '验收'] },
  { code: 'archive', name: '文档中心', children: ['文档库', '借阅'] },
]

/** 最近 N 个月的标签，如 2025-12 */
function buildRecentMonths(count = 12): string[] {
  const now = new Date()
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1)
    return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}`
  })
}

/**
 * 监控台总览
 *
 * 一次性返回图表所需的全部数据，避免页面多次请求：
 * 模块指标卡 / 12 个月趋势 / 业务量占比 / 待办与超期 / 健康度雷达 / 二级业务 TOP
 */
function buildMonitorOverview() {
  const months = buildRecentMonths()

  const details = MONITOR_MODULES.map((mod) => {
    const rng = createRng(`monitor:${mod.code}`)
    const base = intBetween(rng, 260, 980)
    // 季节性波动 + 缓慢增长，让趋势线看起来有业务规律而非纯噪声
    const trend = months.map((_, index) => {
      const season = 1 + Math.sin((index / months.length) * Math.PI * 2) * 0.16
      const grow = 1 + index * 0.02
      return Math.round(base * season * grow * floatBetween(rng, 0.92, 1.08))
    })
    const total = trend[trend.length - 1] ?? base
    const prev = trend[trend.length - 2] ?? total
    const pending = intBetween(rng, 9, 48)
    const overdue = intBetween(rng, 0, 6)
    const health = intBetween(rng, 76, 98)
    const hours = floatBetween(rng, 1.6, 14.5, 1)
    const children = mod.children.map(name => ({
      module: mod.name,
      name,
      value: intBetween(rng, 40, total),
    }))
    return { ...mod, trend, total, prev, pending, overdue, health, hours, children }
  })

  const growthOf = (total: number, prev: number) =>
    prev > 0 ? Number((((total - prev) / prev) * 100).toFixed(1)) : 0

  return {
    updated: toDateTimeString(new Date()),
    months,
    cards: details.map(item => ({
      code: item.code,
      name: item.name,
      total: item.total,
      growth: growthOf(item.total, item.prev),
      pending: item.pending,
      overdue: item.overdue,
      health: item.health,
      hours: item.hours,
    })),
    trend: details.map(item => ({ name: item.name, data: item.trend })),
    share: details.map(item => ({ name: item.name, value: item.total })),
    todo: details.map(item => ({ name: item.name, pending: item.pending, overdue: item.overdue })),
    radar: {
      indicators: details.map(item => item.name),
      current: details.map(item => item.health),
      // 上月达标率：以本月为基准上下浮动，形成对比环
      previous: details.map((item) => {
        const rng = createRng(`monitor:prev:${item.code}`)
        return Math.max(62, Math.min(99, item.health - intBetween(rng, -8, 10)))
      }),
    },
    top: details
      .flatMap(item => item.children)
      .sort((a, b) => b.value - a.value)
      .slice(0, 10),
  }
}

// ==================== 分发 ====================

function pickModule(module: string, params: Record<string, any>): string {
  const fromFormat = typeof params.format === 'string' ? params.format : ''
  const dir = resolveModuleDir(fromFormat) || resolveModuleDir(module)
  return dir || module || 'common'
}

/**
 * 处理一次 mock 请求
 */
export function handleMockRequest(input: MockRequestInput): MockPayload {
  const { path, query } = normalizeUrl(input.url)
  const { action, module: rawModule } = splitPath(path)
  const params = collectParams(input, query)
  const module = pickModule(rawModule, params)
  const isAuth = /authorize\/|identity\/profile\/get|identity\/permit/.test(path)
  const ok = (data: any = null): MockPayload => {
    const demo = getDemoMode()
    if (demo === 'normal' || isAuth)
      return { code: 0, message: 'success', data: filterDeleted(module, data) }
    if (demo === 'empty')
      return { code: 0, message: 'success', data: emptyLike(data) }
    // error：模拟接口异常，前端会走错误提示分支
    return { code: 500, message: '演示模式：服务端异常', data: null }
  }

  // ---------- 删除 / 撤销 ----------
  // 记住被删的 id，列表就真的少一行；撤销时放回去，前端 toast 上有「撤销」按钮
  const rowId = params.id ?? (input as any).body?.id
  if (/\/(delete|remove)$/.test(path) && rowId !== undefined) {
    markDeleted(module, rowId)
    return ok(true)
  }
  if (/\/restore$/.test(path) && rowId !== undefined) {
    unmarkDeleted(module, rowId)
    return ok(true)
  }

  // ---------- 授权 ----------
  if (/(^|\/)authorize\/(token|tokensafety|sms|refreshtoken)$/.test(path))
    return ok(buildToken())
  if (/authorize\/untoken$/.test(path))
    return ok(true)
  if (/authorize\/sendverifycode$/.test(path))
    return ok(true)

  // ---------- 身份与权限 ----------
  if (/identity\/profile\/get$/.test(path))
    return ok(MOCK_USER)
  if (/identity\/profile\/info$/.test(path)) {
    return ok({
      ...MOCK_USER,
      sex: 1,
      birthday: '1990-06-18',
      email: 'demo@example.com',
      address: '示例市示例区示例路 1 号',
      team_name: DEPARTMENTS[1],
      post_name: POSITIONS[1],
    })
  }
  if (/identity\/permit\/list$/.test(path))
    return ok(buildPermissionTree())
  if (/identity\/permit\/currentuser$/.test(path))
    return ok(MOCK_PERMISSION_CODES)
  if (/identity\/profile\/switch$/.test(path) || path.endsWith('getscreentoken'))
    return ok(buildToken())

  // ---------- 公共 ----------
  if (/common\/appinfo$/.test(path))
    return ok(buildAppInfo())
  if (/common\/enums$/.test(path))
    // 枚举字典与前端本地字典同源，避免两处维护出的口径差异
    return ok({ ...SYSTEM_ENUMS, ...DICTS })
  if (/common\/time$/.test(path))
    return ok(Date.now())
  if (/common\/getip$/.test(path))
    return ok('127.0.0.1')

  // ---------- 字典下拉 ----------
  if (/dictionary\/get(?:list|tree)$/i.test(path) || /dictionary\/root$/i.test(path))
    return ok(buildDictionaryOptions(String(params.name || params.code || '')))
  // 角色列表（下拉 / 分组）返回数组，避免页面 forEach 报错
  if (/(?:identity|external)\/role\/list$/i.test(path))
    return ok(buildRoleList())
  // 选项设置的分类树与条目（结构与管理页面绑定，不能用通用列表兜底）
  if (/dictionary\/getalltree$/i.test(path))
    return ok(buildDictionaryTree())
  if (/dictionary\/(search|getnodelist)$/i.test(path))
    return ok(buildDictionaryNodes(String(params.parent_id ?? '')))

  // ---------- 数据格式 ----------
  if (/dataformat\/get$/.test(path)) {
    const name = params.name || params.value || module
    return ok(buildColumns(name))
  }
  if (/dataformat\/getnames$/.test(path))
    return ok(Object.keys(SYSTEM_ENUMS))
  if (/dataformat\/getusergrid(list)?$/.test(path))
    return ok(null)

  // ---------- 组织与权限 ----------
  if (/access\/unit\/tenant\/list$/.test(path)) {
    // 单租户场景：自动选中，页面无需手动选择组织机构
    return ok([{ value: 'T200', label: '示例企业', select: true }])
  }
  if (/access\/unit\/tree$/.test(path) || /access\/unit\/treebyid$/.test(path))
    return ok(buildTeamTree())
  if (/hr\/team\/tree$/.test(path))
    return ok(buildBranchTree())
  // 其余模块的树接口（仓库、会议室、分类…）统一返回节点数组，
  // 否则页面按数组解析时会抛 "tree is not iterable"
  if (/\/(tree|treebyid|trees)$/i.test(path))
    return ok(buildModuleTree(path))

  // ---------- 文件 ----------
  if (/misc\/file\/upload$/.test(path) || /file\/upload$/.test(path)) {
    return ok({
      name: '演示附件.pdf',
      url: '',
      size: 102400,
      id: `F${Date.now()}`,
    })
  }

  // ---------- 工作台 ----------
  if (/workflow\/apply\/search$/.test(path)) {
    const list = filterByRange(buildWorkflowItems('apply'), params.time_begin, params.time_end)
    return ok({ list, totalcount: list.length, page: 1, pageindex: 0, pagesize: list.length || 10, totalpages: 1, isempty: list.length === 0 })
  }
  if (/workflow\/approve\/search$/.test(path)) {
    // 前端把 date 区间在 beforeFetch 里转成了 time_begin / time_end
    const list = filterByRange(buildWorkflowItems('approve'), params.time_begin, params.time_end)
    return ok({ list, totalcount: list.length, page: 1, pageindex: 0, pagesize: list.length || 10, totalpages: 1, isempty: list.length === 0 })
  }
  if (/dashboard\/overview\/getalter$/.test(path))
    return ok(buildWorkplaceDynamic())
  if (/dashboard\/overview\/(summary|workbench)$/.test(path))
    return ok(buildWorkbenchSummary())

  // ---------- 运营监控 ----------
  if (/dashboard\/monitor\/(overview|chart|charts|summary)$/.test(path))
    return ok(buildMonitorOverview())

  // ---------- 费用管理 ----------
  // 预算/申请/合同/支付共用一份单据数据，支出合计才对得上
  if (/^expense\//.test(module) && !isMutationAction(action)) {
    const payload = resolveExpenseMock(module, params)
    if (payload)
      return ok(withMutation(module, payload, params))
  }

  // ---------- 人力资源 ----------
  // 编制、考勤、工资表都由同一份员工主数据派生，人数与工资成本才对得上
  if (/^hr\//.test(module) && !isMutationAction(action)) {
    const payload = resolveHrMock(module, action, params)
    if (payload)
      return ok(withMutation(module, payload, params))
  }

  // ---------- 客户与项目 ----------
  // 合同额、开票、回款、应收之间要能对上，因此由共享数据集派生，不走通用随机
  if (/^crm\//.test(module) && !isMutationAction(action)) {
    const payload = resolveCrmMock(module, params)
    if (payload)
      return ok(withMutation(module, payload, params))
  }

  // ---------- 资产管理 ----------
  // 台账、流转、折旧、盘点、维保共用一份资产主数据，净值与折旧才对得上
  if (/^asset\//.test(module) && !isMutationAction(action)) {
    const payload = resolveAssetMock(module, params)
    if (payload)
      return ok(withMutation(module, payload, params))
  }

  // ---------- 采购管理 ----------
  // 供应商、申请、订单、验收、应付共用一份数据集，累计采购额与到货进度才对得上
  if (/^purchase\//.test(module) && !isMutationAction(action)) {
    const payload = resolvePurchaseMock(module, params)
    if (payload)
      return ok(withMutation(module, payload, params))
  }

  // ---------- 财务管理 ----------
  // 资金/账龄/预算用的是按业务口径构造的数据：预算不能小于已用，
  // 账龄各段要能加总回总额，资金头寸要和账户余额对得上，通用随机生成不了
  if (/^finance\//.test(module) && !isMutationAction(action)) {
    const payload = resolveFinanceMock(module, params)
    if (payload)
      return ok(withMutation(module, payload, params))
  }

  // ---------- 消息通知 ----------
  if (/message\/.*unread/i.test(path)) {
    return ok({
      count: 3,
      list: [
        {
          id: 'M1',
          title: '待办提醒',
          content: '您有 1 张费用报销单待审批',
          types: 1,
          kind: 'DEMO',
          read: false,
          createdate: toDateTimeString(new Date(Date.now() - 30 * 60 * 1000)),
        },
        {
          id: 'M2',
          title: '系统通知',
          content: '本月工资发放表已生成，请及时核对',
          types: 2,
          kind: 'DEMO',
          read: false,
          createdate: toDateTimeString(new Date(Date.now() - 3 * 3600 * 1000)),
        },
        {
          id: 'M3',
          title: '审批结果',
          content: '您提交的资产调拨申请已通过审批',
          types: 1,
          kind: 'DEMO',
          read: false,
          createdate: toDateTimeString(new Date(Date.now() - 26 * 3600 * 1000)),
        },
      ],
    })
  }

  // ---------- 导出与打印 ----------
  if (/\/export$/.test(path))
    return ok(buildExportUrl(module, buildColumns(module), params))
  if (/\/print$/.test(path) || /\/pdf$/.test(path))
    return ok(buildPrintUrl(module, buildColumns(module)))

  // ---------- 导入结果文件下载（批量导入弹窗使用） ----------
  if (/logs\/import\/get$/.test(path)) {
    const csv = `\uFEFF文件名,导入结果\n演示导入结果.csv,成功`
    return ok({
      id: String(params.id ?? ''),
      title: '导入结果',
      ctime: toDateTimeString(new Date()),
      files: [
        { name: '导入结果.csv', url: `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}` },
      ],
    })
  }

  // ---------- 协同办公 ----------
  if (/^office\/announcement/.test(module)) {
    if (/\/(search|list)$/.test(path))
      return ok(resolveAnnouncementList(params))
    if (/readers/.test(path))
      return ok(resolveAnnouncementReaders(String(params.id ?? '')))
    if (DETAIL_ACTIONS.has(action))
      return ok(resolveAnnouncementDetail(String(params.id ?? '')))
  }

  // ---------- 公文 ----------
  // 公文：发文与收文各占一个视图目录
  if (/^office\/(dispatch|receive)/.test(module)) {
    const isDispatch = /dispatch/.test(path)
    if (/\/(search|list)$/.test(path))
      return ok(isDispatch ? resolveDispatchList(params) : resolveReceiveList(params))
    if (DETAIL_ACTIONS.has(action))
      return ok(isDispatch ? resolveDispatchDetail(String(params.id ?? '')) : resolveReceiveDetail(String(params.id ?? '')))
  }

  // ---------- 行政事务 ----------
  if (/^office\/(vehicle|meeting|supplies)/.test(module)) {
    if (/\/(search|list)$/.test(path)) {
      if (/vehicle/.test(path))
        return ok(resolveVehicleList(params))
      if (/meeting/.test(path))
        return ok(resolveMeetingList(params))
      return ok(resolveSuppliesList(params))
    }
  }

  // ---------- 日程与任务 ----------
  if (/^office\/(schedule|task)/.test(module)) {
    if (/\/(search|list)$/.test(path))
      return ok(/schedule/.test(path) ? resolveScheduleList(params) : resolveTaskList(params))
  }

  // ---------- 流程模板 ----------
  if (/^(system\/workflow|office\/flow)/.test(module)) {
    if (/\/(search|list)$/.test(path))
      return ok(resolveFlowTemplateList(params))
    // 保存：改节点审批人或条件
    if (path.endsWith('save'))
      return ok(updateFlowTemplate(params))
  }

  // ---------- 审批动作 ----------
  // 加签 / 转办要真的在流程里留下痕迹，否则点了按钮看不出任何变化。
  // 这里把变更记在内存里，详情接口返回 processes 时追加进去。
  if (/workflow\/approve\/process$/.test(path)) {
    const status = String(params.status ?? '')
    const items = Array.isArray(params.list) ? params.list : []
    const remark = String(params.remark ?? '')

    for (const item of items) {
      const key = `${item.biz_class}:${item.id}`
      const nodes = flowPatches.get(key) ?? []
      const target = pickApproverName(String(item.id ?? ''), nodes.length)

      if (status === '加签') {
        nodes.push({
          step_name: '加签审批',
          audit_name: target,
          status: '',
          remark: remark || '审批人加签',
          audit_time: '',
        })
      }
      else if (status === '转办') {
        nodes.push({
          step_name: '转办',
          audit_name: target,
          status: '',
          remark: remark || '原审批人转办',
          audit_time: '',
        })
      }

      if (nodes.length)
        flowPatches.set(key, nodes)
    }

    return ok(true)
  }

  // ---------- 通用列表 ----------
  if (LIST_ACTIONS.has(action))
    return ok(buildPage(module, params))

  // ---------- 通用详情 ----------
  if (DETAIL_ACTIONS.has(action)) {
    const id = String(params.id ?? params.key ?? '')
    const cached = id ? rowCache.get(`${module}:${id}`) : undefined
    const row = cached || buildRow(module, 0)
    const rowId = String(row.id ?? id)
    // 单据类模块的详情页带有明细表格，需要随详情返回 list
    const lines = buildDetailLines(module, rowId)
    const detail = normalizeDetailRow(row)
    const payload: Record<string, any> = { ...detail }
    if (lines)
      payload.list = lines
    // 审批单据再补审批元数据、流程节点与附件，让审批区/流程侧栏/附件区完整呈现
    if (resolveBizClass(module)) {
      const meta = buildBillMeta(module, detail, rowId)
      Object.assign(payload, meta, detail)
      // 字段结构里 files 可能被生成为标量或留空，附件区需要数组，这里以 meta 的样例兜底
      payload.files = detail.files?.length ? detail.files : meta.files
      payload.processes = meta.processes
      // 加签 / 转办过的单据，把补丁里的节点接在流程末尾
      const bizClass = resolveBizClass(module)
      const patch = flowPatches.get(`${bizClass}:${rowId}`)
      if (patch?.length)
        payload.processes = [...meta.processes, ...patch]
      payload.no = detail.no || meta.no
    }

    return ok(payload)
  }

  // ---------- 树 ----------
  if (action === 'tree' || action === 'treebyid')
    return ok(buildTeamTree())

  // ---------- 写操作 ----------
  // 记进覆盖层，下次列表查询时叠加，否则保存成功但数据毫无变化
  if (isMutationAction(action))
    return ok(applyMutation(module, action, params))

  // ---------- 兜底 ----------
  return ok(null)
}

/** 当前时间文本（用于响应头/日志） */
export function mockTimestamp(): string {
  return toDateTimeString(new Date())
}
