import type { ColumnType } from '../data/fieldValue'
import type { MockFieldSchema } from './schema.generated'
/**
 * 由视图结构生成表格列定义（模拟服务端下发的 dataformat）
 */
import type { DataFormatColumn } from '@/components/SpTable'
import { resolveFieldEnum } from '../../dicts/field-enums'
import { inferColumnType, isSummable, resolveModuleTitle, resolveTitle } from '../data/fieldValue'
import {
  FIELD_TITLE_DICT,
  FORMAT_OWNER,
  MODULE_SCHEMA,
} from './schema.generated'

/** 最多展示的列数，避免演示页面出现过于密集的表格 */
const MAX_COLUMNS = 12

/** 各类型的默认列宽 */
const WIDTH_BY_TYPE: Record<ColumnType, number> = {
  text: 160,
  number: 100,
  money: 130,
  date: 120,
  datetime: 165,
  bool: 90,
  enums: 110,
}

/** 各类型对应的显示格式 */
const DISPLAY_FORMAT: Record<ColumnType, string> = {
  text: '',
  number: '',
  money: '#,##0.00',
  date: 'yyyy-MM-dd',
  datetime: 'yyyy-MM-dd HH:mm:ss',
  bool: '是/否',
  enums: '',
}

/** 不做合计行的模块：比率类指标、多币种账户 */
const NO_TOTAL_MODULES = new Set([
  'finance/analysis/indicator',
  'finance/treasury/account',
  // 考勤规则的「覆盖人数」是规则维度的统计，同一个人可能被多条规则覆盖，
  // 加总出来的人数没有业务含义
  'hr/attendance/rule',
])

/**
 * 不应出现在表格中的字段
 *
 * sort / operate 这类字段由页面自身的操作列渲染（isOperate: true），
 * 若 dataformat 再下发一次，同一个 field 会在表格里出现两次。
 */
const HIDDEN_FIELDS = new Set(['id', 'printed', 'stoped', 'types', 'children', 'pid', 'sort', 'operate', 'operation', 'user_pic'])

/**
 * 接口模块前缀 → 视图目录
 *
 * 少数模块的接口路径前缀与页面所在目录不一致（日志类都在 `views/system/log`，
 * 但接口是 `logs/xxx`），不映射就会取不到字段结构，列表只剩通用单据字段。
 */
const MODULE_ALIAS: Record<string, string> = {
  'logs/app': 'system/log',
  'logs/access': 'system/log',
  'logs/bizlog': 'system/log',
  'logs/visits': 'system/log',
  'logs/import': 'system/log',
  'logs/delete': 'system/log',
}

/** 解析格式名对应的模块目录 */
export function resolveModuleDir(name?: string | null): string | null {
  if (!name)
    return null
  if (MODULE_SCHEMA[name])
    return name

  const alias = MODULE_ALIAS[name]
  if (alias && MODULE_SCHEMA[alias])
    return alias

  const owner = FORMAT_OWNER[name]
  if (owner)
    return owner

  // 接口前缀与视图目录前缀不一致时（external/role 对应 permit/external/role），按路径后缀兜底
  const suffix = `/${name}`
  const bySuffix = Object.keys(MODULE_SCHEMA).find(key => key.endsWith(suffix))
  if (bySuffix)
    return bySuffix

  // atlas/asset/bill -> asset/bill，逐级向下尝试
  const segments = name.split('/').filter(Boolean)
  for (let i = 0; i < segments.length; i++) {
    const candidate = segments.slice(i).join('/')
    if (MODULE_SCHEMA[candidate])
      return candidate
  }
  return null
}

/** 取出模块的全部业务字段（用于生成详情数据） */
export function resolveAllFields(name?: string | null): MockFieldSchema[] {
  const dir = resolveModuleDir(name)
  if (!dir)
    return []
  return MODULE_SCHEMA[dir]?.fields ?? []
}

