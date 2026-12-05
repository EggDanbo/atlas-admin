<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { NaPage } from '@/components/NaPage'
import { request } from '@/service/http'
import toast from '@/utils/toast'

/**
 * 流程模板
 *
 * 左边模板清单，右边把节点横着画出来。审批人写在节点上方、条件写在下方，
 * 一条流程长什么样、谁审、什么条件才走，一屏看完。
 */
const loading = ref(false)
const templates = ref<Recordable[]>([])
const activeId = ref('')

const active = computed(() => templates.value.find(item => item.id === activeId.value) ?? templates.value[0])

const stats = computed(() => ({
  total: templates.value.length,
  enabled: templates.value.filter(item => item.status === '启用').length,
  avgNodes: templates.value.length
    ? Math.round(templates.value.reduce((sum, item) => sum + (item.nodes?.length ?? 0), 0) / templates.value.length)
    : 0,
}))

function statusTag(status: string) {
  return status === '启用' ? 'success' : 'default'
}

async function load() {
  loading.value = true
  try {
    const { isSuccess, data } = await request.Post<Service.ResultPage<Recordable>>('system/workflow/list', {})
    if (isSuccess) {
      templates.value = (data as any)?.list ?? []
      activeId.value = templates.value[0]?.id ?? ''
    }
  }
  catch {
    toast.error('流程模板加载失败')
  }
  finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<script lang="ts">
export default { name: 'SystemWorkflow' }
</script>

<template>
  <NaPage :loading="loading">
    <div class="flow">
      <!-- 左：模板清单 -->
      <n-card :bordered="false" class="flow__list">
        <div class="list-head">
          <span class="list-head__title">流程模板</span>
          <n-tag size="small" :bordered="false" type="info">
            {{ stats.enabled }} / {{ stats.total }} 启用
          </n-tag>
        </div>

        <div class="list-body">
          <div
            v-for="item in templates"
            :key="item.id"
            class="tpl"
            :class="{ 'is-active': item.id === activeId }"
            @click="activeId = item.id"
          >
            <div class="tpl__top">
              <span class="tpl__name">{{ item.name }}</span>
              <n-tag size="tiny" :bordered="false" :type="statusTag(item.status)">
                {{ item.status }}
              </n-tag>
            </div>
            <div class="tpl__meta">
              <span>{{ item.biz_type }}</span>
              <span class="dot" />
              <span>{{ item.nodes?.length ?? 0 }} 个节点</span>
            </div>
            <div class="tpl__owner">
              {{ item.owner }} · {{ String(item.updated_at).slice(0, 10) }}
            </div>
          </div>
        </div>
      </n-card>

      <!-- 右：流程可视化 -->
      <n-card :bordered="false" class="flow__canvas">
        <template v-if="active">
          <div class="canvas-head">
            <div>
              <div class="canvas-head__name">
                {{ active.name }}
              </div>
              <div class="canvas-head__remark">
                {{ active.remark }}
              </div>
            </div>
            <div class="canvas-head__tags">
              <n-tag size="small" :bordered="false" type="info">
                {{ active.biz_type }}
              </n-tag>
              <n-tag size="small" :bordered="false" :type="statusTag(active.status)">
                {{ active.status }}
              </n-tag>
            </div>
          </div>

          <div class="canvas-body">
            <div v-for="(node, index) in active.nodes" :key="index" class="node-wrap">
              <div class="node" :class="{ 'is-end': index === (active.nodes?.length ?? 0) - 1 }">
                <div class="node__approver">
                  {{ node.approver }}
                </div>
                <div class="node__box">
                  <span class="node__index">{{ index + 1 }}</span>
                  {{ node.name }}
                </div>
                <div class="node__condition">
                  <template v-if="node.condition">
                    <Icon icon="ant-design:branches-outlined" />
                    {{ node.condition }}
                  </template>
                  <span v-else class="node__condition-none">全部单据</span>
                </div>
              </div>

              <Icon
                v-if="index < (active.nodes?.length ?? 0) - 1"
                icon="ant-design:arrow-right-outlined"
                class="node-arrow"
              />
            </div>
          </div>

          <div class="canvas-foot">
            <Icon icon="ant-design:info-circle-outlined" />
            节点带条件的，表示满足条件时才进入这一步；其余单据直接跳过。
          </div>
        </template>

        <n-empty v-else description="请选择左侧模板" class="canvas-empty" />
      </n-card>
    </div>
  </NaPage>
</template>

<style scoped lang="less">
.flow {
  display: grid;
  gap: 12px;
  height: 100%;
  grid-template-columns: 320px minmax(0, 1fr);
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 10px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--atlas-border);

  &__title {
    font-size: 14px;
    font-weight: 600;
    color: var(--atlas-text);
  }
}

.list-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: auto;
  max-height: calc(100vh - 260px);
}

.tpl {
  padding: 10px;
  border: 1px solid var(--atlas-border);
  border-radius: var(--atlas-radius-sm);
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: var(--atlas-surface-soft);
  }

  &.is-active {
    border-color: var(--atlas-brand);
    background: color-mix(in srgb, var(--atlas-brand) 6%, transparent);
  }

  &__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  &__name {
    font-size: 13px;
    font-weight: 500;
    color: var(--atlas-text);
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    font-size: 12px;
    color: var(--atlas-text-tertiary);
  }

  &__owner {
    margin-top: 3px;
    font-size: 11px;
    color: var(--atlas-text-quaternary, #b5b5b5);
  }
}

.canvas-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--atlas-border);

  &__name {
    font-size: 16px;
    font-weight: 600;
    color: var(--atlas-text);
  }

  &__remark {
    margin-top: 4px;
    font-size: 12px;
    color: var(--atlas-text-tertiary);
  }

  &__tags {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
  }
}

.canvas-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  padding: 28px 8px;
  overflow-x: auto;
}

.node-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
}

.node {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 132px;

  &__approver {
    font-size: 11px;
    color: var(--atlas-text-tertiary);
    white-space: nowrap;
  }

  &__box {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    width: 100%;
    padding: 10px 8px;
    border: 1px solid var(--atlas-border);
    border-radius: var(--atlas-radius-sm);
    font-size: 13px;
    line-height: 1.3;
    color: var(--atlas-text);
    background: var(--atlas-canvas);
    text-align: center;
  }

  &__index {
    display: inline-grid;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    font-size: 10px;
    color: #fff;
    background: var(--atlas-brand);
    place-items: center;
    flex-shrink: 0;
  }

  &__condition {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    min-height: 16px;
    font-size: 11px;
    color: var(--atlas-warning, #f0a020);
    white-space: nowrap;
  }

  &__condition-none {
    color: var(--atlas-text-quaternary, #c8c8c8);
  }

  /* 最后一个节点用实心色，暗示流程终点 */
  &.is-end &__box {
    border-color: var(--atlas-brand);
    color: var(--atlas-brand);
    background: color-mix(in srgb, var(--atlas-brand) 6%, transparent);
  }
}

.node-arrow {
  font-size: 14px;
  color: var(--atlas-text-quaternary, #c8c8c8);
  flex-shrink: 0;
}

.canvas-foot {
  display: flex;
  align-items: center;
  gap: 5px;
  padding-top: 10px;
  font-size: 12px;
  color: var(--atlas-text-tertiary);
  border-top: 1px dashed var(--atlas-border);
}

.canvas-empty {
  margin-top: 60px;
}

.dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--atlas-text-quaternary, #ccc);
}

@media (max-width: 1200px) {
  .flow {
    grid-template-columns: 280px minmax(0, 1fr);
  }
}
</style>
