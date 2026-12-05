/**
 * 流程模板
 *
 * 每条模板挂在一个业务单据上，节点带审批人和生效条件。
 * 演示的重点是「能看见流程长什么样、谁审、什么条件走哪条」，
 * 所以数据把条件分支写进去（金额阈值），流程图上会标出来。
 */
import { toDateTimeString } from './random'

export interface FlowNode {
  name: string
  approver: string
  /** 生效条件，如「金额 > 5000」；空表示所有单据都走 */
  condition?: string
}

export interface FlowTemplate {
  id: string
  name: string
  biz_type: string
  status: string
  updated_at: string
  owner: string
  remark: string
  nodes: FlowNode[]
}

interface Seed {
  name: string
  biz_type: string
  status: string
  owner: string
  remark: string
  nodes: FlowNode[]
}

const SEEDS: Seed[] = [
  {
    name: '费用报销审批流',
    biz_type: '费用报销',
    status: '启用',
    owner: '财务管理部',
    remark: '按金额分层审批，5000 元以上需总经理签批',
    nodes: [
      { name: '提交申请', approver: '申请人' },
      { name: '部门审批', approver: '部门负责人' },
      { name: '财务审核', approver: '财务管理部' },
      { name: '总经理审批', approver: '张启明', condition: '金额 > 5000' },
      { name: '出纳付款', approver: '财务管理部' },
    ],
  },
  {
    name: '采购申请审批流',
    biz_type: '采购订单',
    status: '启用',
    owner: '采购部',
    remark: '含询价环节，2 万元以上需走招标',
    nodes: [
      { name: '提交申请', approver: '申请人' },
      { name: '部门审批', approver: '部门负责人' },
      { name: '采购部审核', approver: '采购部' },
      { name: '财务预算审核', approver: '财务管理部', condition: '金额 > 10000' },
      { name: '总经理审批', approver: '张启明', condition: '金额 > 20000' },
    ],
  },
  {
    name: '合同用印审批流',
    biz_type: '合同用印',
    status: '启用',
    owner: '总经办',
    remark: '所有对外合同须经法务审核',
    nodes: [
      { name: '提交用印', approver: '申请人' },
      { name: '业务负责人', approver: '部门负责人' },
      { name: '法务审核', approver: '法务专员' },
      { name: '用印执行', approver: '总经办' },
    ],
  },
  {
    name: '资产领用审批流',
    biz_type: '资产领用',
    status: '启用',
    owner: '资产管理部',
    remark: '单价 1 万元以上的资产需总经理审批',
    nodes: [
      { name: '提交申请', approver: '申请人' },
      { name: '部门审批', approver: '部门负责人' },
      { name: '资产管理员', approver: '资产管理部' },
      { name: '总经理审批', approver: '张启明', condition: '单价 > 10000' },
    ],
  },
  {
    name: '请假申请审批流',
    biz_type: '请假申请',
    status: '启用',
    owner: '人力资源部',
    remark: '3 天以上假期需人力资源部确认',
    nodes: [
      { name: '提交申请', approver: '申请人' },
      { name: '直属上级', approver: '部门负责人' },
      { name: '人事确认', approver: '人力资源部', condition: '天数 > 3' },
    ],
  },
  {
    name: '用车申请审批流',
    biz_type: '用车申请',
    status: '启用',
    owner: '行政管理部',
    remark: '行政部统一调度车辆与司机',
    nodes: [
      { name: '提交申请', approver: '申请人' },
      { name: '部门审批', approver: '部门负责人' },
      { name: '行政派车', approver: '行政管理部' },
    ],
  },
  {
    name: '发文审批流',
    biz_type: '发文管理',
    status: '启用',
    owner: '总经办',
    remark: '拟稿 → 核稿 → 签发 → 分发',
    nodes: [
      { name: '拟稿', approver: '承办人' },
      { name: '核稿', approver: '部门负责人' },
      { name: '签发', approver: '张启明' },
      { name: '分发', approver: '总经办' },
    ],
  },
  {
    name: '收文办理流',
    biz_type: '收文管理',
    status: '停用',
    owner: '总经办',
    remark: '旧版流程，已由新模板替代',
    nodes: [
      { name: '登记', approver: '收文员' },
      { name: '拟办', approver: '办公室主任' },
      { name: '批办', approver: '分管领导' },
    ],
  },
]

export const FLOW_TEMPLATES: FlowTemplate[] = SEEDS.map((seed, index) => {
  const date = new Date(Date.now() - (index * 3 + 1) * 24 * 3600 * 1000)
  return {
    id: `FLOW${String(index + 1).padStart(3, '0')}`,
    name: seed.name,
    biz_type: seed.biz_type,
    status: seed.status,
    updated_at: toDateTimeString(date),
    owner: seed.owner,
    remark: seed.remark,
    nodes: seed.nodes,
  }
})

export function resolveFlowTemplateList(params: Recordable) {
  let list = [...FLOW_TEMPLATES]

  const keyword = String(params.filter ?? '').trim()
  if (keyword) {
    list = list.filter(item =>
      item.name.includes(keyword) || item.biz_type.includes(keyword) || item.owner.includes(keyword),
    )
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

/**
 * 更新模板节点
 *
 * 只支持改「审批人」和「生效条件」——这两项是业务方最常调的。
 * 增删节点属于结构变更，真实系统里要走版本管理，这里不做。
 */
export function updateFlowTemplate(params: Recordable) {
  const id = String(params.id ?? '')
  const nodes = Array.isArray(params.nodes) ? params.nodes : null
  const template = FLOW_TEMPLATES.find(item => item.id === id)

  if (!template || !nodes)
    return false

  template.nodes = nodes.map((node: Recordable, index: number) => ({
    name: String(node.name ?? template.nodes[index]?.name ?? ''),
    approver: String(node.approver ?? ''),
    condition: node.condition ? String(node.condition) : undefined,
  }))
  template.updated_at = toDateTimeString(new Date())

  return true
}