/** 取出模块的候选列字段 */
export function resolveFields(name?: string | null): MockFieldSchema[] {
  const dir = resolveModuleDir(name)
  if (!dir)
    return []

  const schema = MODULE_SCHEMA[dir]
  if (!schema)
    return []

  // 列表页真实列字段优先；列太少时用全量业务字段补足
  const base = schema.columnFields.length >= 3 ? schema.columnFields : schema.fields
  const used = new Set(base.map(item => item.field))
  const extra = schema.fields.filter(item => !used.has(item.field))
  return [...base, ...extra]
}

/** 过滤掉不适合展示的字段 */
function filterDisplayable(fields: MockFieldSchema[]): MockFieldSchema[] {
  const names = new Set(fields.map(item => item.field))
  return fields.filter((item) => {
    const field = item.field
    if (HIDDEN_FIELDS.has(field))
      return false
    // 外键统一走对应的 _name 字段展示
    if (field.endsWith('_id'))
      return false
    // 存在 xxx_name 时，xxx 通常是外键，展示 name 更直观
    if (names.has(`${field}_name`))
      return false
    return true
  })
}

/** 我的申请 / 我的审批：跨业务单据的待办列表，字段由 workflow 接口固定返回 */
const WORKFLOW_FIELDS: MockFieldSchema[] = [
  { field: 'biz_name', title: '业务类型' },
  { field: 'user_name', title: '申请人' },
  { field: 'team_name', title: '所属部门' },
  { field: 'content', title: '摘要' },
  { field: 'ctime', title: '提交时间' },
  { field: 'status', title: '状态' },
]

/**
 * 角色类页面字段
 *
 * 角色页的自动结构取自「角色授权」表单（role / perms / data 三个授权项），
 * 直接当列表列用会渲染出三列无值单元格，这里换成角色台账的字段组合。
 */
const ROLE_FIELDS: MockFieldSchema[] = [
  { field: 'name', title: '角色名称' },
  { field: 'code', title: '角色标识' },
  { field: 'kind', title: '角色类型' },
  { field: 'data', title: '数据范围' },
  { field: 'perms', title: '权限项' },
]

/** 发票台账字段 */
const INVOICE_FIELDS: MockFieldSchema[] = [
  { field: 'no', title: '发票号码' },
  { field: 'date', title: '开票日期' },
  { field: 'outer_name', title: '客户单位' },
  { field: 'totals', title: '价税合计' },
  { field: 'status', title: '状态' },
]

/** 资产台账字段 */
const ASSET_LEDGER_FIELDS: MockFieldSchema[] = [
  { field: 'no', title: '资产编号' },
  { field: 'name', title: '资产名称' },
  { field: 'category_name', title: '资产分类' },
  { field: 'team_name', title: '使用部门' },
  { field: 'amount', title: '资产原值' },
  { field: 'status', title: '资产状态' },
]

/** 基础资料分类字段 */
const CLASSIFY_FIELDS: MockFieldSchema[] = [
  { field: 'code', title: '编码' },
  { field: 'name', title: '名称' },
  { field: 'parent_name', title: '上级分类' },
  { field: 'remark', title: '备注' },
]

/** 会计科目字段 */
const SUBJECT_FIELDS: MockFieldSchema[] = [
  { field: 'code', title: '科目编码' },
  { field: 'name', title: '科目名称' },
  { field: 'account_type', title: '科目类别' },
  { field: 'direction', title: '余额方向' },
  { field: 'balance', title: '科目余额' },
]

/** 物料档案字段 */
const ITEM_FIELDS: MockFieldSchema[] = [
  { field: 'code', title: '物料编码' },
  { field: 'name', title: '物料名称' },
  { field: 'model', title: '规格型号' },
  { field: 'unit_name', title: '计量单位' },
  { field: 'category_name', title: '所属分类' },
]

