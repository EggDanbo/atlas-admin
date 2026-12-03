<script setup lang="ts">
import { NaPage } from '@/components/NaPage'
import { SpQueryGrid } from '@/components/SpQueryGrid'
import { useListPage } from '@/hooks/list'
import { useRecordActions } from '@/hooks/list/useRecordActions'
import { document } from '@/service/api/office'

/**
 * 办公用品领用
 *
 * 数量 + 单位单独成列，别合成「10 包」这种字符串 —— 导出到 Excel 后还能求和。
 */
function createQueryModel() {
  return {
    format: 'atlas/office/supplies/list',
    filter: null as string | null,
    status: null as string | null,
  }
}

type QueryModel = ReturnType<typeof createQueryModel> & Service.SearchCondition

const { operateColumn, RecordFormHost, openCreate, canAdd } = useRecordActions({
  format: 'atlas/office/supplies/list',
  refresh: () => tableRef.value?.refresh(),
  nameFields: ['item_name'],
  rows: () => tableRef.value?.getData?.() ?? [],
  width: 860,
})

const { tableRef, pageLoading, queryModel, gridOptions, handleExportOrPrint, hasPermExport } = useListPage<QueryModel>({
  api: { search: document.suppliesSearch },
  createQueryModel,
  columns: [
    { field: 'apply_no', title: '领用单号', width: 150 },
    { field: 'applicant', title: '申请人', width: 85, align: 'center' },
    { field: 'dept_name', title: '领用部门', width: 125 },
    { field: 'item_name', title: '物品名称', minWidth: 180 },
    { field: 'quantity', title: '数量', width: 70, align: 'right' },
    { field: 'unit', title: '单位', width: 65, align: 'center' },
    { field: 'purpose', title: '用途', minWidth: 130 },
    { field: 'apply_date', title: '领用日期', width: 150 },
    { field: 'status', title: '状态', width: 90, align: 'center', slots: { default: 'status' } },
    operateColumn,
  ],
})

const STATUS_OPTIONS = ['待审批', '已发放', '已驳回'].map(item => ({ label: item, value: item }))

function statusTag(status: string) {
  if (status === '已驳回')
    return 'error'
  if (status === '已发放')
    return 'success'
  return 'warning'
}
</script>

<script lang="ts">
export default { name: 'OfficeSupplies' }
</script>

<template>
  <NaPage :loading="pageLoading">
    <n-flex>
      <n-card :bordered="false">
        <SpQueryGrid :table-ref="tableRef" :show-fold="false">
          <n-gi span="3">
            <n-input v-model:value="queryModel.filter" placeholder="物品 / 申请人 / 用途" clearable />
          </n-gi>
          <n-gi span="2">
            <n-select v-model:value="queryModel.status" :options="STATUS_OPTIONS" placeholder="状态" clearable />
          </n-gi>
        </SpQueryGrid>
      </n-card>

      <n-card :bordered="false" class="h-full">
        <SpTable ref="tableRef" v-bind="gridOptions">
          <template #toolbarLeftBtn>
            <n-button type="primary" :disabled="!canAdd" @click="openCreate">
              领用申请
            </n-button>
            <n-button :disabled="!hasPermExport" @click="handleExportOrPrint('excel', [])">
              导出
            </n-button>
          </template>

          <template #status="{ row }">
            <n-tag size="small" :bordered="false" :type="statusTag(row?.status)">
              {{ row?.status }}
            </n-tag>
          </template>
        </SpTable>
      </n-card>
    </n-flex>

    <RecordFormHost />
  </NaPage>
</template>
