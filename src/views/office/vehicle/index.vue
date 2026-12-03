<script setup lang="ts">
import { NaPage } from '@/components/NaPage'
import { SpQueryGrid } from '@/components/SpQueryGrid'
import { useListPage } from '@/hooks/list'
import { useRecordActions } from '@/hooks/list/useRecordActions'
import { document } from '@/service/api/office'

/**
 * 用车申请
 *
 * 行政事务里最高频的一张单子。时间段合成一列显示「11-30 14:00 ~ 18:00」，
 * 比拆成开始/结束两列省地方，也更符合看单子的习惯。
 */
function createQueryModel() {
  return {
    format: 'atlas/office/vehicle/list',
    filter: null as string | null,
    status: null as string | null,
  }
}

type QueryModel = ReturnType<typeof createQueryModel> & Service.SearchCondition

const { operateColumn, RecordFormHost, openCreate, canAdd } = useRecordActions({
  format: 'atlas/office/vehicle/list',
  refresh: () => tableRef.value?.refresh(),
  nameFields: ['reason'],
  rows: () => tableRef.value?.getData?.() ?? [],
  width: 880,
})

const { tableRef, pageLoading, queryModel, gridOptions, handleExportOrPrint, hasPermExport } = useListPage<QueryModel>({
  api: { search: document.vehicleSearch },
  createQueryModel,
  columns: [
    { field: 'apply_no', title: '申请单号', width: 150 },
    { field: 'applicant', title: '申请人', width: 85, align: 'center' },
    { field: 'reason', title: '用车事由', minWidth: 150 },
    { field: 'destination', title: '目的地', minWidth: 150 },
    { field: 'period', title: '用车时间', width: 200 },
    { field: 'passengers', title: '人数', width: 65, align: 'center' },
    { field: 'vehicle', title: '车辆', width: 110, align: 'center' },
    { field: 'status', title: '状态', width: 90, align: 'center', slots: { default: 'status' } },
    operateColumn,
  ],
})

const STATUS_OPTIONS = ['待审批', '已派车', '已完成', '已驳回'].map(item => ({ label: item, value: item }))

function statusTag(status: string) {
  if (status === '已驳回')
    return 'error'
  if (status === '已派车')
    return 'success'
  if (status === '已完成')
    return 'default'
  return 'warning'
}
</script>

<script lang="ts">
export default { name: 'OfficeVehicle' }
</script>

<template>
  <NaPage :loading="pageLoading">
    <n-flex>
      <n-card :bordered="false">
        <SpQueryGrid :table-ref="tableRef" :show-fold="false">
          <n-gi span="3">
            <n-input v-model:value="queryModel.filter" placeholder="事由 / 目的地 / 申请人" clearable />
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
              申请用车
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

<style scoped lang="less">
.period {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--atlas-text-secondary);
}
</style>
