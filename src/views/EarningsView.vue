<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import WalletBalanceView from './WalletBalanceView.vue'
import { useSubApp } from '../composables/useSubApp'
import OverviewView from './OverviewView.vue'

const props = defineProps({ section: { type: String, default: '' } })
const sections = [
  { key: '', label: '收益概览' },
  { key: 'payout-settings', label: '收款设置' },
]
const app = useSubApp()
const days = ref(7)
const rows = ref([])
const plot = ref(null)
const selected = ref(null)
const loading = ref(false)
const error = ref('')
const failedRange = ref(7)
const detail = ref('daily')
const historyTab = ref(null)
const refreshKey = ref(0)
const today = computed(() => rows.value.at(-1))
const yesterday = computed(() => rows.value.at(-2))
const dailyPageSize = 5
const dailyPage = ref(1)
const dailyPageCount = computed(() => Math.ceil(rows.value.length / dailyPageSize))
const dailyRows = computed(() => {
  const end = rows.value.length - (dailyPage.value - 1) * dailyPageSize
  return rows.value.slice(Math.max(0, end - dailyPageSize), end).reverse()
})
const active = computed(() => selected.value?.row ?? today.value)
const period = computed(() => rows.value.reduce((sum, row) => sum + Math.round(row.total * 1e6), 0) / 1e6)
const summaryFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const detailFormat = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 6 })
function money(amount, format = detailFormat) {
  return amount == null ? '—' : '¥' + format.format(amount)
}
function shortDate(day) {
  return day.slice(5).replace('-', '/')
}

function showReadout(event, row) {
  const bounds = plot.value.getBoundingClientRect()
  const keyboard = event.type === 'focus' || (event.type === 'click' && !event.detail)
  const bar = keyboard ? event.currentTarget.getBoundingClientRect() : null
  const x = bar ? bar.left + bar.width / 2 : event.clientX
  const y = bar ? bar.top + bar.height / 2 : event.clientY
  selected.value = { row, x: x - bounds.left, y: y - bounds.top, below: y < 130 }
}

function dismissReadout(event) {
  if (!plot.value?.contains(event.target)) selected.value = null
}

watch(() => Boolean(selected.value), (visible, _, onCleanup) => {
  if (!visible) return
  document.addEventListener('pointerdown', dismissReadout, true)
  onCleanup(() => document.removeEventListener('pointerdown', dismissReadout, true))
})

let controller
async function load(range = days.value) {
  if (loading.value) return
  failedRange.value = range
  loading.value = true
  error.value = ''
  controller = new AbortController()
  try {
    const response = await app.authFetch('/api/provider-keys/earnings?days=' + range, { signal: controller.signal })
    if (!response.ok) throw new Error()
    const data = await response.json()
    if (!Array.isArray(data.items) || data.items.length !== range) throw new Error()
    if (days.value !== range) dailyPage.value = 1
    rows.value = data.items
    days.value = range
    selected.value = null
  } catch (e) {
    if (e.name !== 'AbortError') error.value = '暂时无法获取每日收益'
  } finally {
    loading.value = false
  }
}
async function viewHistory() {
  detail.value = 'withdrawals'
  await nextTick()
  historyTab.value?.focus({ preventScroll: true })
  historyTab.value?.scrollIntoView({ block: 'start' })
}

function refresh() {
  refreshKey.value++
  load()
}
watch(() => props.section, section => {
  selected.value = null
  if (!section) load(days.value)
}, { immediate: true })
onBeforeUnmount(() => controller?.abort())

// Keep a true zero baseline even if a settlement correction makes a day negative.
const scale = computed(() => {
  const values = rows.value.map(r => r.total)
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values)
  const span = high - low || 1
  return { zero: -low / span * 100, span }
})
function barStyle(row) {
  const height = Math.abs(row.total) / scale.value.span * 100
  return {
    height: height + '%',
    bottom: (scale.value.zero - (row.total < 0 ? height : 0)) + '%',
  }
}
</script>

