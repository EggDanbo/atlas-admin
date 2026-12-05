<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { NaPage } from '@/components/NaPage'
import { document } from '@/service/api/office'
import toast from '@/utils/toast'

/**
 * 日程安排
 *
 * 左边月历、右边当日清单。月历每格最多显示两条，多的折成「+N」——
 * OA 日程的价值在于「这个月哪几天有安排」，细节点开再看。
 */
const loading = ref(false)
const schedules = ref<Recordable[]>([])
const cursor = ref(startOfMonth(new Date()))
const selected = ref(formatDate(new Date()))

function startOfMonth(date: Date) {
  const next = new Date(date)
  next.setDate(1)
  next.setHours(0, 0, 0, 0)
  return next
}

function formatDate(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const monthLabel = computed(() => `${cursor.value.getFullYear()} 年 ${cursor.value.getMonth() + 1} 月`)

/** 42 个格子：前面补上月末尾，后面补下月开头，保证 6 行整齐 */
const cells = computed(() => {
  const first = new Date(cursor.value)
  const weekday = first.getDay()
  const start = new Date(first)
  start.setDate(start.getDate() - weekday)

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const key = formatDate(date)
    return {
      key,
      day: date.getDate(),
      inMonth: date.getMonth() === cursor.value.getMonth(),
      isToday: key === formatDate(new Date()),
      items: schedules.value.filter(item => String(item.start_time).startsWith(key)),
    }
  })
})

const selectedItems = computed(() =>
  schedules.value
    .filter(item => String(item.start_time).startsWith(selected.value))
    .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time))),
)

const TYPE_TONE: Recordable = {
  会议: '#2BA8E8',
  出差: '#8B6BE8',
  培训: '#22B99A',
  其他: '#E9A020',
}

function tone(type: string) {
  return TYPE_TONE[type] ?? '#5B6B85'
}

function clock(value: string) {
  return String(value ?? '').slice(11, 16)
}

function shiftMonth(step: number) {
  const next = new Date(cursor.value)
  next.setMonth(next.getMonth() + step)
  cursor.value = startOfMonth(next)
  load()
}

function goToday() {
  cursor.value = startOfMonth(new Date())
  selected.value = formatDate(new Date())
  load()
}

function pickCell(cell: Recordable) {
  selected.value = cell.key
  // 点到非本月的格子时，顺手把视图翻过去
  if (!cell.inMonth) {
    const [y, m] = String(cell.key).split('-')
    cursor.value = startOfMonth(new Date(Number(y), Number(m) - 1, 1))
    load()
  }
}

async function load() {
  loading.value = true
  try {
    const month = `${cursor.value.getFullYear()}-${String(cursor.value.getMonth() + 1).padStart(2, '0')}`
    const { isSuccess, data } = await document.scheduleList({ month })
    if (isSuccess)
      schedules.value = (data as any)?.list ?? []
  }
  catch {
    toast.error('日程加载失败')
  }
  finally {
    loading.value = false
  }
}

onMounted(load)

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']
</script>

<script lang="ts">
export default { name: 'OfficeSchedule' }
</script>

