<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { announcement } from '@/service/api/office'
import toast from '@/utils/toast'

/**
 * 公告阅读明细
 *
 * 已读 / 未读分两个 tab。未读的人可以直接点「催办」——
 * 公告发出去没人看等于没发，这个弹窗就是用来查「谁还没看」的。
 */
const props = defineProps<{
  row: Recordable
}>()

const visible = defineModel<boolean>('show', { default: false })

const loading = ref(false)
const tab = ref<'read' | 'unread'>('read')
const detail = ref<Recordable>({})

const readers = computed<Recordable[]>(() => detail.value.readers ?? [])
const unreaders = computed<Recordable[]>(() => detail.value.unreaders ?? [])

/** 按部门归类，催办时一般是一个部门一个部门地推 */
const unreadByDept = computed(() => {
  const map = new Map<string, Recordable[]>()
  for (const person of unreaders.value) {
    const list = map.get(person.dept_name) ?? []
    list.push(person)
    map.set(person.dept_name, list)
  }
  return [...map.entries()].map(([dept, people]) => ({ dept, people }))
})

async function load() {
  if (!props.row?.id)
    return

  loading.value = true
  tab.value = 'read'
  try {
    const { isSuccess, data } = await announcement.readers({ id: props.row.id })
    detail.value = isSuccess ? (data as Recordable) : {}
  }
  catch {
    toast.error('加载阅读明细失败')
  }
  finally {
    loading.value = false
  }
}

watch(visible, (open) => {
  if (open)
    load()
})

/** 催办：mock 环境只给反馈，真实场景会走消息推送 */
function remind(person: Recordable) {
  toast.success(`已提醒 ${person.name}`)
}

function remindDept(dept: string) {
  toast.success(`已提醒「${dept}」共 ${unreadByDept.value.find(item => item.dept === dept)?.people.length ?? 0} 人`)
}

function rateColor(rate: number) {
  if (rate >= 80)
    return '#22B99A'
  if (rate >= 40)
    return '#E9A020'
  return '#D03050'
}
</script>

<template>
  <n-modal v-model:show="visible" preset="card" class="read-modal" title="阅读情况">
    <div v-if="detail.title" class="read-summary">
      <div class="read-summary__title">
        {{ detail.title }}
      </div>
      <div class="read-summary__row">
        <div class="read-summary__rate">
          <n-progress
            type="circle"
            :percentage="detail.rate ?? 0"
            :size="58"
            :stroke-width="7"
            :color="rateColor(detail.rate ?? 0)"
          />
        </div>
        <div class="read-summary__nums">
          <div class="read-summary__num">
            <span class="is-read">{{ detail.read }}</span>
            <span class="label">已读</span>
          </div>
          <div class="read-summary__num">
            <span class="is-unread">{{ detail.unread }}</span>
            <span class="label">未读</span>
          </div>
          <div class="read-summary__num">
            <span>{{ detail.total }}</span>
            <span class="label">应读</span>
          </div>
        </div>
      </div>
      <div class="read-summary__time">
        发布于 {{ detail.publish_time }}
      </div>
    </div>

    <n-tabs v-model:value="tab" type="line" animated>
      <n-tab-pane name="read" :tab="`已读 ${readers.length}`">
        <div class="reader-list">
          <div v-for="person in readers" :key="person.id" class="reader">
            <span class="reader__name">{{ person.name }}</span>
            <span class="reader__dept">{{ person.dept_name }}</span>
            <span class="reader__time">{{ String(person.read_time).slice(5, 16) }}</span>
          </div>
          <n-empty v-if="!readers.length" description="还没有人阅读" size="small" />
        </div>
      </n-tab-pane>

      <n-tab-pane name="unread" :tab="`未读 ${unreaders.length}`">
        <div class="unread-list">
          <div v-for="group in unreadByDept" :key="group.dept" class="unread-group">
            <div class="unread-group__head">
              <span class="unread-group__dept">{{ group.dept }}</span>
              <span class="unread-group__count">{{ group.people.length }} 人未读</span>
              <n-button text type="primary" size="tiny" @click="remindDept(group.dept)">
                <template #icon>
                  <Icon icon="ant-design:notification-outlined" />
                </template>
                催办
              </n-button>
            </div>
            <div class="unread-group__people">
              <span
                v-for="person in group.people"
                :key="person.id"
                class="unread-tag"
                @click="remind(person)"
              >
                {{ person.name }}
              </span>
            </div>
          </div>
          <n-empty v-if="!unreaders.length" description="全部已读" size="small" />
        </div>
      </n-tab-pane>
    </n-tabs>
  </n-modal>
</template>

<style scoped lang="less">
.read-modal {
  width: 560px;
  max-width: 94vw;
}

.read-summary {
  padding: 12px;
  margin-bottom: 8px;
  border-radius: var(--atlas-radius-md);
  background: var(--atlas-surface-sunken, #f7f8fa);

  &__title {
    margin-bottom: 10px;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
    color: var(--atlas-text);
  }

  &__row {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  &__nums {
    display: flex;
    gap: 22px;
  }

  &__num {
    display: flex;
    flex-direction: column;
    gap: 2px;

    span:first-child {
      font-size: 22px;
      font-weight: 600;
      line-height: 1.1;
      font-variant-numeric: tabular-nums;
      color: var(--atlas-text);
    }

    .is-read {
      color: #22b99a;
    }

    .is-unread {
      color: #d03050;
    }

    .label {
      font-size: 11px;
      color: var(--atlas-text-tertiary);
    }
  }

  &__time {
    margin-top: 8px;
    font-size: 11px;
    color: var(--atlas-text-quaternary, #b5b5b5);
  }
}

.reader-list {
  max-height: 300px;
  overflow: auto;
}

.reader {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 4px;
  font-size: 13px;
  border-bottom: 1px dashed var(--atlas-border);

  &__name {
    width: 64px;
    color: var(--atlas-text);
  }

  &__dept {
    flex: 1;
    font-size: 12px;
    color: var(--atlas-text-tertiary);
  }

  &__time {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: var(--atlas-text-quaternary, #b5b5b5);
  }
}

.unread-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 300px;
  overflow: auto;
}

.unread-group {
  padding: 8px 10px;
  border: 1px solid var(--atlas-border);
  border-radius: var(--atlas-radius-sm);

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
  }

  &__dept {
    font-size: 13px;
    font-weight: 500;
    color: var(--atlas-text);
  }

  &__count {
    flex: 1;
    font-size: 11px;
    color: var(--atlas-text-tertiary);
  }

  &__people {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
}

.unread-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  color: var(--atlas-text-secondary);
  background: var(--atlas-surface-sunken, #f2f3f5);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    color: var(--atlas-brand);
    background: color-mix(in srgb, var(--atlas-brand) 10%, transparent);
  }
}
</style>
