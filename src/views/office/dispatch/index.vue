<script setup lang="ts">
import { NaPage } from '@/components/NaPage'
import { SpQueryGrid } from '@/components/SpQueryGrid'
import { useListPage } from '@/hooks/list'
import { useRecordActions } from '@/hooks/list/useRecordActions'
import { document } from '@/service/api/office'
import RedHeaderDoc from '@/views/office/components/RedHeaderDoc.vue'

/**
 * 发文管理
 *
 * 拟稿 → 核稿 → 签发 → 分发 → 归档。列表把「密级」「紧急程度」摆在前面，
 * 公文最怕的就是该保密的没标、该急的压在手里。
 */
function createQueryModel() {
  return {
    format: 'atlas/office/dispatch/list',
    filter: null as string | null,
    status: null as string | null,
  }
}

type QueryModel = ReturnType<typeof createQueryModel> & Service.SearchCondition

/** 红头预览：列表数据本身带正文，不用再请求一次 */
const previewVisible = ref(false)
const previewDoc = ref<Recordable>({})

function openPreview(row: Recordable) {
  previewDoc.value = row
  previewVisible.value = true
}

const { operateColumn, RecordFormHost, openCreate, canAdd } = useRecordActions({
  format: 'atlas/office/dispatch/list',
  refresh: () => tableRef.value?.refresh(),
  nameFields: ['title'],
  rows: () => tableRef.value?.getData?.() ?? [],
  width: 900,
})

const { tableRef, pageLoading, queryModel, gridOptions, handleExportOrPrint, hasPermExport } = useListPage<QueryModel>({
  api: { search: document.dispatchSearch },
  createQueryModel,
  columns: [
    { field: 'doc_no', title: '文号', width: 170 },
    { field: 'title', title: '标题', minWidth: 240 },
    { field: 'secret_level', title: '密级', width: 90, align: 'center', slots: { default: 'secret' } },
    { field: 'urgency', title: '紧急程度', width: 95, align: 'center', slots: { default: 'urgency' } },
    { field: 'drafter', title: '拟稿人', width: 90, align: 'center' },
    { field: 'draft_date', title: '拟稿日期', width: 150 },
    { field: 'status', title: '状态', width: 100, align: 'center', slots: { default: 'status' } },
    { field: 'preview', title: '红头', width: 76, align: 'center', slots: { default: 'preview' } },
    operateColumn,
  ],
})

const STATUS_OPTIONS = ['拟稿', '核稿中', '待签发', '已签发', '已分发', '已归档'].map(item => ({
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
  if (status === '已分发' || status === '已签发')
    return 'success'
  if (status === '待签发')
    return 'info'
  return 'warning'
}
</script>

<script lang="ts">
export default { name: 'OfficeDispatch' }
</script>

<template>
  <NaPage :loading="pageLoading">
    <n-flex>
      <n-card :bordered="false">
        <SpQueryGrid :table-ref="tableRef" :show-fold="false">
          <n-gi span="3">
            <n-input v-model:value="queryModel.filter" placeholder="文号 / 标题 / 拟稿人" clearable />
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
              新建发文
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

          <template #preview="{ row }">
            <n-button text type="primary" size="tiny" @click="openPreview(row)">
              预览
            </n-button>
          </template>
        </SpTable>
      </n-card>
    </n-flex>

    <RecordFormHost />

    <!-- 红头文件预览 -->
    <n-modal v-model:show="previewVisible" preset="card" class="red-doc-modal" title="红头文件预览">
      <div class="red-doc-scroll">
        <RedHeaderDoc :doc="previewDoc" />
      </div>
    </n-modal>
  </NaPage>
</template>

<style scoped lang="less">
.red-doc-modal {
  width: 880px;
  max-width: 94vw;
}

.red-doc-scroll {
  max-height: 68vh;
  overflow: auto;
  background: var(--atlas-surface-sunken, #f5f5f5);
  padding: 12px 0;

  // A4 版心在弹窗里偏大，等比缩一点才能一屏看完
  :deep(.red-doc) {
    transform: scale(0.86);
    transform-origin: top center;
    margin-bottom: -56px;
  }
}

.text-muted {
  color: var(--atlas-text-tertiary);
}
</style>
