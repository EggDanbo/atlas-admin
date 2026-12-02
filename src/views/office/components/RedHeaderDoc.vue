<script setup lang="ts">
/**
 * 红头文件预览
 *
 * 按 GB/T 9704 的版式做个近似：红头、文号、红色分隔线、标题、主送机关、正文、落款、印章。
 * 尺寸用 mm 是为了打印时对得上 A4 版心，屏幕上看也会等比缩放。
 */
const props = defineProps<{
  doc: Recordable
  /** 发文机关名称，默认「示例企业」 */
  issuer?: string
}>()

const issuer = computed(() => props.issuer ?? '示例企业')

/** 成文日期取拟稿日期，没有就今天 */
const signDate = computed(() => {
  const raw = String(props.doc?.draft_date ?? props.doc?.ctime ?? '')
  if (!raw)
    return new Date().toLocaleDateString('zh-CN')
  return raw.slice(0, 10).replace(/-/g, ' 年 ').replace(/$/, ' 日').replace(' 年 ', ' 年 ').replace(/^(\d+) 年 (\d+) 日$/, '$1 年 $2 日')
})

/** 正文按换行切段，首行缩进交给 CSS；正文里重复写的主送机关要去掉，标题下面已经有了 */
const paragraphs = computed(() => {
  const receiver = String(props.doc?.receiver ?? '').trim()
  return String(props.doc?.content ?? '')
    .split('\n')
    .map(line => line.trim())
    .filter((line) => {
      if (!line)
        return false
      // 形如「各部门：」且与主送机关一致，属于重复
      const head = line.replace(/[：:]$/, '')
      return !(receiver && head === receiver)
    })
})

const secretLevel = computed(() => String(props.doc?.secret_level ?? ''))
</script>

<template>
  <div class="red-doc">
    <!-- 密级标注 -->
    <div v-if="secretLevel && secretLevel !== '公开'" class="red-doc__secret">
      {{ secretLevel }}
    </div>

    <!-- 红头 -->
    <div class="red-doc__head">
      {{ issuer }}文件
    </div>

    <!-- 发文字号 -->
    <div class="red-doc__no">
      {{ doc?.doc_no }}
    </div>

    <!-- 红色分隔线 -->
    <div class="red-doc__rule" />

    <!-- 标题 -->
    <h1 class="red-doc__title">
      {{ doc?.title }}
    </h1>

    <!-- 主送机关 -->
    <p class="red-doc__receiver">
      {{ doc?.receiver }}：
    </p>

    <!-- 正文 -->
    <div class="red-doc__body">
      <p v-for="(text, index) in paragraphs" :key="index">
        {{ text }}
      </p>
    </div>

    <!-- 落款 + 印章 -->
    <div class="red-doc__sign">
      <div class="red-doc__sign-inner">
        <div class="red-doc__issuer">
          {{ issuer }}
        </div>
        <div class="red-doc__date">
          {{ signDate }}
        </div>
        <div class="red-doc__seal">
          <span>{{ issuer }}</span>
        </div>
      </div>
    </div>

    <!-- 版记 -->
    <div class="red-doc__footer">
      <div class="red-doc__footer-row">
        <span>抄送：{{ doc?.drafter ? '公司领导、各部门' : '各部门' }}</span>
      </div>
      <div class="red-doc__footer-row">
        <span>{{ issuer }}办公室</span>
        <span>{{ signDate }} 印发</span>
      </div>
    </div>
  </div>
</template>

<style scoped lang="less">
.red-doc {
  position: relative;
  box-sizing: border-box;
  width: 210mm;
  min-height: 297mm;
  padding: 37mm 26mm 35mm;
  margin: 0 auto;
  color: #000;
  font-family: 'FangSong', '仿宋', 'STFangsong', serif;
  background: #fff;
  box-shadow: 0 2px 16px rgb(0 0 0 / 12%);

  &__secret {
    position: absolute;
    top: 20mm;
    right: 26mm;
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 2px;
    color: #c8102e;
  }

  /* 红头：小标宋、红色、居中 */
  &__head {
    font-family: 'STZhongsong', 'SimSun', serif;
    font-size: 38px;
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: 4px;
    color: #c8102e;
    text-align: center;
  }

  &__no {
    margin-top: 24px;
    font-size: 16px;
    text-align: center;
  }

  /* 红色分隔线，略粗于正文 */
  &__rule {
    height: 3px;
    margin: 10px 0 28px;
    background: #c8102e;
  }

  &__title {
    margin: 0 0 24px;
    font-family: 'STZhongsong', 'SimSun', serif;
    font-size: 26px;
    font-weight: 700;
    line-height: 1.6;
    text-align: center;
    letter-spacing: 1px;
  }

  &__receiver {
    margin: 0 0 8px;
    font-size: 16px;
    line-height: 1.9;
  }

  &__body {
    font-size: 16px;
    line-height: 1.9;

    p {
      margin: 0 0 4px;
      text-indent: 2em;
      text-align: justify;
    }
  }

  &__sign {
    position: relative;
    margin-top: 40px;
    // 给印章留出位置，否则会压住落款日期
    padding-bottom: 56px;
  }

  &__sign-inner {
    position: relative;
    margin-left: auto;
    width: 46%;
    text-align: center;
  }

  &__issuer {
    font-size: 16px;
    line-height: 1.9;
  }

  &__date {
    font-size: 16px;
    line-height: 1.9;
  }

  /* 印章：红圈 + 居中文字，骑在落款与日期之间，不遮住文字 */
  &__seal {
    position: absolute;
    top: 24px;
    left: 50%;
    display: grid;
    width: 104px;
    height: 104px;
    transform: translateX(-50%);
    border: 3px solid rgb(200 16 46 / 65%);
    border-radius: 50%;
    place-items: center;
    pointer-events: none;

    span {
      font-family: 'STZhongsong', 'SimSun', serif;
      font-size: 14px;
      line-height: 1.3;
      color: rgb(200 16 46 / 70%);
      transform: rotate(-12deg);
    }
  }

  /* 版记：抄送与印发信息，底部两条横线夹住 */
  &__footer {
    position: absolute;
    right: 26mm;
    bottom: 22mm;
    left: 26mm;
    padding-top: 6px;
    font-size: 13px;
    line-height: 1.8;
    border-top: 1.5px solid #000;
  }

  &__footer-row {
    display: flex;
    justify-content: space-between;
    gap: 16px;

    &:last-child {
      padding-top: 4px;
      margin-top: 4px;
      border-top: 1px solid #000;
    }
  }
}

/* 打印时去掉阴影和背景，只留版式 */
@media print {
  .red-doc {
    box-shadow: none;
    margin: 0;
    width: auto;
    min-height: auto;
  }
}
</style>