<template>
  <NaPage :loading="loading">
    <div class="sched">
      <!-- 左：月历 -->
      <n-card :bordered="false" class="sched__calendar">
        <div class="cal-head">
          <div class="cal-head__month">
            {{ monthLabel }}
          </div>
          <n-space :size="6">
            <n-button size="small" quaternary @click="shiftMonth(-1)">
              <template #icon>
                <Icon icon="ant-design:left-outlined" />
              </template>
            </n-button>
            <n-button size="small" quaternary @click="goToday">
              今天
            </n-button>
            <n-button size="small" quaternary @click="shiftMonth(1)">
              <template #icon>
                <Icon icon="ant-design:right-outlined" />
              </template>
            </n-button>
          </n-space>
        </div>

        <div class="cal-grid">
          <div v-for="week in WEEKDAYS" :key="week" class="cal-weekday">
            {{ week }}
          </div>

          <div
            v-for="cell in cells"
            :key="cell.key"
            class="cal-cell"
            :class="{
              'is-out': !cell.inMonth,
              'is-today': cell.isToday,
              'is-active': cell.key === selected,
            }"
            @click="pickCell(cell)"
          >
            <div class="cal-cell__day">
              {{ cell.day }}
            </div>
            <div class="cal-cell__items">
              <div
                v-for="item in cell.items.slice(0, 2)"
                :key="item.id"
                class="cal-item"
                :style="{ background: tone(item.type) }"
                :title="item.title"
              >
                {{ clock(item.start_time) }} {{ item.title }}
              </div>
              <div v-if="cell.items.length > 2" class="cal-more">
                +{{ cell.items.length - 2 }}
              </div>
            </div>
          </div>
        </div>
      </n-card>

      <!-- 右：当日安排 -->
      <n-card :bordered="false" class="sched__day">
        <div class="day-head">
          <span>{{ selected }}</span>
          <n-tag size="small" :bordered="false" type="info">
            {{ selectedItems.length }} 项安排
          </n-tag>
        </div>

        <n-empty v-if="!selectedItems.length" description="这天没有安排" class="day-empty" />

        <div v-else class="day-list">
          <div v-for="item in selectedItems" :key="item.id" class="day-item">
            <div class="day-item__time">
              {{ clock(item.start_time) }}
              <i />
              {{ clock(item.end_time) }}
            </div>
            <div class="day-item__main">
              <div class="day-item__title">
                <n-tag size="tiny" :bordered="false" :color="{ color: tone(item.type), textColor: '#fff' }">
                  {{ item.type }}
                </n-tag>
                {{ item.title }}
              </div>
              <div class="day-item__meta">
                <span>{{ item.location }}</span>
                <span class="dot" />
                <span>{{ item.owner }}</span>
                <span class="dot" />
                <span>{{ item.attendees }}</span>
              </div>
            </div>
          </div>
        </div>
      </n-card>
    </div>
  </NaPage>
</template>

<style scoped lang="less">
.sched {
  display: grid;
  gap: 12px;
  height: 100%;
  grid-template-columns: minmax(0, 1fr) 340px;

  &__calendar {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  &__day {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
}

.cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;

  &__month {
    font-size: 16px;
    font-weight: 600;
    color: var(--atlas-text);
  }
}

.cal-grid {
  display: grid;
  flex: 1;
  gap: 1px;
  min-height: 0;
  border-top: 1px solid var(--atlas-border);
  border-left: 1px solid var(--atlas-border);
  background: var(--atlas-border);
  grid-template-columns: repeat(7, minmax(0, 1fr));
  grid-auto-rows: minmax(84px, 1fr);
}

.cal-weekday {
  display: grid;
  padding: 6px 0;
  font-size: 12px;
  color: var(--atlas-text-tertiary);
  background: var(--atlas-surface-sunken, #fafafa);
  place-items: center;
}

.cal-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 6px;
  background: var(--atlas-canvas);
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: var(--atlas-surface-soft);
  }

  &__day {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--atlas-text-secondary);
  }

  &__items {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  &.is-out {
    opacity: 0.42;
  }

  &.is-today &__day {
    display: inline-grid;
    width: 20px;
    height: 20px;
    margin-bottom: 2px;
    border-radius: 50%;
    color: #fff;
    background: var(--atlas-brand);
    place-items: center;
  }

  &.is-active {
    background: color-mix(in srgb, var(--atlas-brand) 8%, transparent);
    box-shadow: inset 0 0 0 1px var(--atlas-brand);
  }
}

.cal-item {
  overflow: hidden;
  padding: 1px 4px;
  border-radius: 3px;
  font-size: 11px;
  line-height: 1.5;
  color: #fff;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cal-more {
  padding-left: 4px;
  font-size: 11px;
  color: var(--atlas-text-tertiary);
}

.day-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--atlas-text);
  border-bottom: 1px solid var(--atlas-border);
}

.day-empty {
  margin-top: 40px;
}

.day-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: auto;
}

.day-item {
  display: flex;
  gap: 10px;
  padding: 10px;
  border: 1px solid var(--atlas-border);
  border-radius: var(--atlas-radius-sm);

  &__time {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 44px;
    flex-shrink: 0;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--atlas-text-secondary);

    i {
      width: 1px;
      height: 10px;
      margin: 2px 0;
      background: var(--atlas-border);
    }
  }

  &__main {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 500;
    color: var(--atlas-text);
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    color: var(--atlas-text-tertiary);
  }
}

.dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--atlas-text-quaternary, #ccc);
}

@media (max-width: 1200px) {
  .sched {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
