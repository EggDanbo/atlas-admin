<script setup lang="ts">
import { NaPage } from '@/components/NaPage'
import { SpQueryGrid } from '@/components/SpQueryGrid'
import { useListPage } from '@/hooks/list'
import { useRecordActions } from '@/hooks/list/useRecordActions'
import { announcement } from '@/service/api/office'
import ReadStats from './ReadStats.vue'

/**
 * 公告通知
 *
 * OA 的「协同」入口：公司公告、通知、制度发布。
 * 重点关注已读情况 —— 发了没人看等于没发，所以列表里把「已读/应读」摆在明面上。
 */
function createQueryModel() {
  return {
    format: 'atlas/office/announcement/list',
    filter: null as string | null,
    type: null as string | null,
  }
}

type QueryModel = ReturnType<typeof createQueryModel> & Service.SearchCondition

/** 点「已读/应读」看谁读了、谁没读 */
const statsVisible = ref(false)
const statsRow = ref<Recordable>({})

function openStats(row: Recordable) {
  statsRow.value = row
  statsVisible.value = true
}

const { operateColumn, RecordFormHost, openCreate, canAdd } = useRecordActions({
  format: 'atlas/office/announcement/list',
  refresh: () => tableRef.value?.refresh(),
  nameFields: ['title'],
  rows: () => tableRef.value?.getData?.() ?? [],
  width: 880,
})

const { tableRef, pageLoading, queryModel, gridOptions, handleExportOrPrint, hasPermExport } = useListPage<QueryModel>({
  api: { search: announcement.listSearch },
  createQueryModel,
  columns: [
    { field: 'title', title: '标题', minWidth: 260 },
    { field: 'type', title: '类型', width: 100, align: 'center', slots: { default: 'type' } },
    { field: 'publisher', title: '发布人', width: 100, align: 'center' },
    { field: 'publish_time', title: '发布时间', width: 160 },
    {
      field: 'read_count',
      title: '已读 / 应读',
      width: 130,
      align: 'center',
      slots: { default: 'read' },
    },
    { field: 'status', title: '状态', width: 90, align: 'center', slots: { default: 'status' } },
    { field: 'is_top', title: '置顶', width: 70, align: 'center', slots: { default: 'top' } },
    operateColumn,
  ],
})

const TYPE_OPTIONS = [
  { label: '公告', value: '公告' },
  { label: '通知', value: '通知' },
  { label: '制度', value: '制度' },
]

function typeTag(type: string) {
  if (type === '制度')
    return 'warning'
  if (type === '通知')
    return 'info'
  return 'success'
}

function statusTag(status: string) {
  return status === '已发布' ? 'success' : 'default'
}

/** 已读率，给进度条上色：八成以上算正常 */
function readRate(row: Recordable) {
  const total = Number(row.total_count ?? 0)
  const read = Number(row.read_count ?? 0)
  if (!total)
    return 0
  return Math.min(100, Math.round((read / total) * 100))
}

function rateColor(rate: number) {
  if (rate >= 80)
    return '#22B99A'
  if (rate >= 40)
    return '#E9A020'
  return '#D03050'
}
</script>

<script lang="ts">
export default { name: 'OfficeAnnouncement' }
</script>

<template>
  <NaPage :loading="pageLoading">
    <n-flex>
      <n-card :bordered="false">
        <SpQueryGrid :table-ref="tableRef" :show-fold="false">
          <n-gi span="3">
            <n-input
              v-model:value="queryModel.filter"
              placeholder="标题 / 发布人"
              clearable
            />
          </n-gi>
          <n-gi span="2">
            <n-select
              v-model:value="queryModel.type"
              :options="TYPE_OPTIONS"
              placeholder="类型"
              clearable
            />
          </n-gi>
        </SpQueryGrid>
      </n-card>

      <n-card :bordered="false" class="h-full">
        <SpTable ref="tableRef" v-bind="gridOptions">
          <template #toolbarLeftBtn>
            <n-button type="primary" :disabled="!canAdd" @click="openCreate">
              发布公告
            </n-button>
            <n-button :disabled="!hasPermExport" @click="handleExportOrPrint('excel', [])">
              导出
            </n-button>
          </template>

          <template #type="{ row }">
            <n-tag size="small" :bordered="false" :type="typeTag(row?.type)">
              {{ row?.type }}
            </n-tag>
          </template>

          <template #read="{ row }">
            <div class="read-cell" title="点击查看谁读了、谁没读" @click="openStats(row)">
              <span class="read-cell__text">{{ row?.read_count }}/{{ row?.total_count }}</span>
              <n-progress
                type="line"
                :percentage="readRate(row)"
                :height="4"
                :show-indicator="false"
                :color="rateColor(readRate(row))"
              />
            </div>
          </template>

          <template #status="{ row }">
            <n-tag size="small" :bordered="false" :type="statusTag(row?.status)">
              {{ row?.status }}
            </n-tag>
          </template>

          <template #top="{ row }">
            <n-tag v-if="row?.is_top === '是'" size="tiny" type="error" :bordered="false">
              置顶
            </n-tag>
            <span v-else class="top-none">—</span>
          </template>
        </SpTable>
      </n-card>
    </n-flex>

    <RecordFormHost />

    <!-- 阅读情况：谁读了、谁没读 -->
    <ReadStats v-model:show="statsVisible" :row="statsRow" />
  </NaPage>
</template>

<style scoped lang="less">
.read-cell {
  display: flex;
  flex-direction: column;
  cursor: pointer;
  gap: 4px;
  padding: 2px 0;

  &__bar {
    display: block;
    height: 4px;
    max-width: 100%;
    border-radius: 2px;
    transition: width 0.3s ease;
  }

  &__text {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--atlas-text-secondary);
  }
}

.top-none {
  color: var(--atlas-text-quaternary, #c8c8c8);
}
</style>