/** 需要覆盖自动结构的格式 */
/** 公告：标题/类型/置顶这几个字段名和属性名容易撞，显式登记避免自动提取漏掉 */
const ANNOUNCEMENT_FIELDS: MockFieldSchema[] = [
  { field: 'title', title: '标题' },
  { field: 'type', title: '类型' },
  { field: 'publisher', title: '发布人' },
  { field: 'publish_time', title: '发布时间' },
  { field: 'read_count', title: '已读 / 应读' },
  { field: 'status', title: '状态' },
  { field: 'is_top', title: '置顶' },
]

/** 发文：文号、密级、紧急程度、流转状态 */
const DISPATCH_FIELDS: MockFieldSchema[] = [
  { field: 'doc_no', title: '文号' },
  { field: 'title', title: '标题' },
  { field: 'secret_level', title: '密级' },
  { field: 'urgency', title: '紧急程度' },
  { field: 'drafter', title: '拟稿人' },
  { field: 'draft_date', title: '拟稿日期' },
  { field: 'receiver', title: '主送单位' },
  { field: 'status', title: '状态' },
  // 纯操作列，字段本身没有值，靠页面插槽渲染预览按钮
  { field: 'preview', title: '红头' },
]

/** 收文：来文单位、收文号、密级、承办人 */
const RECEIVE_FIELDS: MockFieldSchema[] = [
  { field: 'doc_no', title: '收文号' },
  { field: 'from_unit', title: '来文单位' },
  { field: 'title', title: '标题' },
  { field: 'secret_level', title: '密级' },
  { field: 'urgency', title: '紧急程度' },
  { field: 'receive_date', title: '收文日期' },
  { field: 'handler', title: '承办人' },
  { field: 'status', title: '状态' },
]

/** 用车申请：起止时间合成 period 一列，避免占两列宽 */
const VEHICLE_FIELDS: MockFieldSchema[] = [
  { field: 'apply_no', title: '申请单号' },
  { field: 'applicant', title: '申请人' },
  { field: 'reason', title: '用车事由' },
  { field: 'destination', title: '目的地' },
  { field: 'period', title: '用车时间' },
  { field: 'passengers', title: '人数' },
  { field: 'vehicle', title: '车辆' },
  { field: 'status', title: '状态' },
]

/** 会议室预定 */
const MEETING_FIELDS: MockFieldSchema[] = [
  { field: 'booking_no', title: '预定单号' },
  { field: 'room', title: '会议室' },
  { field: 'subject', title: '会议主题' },
  { field: 'period', title: '使用时间' },
  { field: 'attendees', title: '人数' },
  { field: 'booker', title: '预定人' },
  { field: 'status', title: '状态' },
]

/** 办公用品领用 */
const SUPPLIES_FIELDS: MockFieldSchema[] = [
  { field: 'apply_no', title: '领用单号' },
  { field: 'applicant', title: '申请人' },
  { field: 'dept_name', title: '领用部门' },
  { field: 'item_name', title: '物品名称' },
  { field: 'quantity', title: '数量' },
  { field: 'unit', title: '单位' },
  { field: 'purpose', title: '用途' },
  { field: 'apply_date', title: '领用日期' },
  { field: 'status', title: '状态' },
]

const FIELD_OVERRIDES: Record<string, MockFieldSchema[]> = {
  'office/announcement': ANNOUNCEMENT_FIELDS,
  'office/dispatch': DISPATCH_FIELDS,
  'office/receive': RECEIVE_FIELDS,
  'office/vehicle': VEHICLE_FIELDS,
  'office/meeting': MEETING_FIELDS,
  'office/supplies': SUPPLIES_FIELDS,
  // 角色页：自动结构来自「角色授权」表单
  'access/role': ROLE_FIELDS,
  'access/partner-role': ROLE_FIELDS,
  // 单据页：自动结构来自「明细行」
  'crm/invoice': INVOICE_FIELDS,
  'asset/info': ASSET_LEDGER_FIELDS,
  // 基础资料：自动结构来自新建表单的编码/规格字段
  'masterdata/asset-category': CLASSIFY_FIELDS,
  'masterdata/item-category': CLASSIFY_FIELDS,
  'masterdata/biz-type': CLASSIFY_FIELDS,
  'masterdata/item-code': ITEM_FIELDS,
  'masterdata/subject': SUBJECT_FIELDS,
}