<template>
  <section class="earnings">
    <header>
      <h1>收益</h1>
      <nav aria-label="收益管理" class="choices sections">
        <RouterLink
          v-for="item in sections"
          :key="item.key"
          :to="{ name: 'sub-earnings', query: item.key ? { section: item.key } : {} }"
          :aria-current="section === item.key ? 'page' : 'false'"
        >{{ item.label }}</RouterLink>
      </nav>
      <button v-if="!section" type="button" class="refresh" :disabled="loading" @click="refresh">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/></svg>
        {{ loading ? '更新中' : '刷新' }}
      </button>
    </header>

    <OverviewView v-if="section === 'payout-settings'" class="payout-settings" />
    <WalletBalanceView
      v-else
      :show-history="detail === 'withdrawals'"
      :refresh-key="refreshKey"
      @view-history="viewHistory"
      @submitted="detail = 'withdrawals'"
    >
      <div class="metrics" :aria-busy="loading">
        <div><span>今日收益</span><strong>{{ money(today?.total, summaryFormat) }}</strong></div>
        <div><span>昨日收益</span><strong>{{ money(yesterday?.total, summaryFormat) }}</strong></div>
        <div><span>近 {{ days }} 天收益</span><strong>{{ today ? money(period, summaryFormat) : '—' }}</strong></div>
        <div><span>今日 Key 结算次数</span><strong>{{ today?.requests.toLocaleString('zh-CN') ?? '—' }}</strong></div>
      </div>
      <p v-if="error" role="alert" class="warning">{{ error }}<button :disabled="loading" class="text-link-button" @click="load(failedRange)">重试</button></p>

      <template v-if="today">
        <div class="section-head">
          <h2>收益趋势</h2>
          <div class="choices" role="group" aria-label="统计周期">
            <button v-for="n in [7, 30]" :key="n" :aria-pressed="days === n" :disabled="loading"
              @click="days !== n && load(n)">近 {{ n }} 天</button>
          </div>
        </div>
        <div ref="plot" class="plot" :class="{ month: days === 30 }" :style="{ '--zero': scale.zero + '%' }"
          role="group" aria-label="每日收益" @pointerleave="$event.pointerType !== 'touch' && (selected = null)"
          @focusout="selected = null" @keydown.esc="selected = null">
          <button v-for="(row, i) in rows" :key="row.date" type="button"
            :aria-label="row.date + ' 收益 ' + money(row.total)" :class="{ active: row.date === active.date }"
            :aria-describedby="selected?.row.date === row.date ? 'daily-readout' : undefined"
            @pointermove="$event.pointerType !== 'touch' && showReadout($event, row)"
            @focus="$event.target.matches(':focus-visible') && showReadout($event, row)"
            @click="showReadout($event, row)">
            <i :style="barStyle(row)" :class="{ nonzero: row.total !== 0, negative: row.total < 0 }" />
            <span v-if="days === 7 || i % 6 === 0 || i === days - 1">{{ shortDate(row.date) }}</span>
          </button>
          <div v-if="selected" id="daily-readout" class="readout" role="tooltip"
            :class="{ below: selected.below }" :style="{ '--x': selected.x + 'px', top: selected.y + 'px' }">
            <strong>{{ shortDate(active.date) }}</strong><strong>{{ money(active.total) }}</strong>
            <span>Key 净收益</span><b>{{ money(active.key_income) }}</b>
            <span>直属分成</span><b>{{ money(active.member_income) }}</b>
          </div>
        </div>
      </template>

      <div class="detail-tabs" role="group" aria-label="明细类型">
        <button :aria-pressed="detail === 'daily'" @click="detail = 'daily'">每日明细</button>
        <button ref="historyTab" :aria-pressed="detail === 'withdrawals'" @click="detail = 'withdrawals'">提现记录</button>
      </div>
      <table v-if="today && detail === 'daily'" aria-label="每日收益明细">
        <thead>
          <tr><th>日期</th><th>Key 结算次数</th><th>Key 净收益</th><th>直属分成</th><th>总收益</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in dailyRows" :key="row.date">
            <td><time :datetime="row.date">{{ row.date }}</time></td>
            <td><span>Key 结算次数</span>{{ row.requests.toLocaleString('zh-CN') }}</td>
            <td><span>Key 净收益</span>{{ money(row.key_income) }}</td>
            <td><span>直属分成</span>{{ money(row.member_income) }}</td>
            <td>{{ money(row.total) }}</td>
          </tr>
        </tbody>
      </table>
      <nav v-if="detail === 'daily' && dailyPageCount > 1" class="daily-pager" aria-label="每日明细分页">
        <span class="total">共 {{ rows.length }} 条</span>
        <button type="button" aria-label="上一页" :disabled="dailyPage === 1" @click="dailyPage--">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
        </button>
        <button v-for="n in dailyPageCount" :key="n" type="button" class="page"
          :aria-label="`第 ${n} 页`" :aria-current="n === dailyPage ? 'page' : undefined"
          @click="dailyPage = n">{{ n }}</button>
        <span class="page-count" aria-live="polite">{{ dailyPage }} / {{ dailyPageCount }}</span>
        <button type="button" aria-label="下一页" :disabled="dailyPage === dailyPageCount" @click="dailyPage++">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
        </button>
      </nav>
    </WalletBalanceView>
  </section>
