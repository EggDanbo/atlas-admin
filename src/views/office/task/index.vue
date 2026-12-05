<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { VueDraggable } from 'vue-draggable-plus'
import { NaPage } from '@/components/NaPage'
import { document } from '@/service/api/office'
import toast from '@/utils/toast'

/**
 * 任务分派
 *
 * 看板视图，四列对应四种状态，卡片可以拖着换列。
 * 拖完只改前端状态（mock 不持久化），但交互体感是完整的。
 */
const loading = ref(false)

interface BoardColumn {
  status: string
  tone: string
  items: Recordable[]
}

const board = ref<BoardColumn[]>([
  { status: '待开始', tone: '#8A8F99', items: [] },
  { status: '进行中', tone: '#2BA8E8', items: [] },
  { status: '待验收', tone: '#E9A020', items: [] },
  { status: '已完成', tone: '#22B99A', items: [] },
])

const keyword = ref('')
const total = computed(() => board.value.reduce((sum, column) => sum + column.items.length, 0))

const PRIORITY_TONE: Recordable = {
  高: 'error',
  中: 'warning',
  低: 'default',
}

function priorityType(priority: string) {
  return PRIORITY_TONE[priority] ?? 'default'
}

/** 截止日期只显示月-日，逾期未完成标红 */
function dueText(date: string) {
  return String(date ?? '').slice(5, 10)
}

function isOverdue(item: Recordable) {
  if (item.status === '已完成')
    return false
  const due = new Date(String(item.due_date ?? '').replace(' ', 'T')).getTime()
  return Number.isFinite(due) && due < Date.now()
}

async function load() {
  loading.value = true
  try {
    const { isSuccess, data } = await document.taskList({ filter: keyword.value || undefined })
    const list: Recordable[] = isSuccess ? ((data as any)?.list ?? []) : []

    for (const column of board.value)
      column.items = list.filter(item => item.status === column.status)
  }
  catch {
    toast.error('任务加载失败')
  }
  finally {
    loading.value = false
  }
}

/** 拖拽结束：以列的状态为准回写，同时给出反馈 */
function onDrop(column: BoardColumn) {
  for (const item of column.items)
    item.status = column.status

  toast.success(`已移动到「${column.status}」`)
}

let timer: number | undefined
watch(keyword, () => {
  window.clearTimeout(timer)
  timer = window.setTimeout(load, 300)
})

onMounted(load)
onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<script lang="ts">
export default { name: 'OfficeTask' }
</script>

<template>
  <NaPage :loading="loading">
    <div class="task-head">
      <div class="task-head__title">
        任务看板
        <span class="task-head__count">共 {{ total }} 项</span>
      </div>
      <n-input v-model:value="keyword" placeholder="搜索任务或负责人" clearable style="width: 260px">
        <template #prefix>
          <Icon icon="ant-design:search-outlined" />
        </template>
      </n-input>
    </div>

    <div class="board">
      <div v-for="column in board" :key="column.status" class="board__col">
        <div class="board__head">
          <span class="board__dot" :style="{ background: column.tone }" />
          {{ column.status }}
          <span class="board__num">{{ column.items.length }}</span>
        </div>

        <VueDraggable
          v-model="column.items"
          :animation="180"
          group="tasks"
          class="board__list"
          ghost-class="is-ghost"
          @end="onDrop(column)"
        >
          <div v-for="item in column.items" :key="item.id" class="task-card">
            <div class="task-card__title">
              {{ item.title }}
            </div>

            <div class="task-card__meta">
              <n-tag size="tiny" :bordered="false" :type="priorityType(item.priority)">
                {{ item.priority }}
              </n-tag>
              <span class="task-card__due" :class="{ 'is-overdue': isOverdue(item) }">
                <Icon icon="ant-design:clock-circle-outlined" />
                {{ dueText(item.due_date) }}
              </span>
            </div>

            <div class="task-card__foot">
              <span class="task-card__owner">
                <Icon icon="ant-design:user-outlined" />
                {{ item.assignee }}
              </span>
              <n-progress
                type="line"
                :percentage="Number(item.progress ?? 0)"
                :height="3"
                :show-indicator="false"
                :color="column.tone"
                class="task-card__progress"
              />
            </div>
          </div>
        </VueDraggable>
      </div>
    </div>
  </NaPage>
</template>

<style scoped lang="less">
.task-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;

  &__title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
    color: var(--atlas-text);
  }

  &__count {
    font-size: 12px;
    font-weight: 400;
    color: var(--atlas-text-tertiary);
  }
}

.board {
  display: grid;
  gap: 12px;
  align-items: start;
  grid-template-columns: repeat(4, minmax(0, 1fr));

  &__col {
    display: flex;
    flex-direction: column;
    min-height: 420px;
    padding: 10px;
    border-radius: var(--atlas-radius-md);
    background: var(--atlas-surface-sunken, #f7f8fa);
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 2px 4px 10px;
    font-size: 13px;
    font-weight: 500;
    color: var(--atlas-text);
  }

  &__dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }

  &__num {
    margin-left: auto;
    font-size: 12px;
    font-weight: 400;
    color: var(--atlas-text-tertiary);
  }

  &__list {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 8px;
    min-height: 60px;
  }
}

.task-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border: 1px solid var(--atlas-border);
  border-radius: var(--atlas-radius-sm);
  background: var(--atlas-canvas);
  cursor: grab;
  transition: box-shadow 0.15s ease;

  &:active {
    cursor: grabbing;
  }

  &:hover {
    box-shadow: 0 2px 10px rgb(0 0 0 / 8%);
  }

  &__title {
    font-size: 13px;
    line-height: 1.5;
    color: var(--atlas-text);
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__due {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 11px;
    color: var(--atlas-text-tertiary);

    &.is-overdue {
      color: var(--atlas-danger, #d03050);
    }
  }

  &__foot {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__owner {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
    font-size: 11px;
    color: var(--atlas-text-secondary);
  }

  &__progress {
    flex: 1;
  }
}

.is-ghost {
  opacity: 0.4;
  border-style: dashed;
}

@media (max-width: 1200px) {
  .board {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
