<script setup lang="ts">
import { NaPage } from '@/components/NaPage'
import { SpQueryGrid } from '@/components/SpQueryGrid'
import { useListPage } from '@/hooks/list'
import { useRecordActions } from '@/hooks/list/useRecordActions'
import { document } from '@/service/api/office'

/**
 * 会议室预定
 *
 * 冲突检测是这类系统的核心，但演示项目里先把「谁在什么时候占了哪间」讲清楚：
 * 会议室、时间段、参会人数三个字段放前面。
 */
function createQueryModel() {
  return {
    format: 'atlas/office/meeting/list',
    filter: null as string | null,
    status: null as string | null,
  }
}

type QueryModel = ReturnType<typeof createQueryModel> & Service.SearchCondition

const { operateColumn, RecordFormHost, openCreate, canAdd } = useRecordActions({
  format: 'atlas/office/meeting/list',
  refresh: () => tableRef.value?.refresh(),
  nameFields: ['subject'],
  rows: () => tableRef.value?.getData?.() ?? [],
  width: 880,
})

const { tableRef, pageLoading, queryModel, gridOptions, handleExportOrPrint, hasPermExport } = useListPage<QueryModel>({
  api: { search: document.meetingSearch },
  createQueryModel,
  columns: [
    { field: 'booking_no', title: '预定单号', width: 150 },
    { field: 'room', title: '会议室', width: 165 },
    { field: 'subject', title: '会议主题', minWidth: 180 },
    { field: 'period', title: '使用时间', width: 200 },
    { field: 'attendees', title: '人数', width: 65, align: 'center', slots: { default: 'attendees' } },
    { field: 'booker', title: '预定人', width: 85, align: 'center' },
    { field: 'status', title: '状态', width: 90, align: 'center', slots: { default: 'status' } },
    operateColumn,
  ],
})

const STATUS_OPTIONS = ['待审核', '已预定', '已结束', '已取消'].map(item => ({ label: item, value: item }))

function statusTag(status: string) {
  if (status === '已取消')
    return 'error'
  if (status === '已预定')
    return 'success'
  if (status === '已结束')
    return 'default'
  return 'warning'
}

/** 会议室名里带人数，超出容量时给个提示色 */
function isOverbooked(row: Recordable) {
  const match = String(row?.room ?? '').match(/(\d+)\s*人/)
  if (!match)
    return false
  return Number(row?.attendees ?? 0) > Number(match[1])
}
</script>

<script lang="ts">
export default { name: 'OfficeMeeting' }
</script>

<template>
  <NaPage :loading="pageLoading">
    <n-flex>
      <n-card :bordered="false">
        <SpQueryGrid :table-ref="tableRef" :show-fold="false">
          <n-gi span="3">
            <n-input v-model:value="queryModel.filter" placeholder="会议主题 / 会议室 / 预定人" clearable />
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
              预定会议室
            </n-button>
            <n-button :disabled="!hasPermExport" @click="handleExportOrPrint('excel', [])">
              导出
            </n-button>
          </template>

          <template #attendees="{ row }">
            <n-tooltip v-if="isOverbooked(row)" trigger="hover">
              <template #trigger>
                <span class="over-capacity">{{ row?.attendees }}</span>
              </template>
              超出会议室容量
            </n-tooltip>
            <span v-else>{{ row?.attendees }}</span>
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

/* 参会人数超出会议室容量 */
.over-capacity {
  font-weight: 600;
  color: var(--atlas-danger, #d03050);
  text-decoration: underline dotted;
  cursor: help;
}
</style>