</template>

<style scoped>
.earnings {
  max-width: 960px;
  margin: 4px auto 32px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
header, .section-head, .refresh, .choices, .detail-tabs {
  display: flex;
  align-items: center;
}
header { gap: 24px; min-height: 40px; }
.section-head { justify-content: space-between; }
.payout-settings { padding-top: 12px; }
h1, h2, p { margin: 0; }
h1 { font-size: 24px; }
h2 { font-size: 17px; }
button { background: transparent; border: 0; padding: 0; color: var(--text-secondary); }
button:hover:not(:disabled) { color: var(--text-primary); }
.refresh { margin-left: auto; gap: 6px; min-height: 40px; }
.refresh svg { width: 17px; stroke: currentColor; fill: none; stroke-width: 1.8; stroke-linecap: round; }
.metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 22px 0 26px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--border-color);
}
.metrics div { min-width: 0; }
.metrics div + div { border-left: 1px solid var(--border-color); padding-inline: clamp(12px, 2.3vw, 32px) 6px; }
.metrics span, .readout { color: var(--text-secondary); font-size: 13px; }
.metrics strong { display: block; margin-top: 8px; font-size: clamp(19px, 2vw, 27px); letter-spacing: -.04em; overflow-wrap: anywhere; }
.metrics div:first-child strong { color: #08795a; }
.choices { gap: 2px; padding: 3px; background: #eaeaec; border-radius: 20px; }
.choices button { padding: 0 14px; height: 30px; font-size: 13px; border-radius: inherit; }
.sections a {
  padding: 0 16px;
  line-height: 34px;
  color: var(--text-secondary);
  white-space: nowrap;
  border-radius: inherit;
  text-align: center;
}
.sections a:hover { color: var(--text-primary); }
.sections a[aria-current="page"], .choices button[aria-pressed="true"] {
  color: var(--text-primary);
  font-weight: 600;
  background: var(--surface-color);
  box-shadow: 0 1px 4px rgb(16 24 40 / 10%);
}
.readout {
  --width: min(218px, 100%);
  position: absolute;
  z-index: 2;
  pointer-events: none;
  width: var(--width);
  left: clamp(0px, var(--x) - var(--width) / 2, 100% - var(--width));
  transform: translateY(calc(-100% - 16px));
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 6px 12px;
  padding: 13px 15px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--surface-color);
  box-shadow: 0 5px 18px rgb(16 24 40 / 10%);
}
.readout.below { transform: translateY(16px); }
.readout strong { color: var(--text-primary); font-size: 14px; }
.readout b { color: var(--text-primary); font-weight: 500; }
.readout :nth-child(even) { text-align: right; overflow-wrap: anywhere; }
.plot {
  position: relative;
  display: flex;
  height: 154px;
  margin: 20px 0 48px;
  background: repeating-linear-gradient(to bottom, var(--border-color) 0 1px, transparent 1px 25%);
}
.plot::before { content: ''; position: absolute; inset: auto 0 var(--zero); height: 1px; background: var(--border-strong); }
.plot button { position: relative; flex: 1; min-width: 0; font-size: 12px; -webkit-tap-highlight-color: transparent; }
.plot i {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: min(48%, 42px);
  border-radius: 6px 6px 0 0;
  background: #94baf6;
}
.plot .nonzero { min-height: 2px; }
.plot .active i { background: #206cea; }
.plot i.negative { background: #d87272; border-radius: 0 0 6px 6px; }
.plot button span { position: absolute; left: 50%; transform: translateX(-50%); top: calc(100% + 8px); white-space: nowrap; }
.plot .active span { color: var(--text-primary); font-weight: 600; }
.month button:first-child span { left: 0; transform: none; }
.month button:last-child span { left: auto; right: 0; transform: none; }
.month i { width: 66%; border-radius: 3px 3px 0 0; }
.detail-tabs { margin: 23px 0 8px; gap: 24px; border-bottom: 1px solid var(--border-color); }
.detail-tabs button { scroll-margin-top: 20px; padding: 12px 0; margin-bottom: -1px; border-bottom: 2px solid transparent; }
.detail-tabs button[aria-pressed="true"] { color: #206cea; font-weight: 600; border-color: currentColor; }
.daily-pager {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-block: 12px;
  border-top: 1px solid var(--border-color);
  color: var(--text-secondary);
  font-size: 13px;
}
.daily-pager .total { margin-right: auto; }
.daily-pager button { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 9px; }
.daily-pager button[aria-current], .daily-pager button:hover:not(:disabled) {
  background: var(--accent-soft);
  color: var(--accent);
}
.daily-pager svg { width: 16px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.page-count { display: none; }
.warning { display: flex; align-items: center; gap: 12px; margin: 16px 0 24px; color: var(--text-secondary); }
.warning button { color: var(--accent); }
th, td { text-align: right; padding: 14px 0; border: none; font-variant-numeric: tabular-nums; }
th { position: static; font-weight: 500; }
th:first-child, td:first-child { text-align: left; }
tbody tr { border-top: 1px solid var(--border-color); }
td:last-child { font-weight: 600; }
td span { display: none; }
@media (max-width: 930px) {
  .metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 20px; }
  .metrics div:nth-child(3) { border-left: none; padding: 0; }
}
@media (max-width: 640px) {
  .earnings { margin: 0 -8px 24px; }
  h1 { font-size: 21px; line-height: 40px; }
  header { flex-wrap: wrap; gap: 14px; }
  .sections { order: 1; width: 100%; }
  .sections a { flex: 1; padding-inline: 2px; font-size: 13px; line-height: 36px; }
  .detail-tabs { gap: 18px; }
  .daily-pager button { width: 44px; height: 44px; }
  .daily-pager .page { display: none; }
  .page-count { display: inline; margin-inline: 6px; }
  .metrics { margin: 16px 0 21px; padding-bottom: 22px; }
  .metrics strong { font-size: 20px; margin-top: 4px; }
  .plot { height: 124px; }
  .plot button { font-size: 11px; }
  table, tbody { display: block; }
  thead { display: none; }
  tbody tr { display: grid; grid-template-columns: .9fr 1.1fr 1fr; gap: 10px; padding: 14px 0; }
  td { padding: 0; overflow-wrap: anywhere; white-space: normal; }
  td span { display: block; font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; }
  td:first-child { grid-column: 1 / 3; font-weight: 600; }
  td:last-child { grid-area: 1 / 3; }
  td:nth-child(2) { text-align: left; }
  td:nth-child(3) { text-align: center; }
}
</style>
