<script setup lang="ts">
import { NaPage } from '@/components/NaPage'
import { SpQueryGrid } from '@/components/SpQueryGrid'
import { useListPage } from '@/hooks/list'
import { useRecordActions } from '@/hooks/list/useRecordActions'
import { document } from '@/service/api/office'

/**
 * 收文管理
 *
 * 登记 → 拟办 → 批办 → 承办 → 归档。
 * 来文单位放在最前面：收文第一时间要看的是「谁发来的」和「急不急」。
 */
function createQueryModel() {
  return {
    format: 'atlas/office/receive/list',
    filter: null as string | null,
    status: null as string | null,
  }
}

type QueryModel = ReturnType<typeof createQueryModel> & Service.SearchCondition

const { operateColumn, RecordFormHost, openCreate, canAdd } = useRecordActions({
  format: 'atlas/office/receive/list',
  refresh: () => tableRef.value?.refresh(),
  nameFields: ['title'],
  rows: () => tableRef.value?.getData?.() ?? [],
  width: 900,
})

const { tableRef, pageLoading, queryModel, gridOptions, handleExportOrPrint, hasPermExport } = useListPage<QueryModel>({
  api: { search: document.receiveSearch },
  createQueryModel,
  columns: [
    { field: 'doc_no', title: '收文号', width: 145 },
    { field: 'from_unit', title: '来文单位', width: 175 },
    { field: 'title', title: '标题', minWidth: 230 },
    { field: 'secret_level', title: '密级', width: 85, align: 'center', slots: { default: 'secret' } },
    { field: 'urgency', title: '紧急程度', width: 95, align: 'center', slots: { default: 'urgency' } },
    { field: 'receive_date', title: '收文日期', width: 150 },
    { field: 'handler', title: '承办人', width: 90, align: 'center' },
    { field: 'status', title: '状态', width: 95, align: 'center', slots: { default: 'status' } },
    operateColumn,
  ],
})

const STATUS_OPTIONS = ['待拟办', '待批办', '承办中', '已归档'].map(item => ({
  label: item,
  value: item,
}))

function secretTag(level: string) {
  if (level === '机密')
    return 'error'
  if (level === '秘密')
    return 'warning'
  if (level === '内部')
    return 'info'
  return 'default'
}

function urgencyTag(level: string) {
  if (level === '特急')
    return 'error'
  if (level === '急件')
    return 'warning'
  return 'default'
}

function statusTag(status: string) {
  if (status === '已归档')
    return 'default'
  if (status === '承办中')
    return 'success'
  if (status === '待批办')
    return 'info'
  return 'warning'
}
</script>

<script lang="ts">
export default { name: 'OfficeReceive' }
</script>

<template>
  <NaPage :loading="pageLoading">
    <n-flex>
      <n-card :bordered="false">
        <SpQueryGrid :table-ref="tableRef" :show-fold="false">
          <n-gi span="3">
            <n-input v-model:value="queryModel.filter" placeholder="收文号 / 来文单位 / 标题" clearable />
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
              登记收文
            </n-button>
            <n-button :disabled="!hasPermExport" @click="handleExportOrPrint('excel', [])">
              导出
            </n-button>
          </template>

          <template #secret="{ row }">
            <n-tag size="small" :bordered="false" :type="secretTag(row?.secret_level)">
              {{ row?.secret_level }}
            </n-tag>
          </template>

          <template #urgency="{ row }">
            <n-tag v-if="row?.urgency !== '普通'" size="small" :bordered="false" :type="urgencyTag(row?.urgency)">
              {{ row?.urgency }}
            </n-tag>
            <span v-else class="text-muted">普通</span>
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
.text-muted {
  color: var(--atlas-text-tertiary);
}
</style>