/**
 * 生成某数据格式的列定义
 * @param name 数据格式名（如 atlas/asset/bill）或模块目录（如 asset/allot）
 */
export function buildColumns(name?: string | null): DataFormatColumn[] {
  // 业务域目录：用于修正「名称」这类通用字段的标题
  const moduleDir = resolveModuleDir(name) ?? name ?? ''

  // 覆盖表按模块目录登记，页面传的是 atlas/xxx 格式名时也能命中
  const override = FIELD_OVERRIDES[moduleDir]
  let fields = override
    ? [...override]
    : (name === 'workflow' ? [...WORKFLOW_FIELDS] : resolveFields(name))

  if (!fields.length) {
    // 无结构信息时给出通用列，保证表格不为空
    fields = [
      { field: 'no', title: '单号' },
      { field: 'date', title: '日期' },
      { field: 'team_name', title: '部门' },
      { field: 'user_name', title: '经办人' },
      { field: 'digest', title: '摘要' },
      { field: 'amount', title: '金额' },
      { field: 'status', title: '状态' },
      { field: 'remark', title: '备注' },
    ]
  }

  const displayable = filterDisplayable(fields)

  // 标题去重：同一张表格里不出现同名列
  const usedTitles = new Set<string>()
  const usedFields = new Set<string>()
  const picked: Array<{ field: string, title: string }> = []

  for (const item of displayable) {
    // 显式覆盖的字段集自带贴合语境的标题，不再走词根推断
    const title = override
      ? item.title
      : resolveModuleTitle(item.field, resolveTitle(item.field, item.title, FIELD_TITLE_DICT), moduleDir)
    if (!title || usedTitles.has(title) || usedFields.has(item.field))
      continue
    usedTitles.add(title)
    usedFields.add(item.field)
    picked.push({ field: item.field, title })
    if (picked.length >= MAX_COLUMNS)
      break
  }

  const used = picked.length
    ? picked
    : fields.slice(0, MAX_COLUMNS).map(item => ({
        field: item.field,
        title: resolveModuleTitle(item.field, resolveTitle(item.field, item.title, FIELD_TITLE_DICT), moduleDir),
      }))

  return used.map((item, index) => {
    // 字段若登记了枚举（含状态类），表格直接显示中文
    const isStatus = /^(status|states|state)$/i.test(item.field)
    const fieldEnum = resolveFieldEnum(moduleDir, item.field) ?? (isStatus ? 'BillStatus' : null)
    // 比率类指标（流动比率、毛利率等）不进金额格式化：金额列只保留 0 位小数，
    // 2.14 会被显示成 2，指标表就失去意义了。数值型原样输出并保留两位小数
    const isRatioField = moduleDir === 'finance/analysis/indicator' && item.field.endsWith('_value')
    const type: ColumnType = fieldEnum ? 'enums' : (isRatioField ? 'number' : inferColumnType(item.field))
    const column: DataFormatColumn = {
      column: item.field,
      title: item.title,
      hcolumn: '',
      align: type === 'money' || type === 'number' ? 'right' : 'left',
      width: WIDTH_BY_TYPE[type],
      type,
      search: '',
      disablefilter: '',
      fixed: index === 0 ? 'left' : null,
      format: DISPLAY_FORMAT[type],
      enums: fieldEnum,
      enumstype: null,
      isfilter: type !== 'bool',
      isview: true,
      isprint: true,
      ismerge: false,
      // 财务指标全是比率和天数，加总没有业务意义；
      // 银行账户跨币种，把美元、港币余额加进人民币合计是错的
      istotal: NO_TOTAL_MODULES.has(moduleDir) ? '' : (isSummable(item.field, type) ? '1' : ''),
      sortable: true,
      filter_express: null,
      filter_value: null,
    }
    return column
  })
}
