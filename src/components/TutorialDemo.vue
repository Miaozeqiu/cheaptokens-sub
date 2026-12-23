<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import TutorialScene from './TutorialScene.vue'

const props = defineProps({ items: { type: Array, required: true }, suspended: Boolean })
const emit = defineEmits(['select', 'preview'])
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
const player = ref(null)
const visible = ref(false)
const playing = ref(!reduced.matches)
const time = ref(0)
const interval = 2300
const firstClick = 2500
const timeline = computed(() => {
  let start = 0
  return props.items.map(item => {
    const from = start
    start += firstClick + (item.shots.length - 1) * interval + 3000
    return { from, end: start, item }
  })
})
const duration = computed(() => timeline.value.at(-1).end)
const index = computed(() => timeline.value.findLastIndex(clip => time.value >= clip.from))
const clip = computed(() => timeline.value[index.value])
const elapsed = computed(() => time.value - clip.value.from)
const ended = computed(() => time.value >= duration.value)
const running = computed(() => playing.value && visible.value && !props.suspended && !ended.value)
const phase = computed(() => Math.max(0, Math.min(clip.value.item.shots.length,
  Math.floor((elapsed.value - firstClick) / interval) + 1)))
const phaseTime = computed(() => elapsed.value - (phase.value ? firstClick + (phase.value - 1) * interval : 0))

function jump(i) {
  const part = timeline.value[i]
  time.value = reduced.matches ? part.end - 1 : part.from
  playing.value = !reduced.matches
  if (player.value.getBoundingClientRect().top < 0) {
    player.value.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' })
  }
}
defineExpose({ jump })

function toggle() {
  if (ended.value) {
    time.value = 0
    playing.value = true
  } else {
    playing.value = !playing.value
  }
}

function seek(event) {
  time.value = event.target.valueAsNumber
  playing.value = false
}

watch(index, i => emit('select', i))
watch(running, (run, _, cleanup) => {
  if (!run) return
  let last = performance.now()
  let frame
  function tick(now) {
    time.value = Math.min(duration.value, time.value + Math.max(0, Math.min(now - last, 100)))
    last = now
    if (running.value) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  cleanup(() => cancelAnimationFrame(frame))
})

const observer = new IntersectionObserver(([entry]) => {
  visible.value = entry.isIntersecting && entry.intersectionRatio >= 0.25
}, { threshold: 0.25 })
function motionChanged() {
  if (reduced.matches) {
    playing.value = false
    time.value = clip.value.end - 1
  }
}
onMounted(() => {
  observer.observe(player.value)
  motionChanged()
  reduced.addEventListener('change', motionChanged)
})
onBeforeUnmount(() => {
  observer.disconnect()
  reduced.removeEventListener('change', motionChanged)
})
</script>

<template>
  <div id="tutorial-demo" ref="player" class="player" role="group" aria-label="操作演示">
    <TutorialScene :key="clip.item.scene" :scene="clip.item.scene" :phase="phase"
      :shots="clip.item.shots" :ms="phaseTime" :remaining="clip.end - time" />
    <div class="controls">
      <button :aria-label="ended ? '重新播放' : playing ? '暂停演示' : '播放演示'" @click="toggle">
        <svg v-if="ended" viewBox="0 0 24 24"><path d="M3 4v6h6M3.3 10A9 9 0 1 1 5 18"/></svg>
        <svg v-else-if="playing" viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>
        <svg v-else viewBox="0 0 24 24"><path fill="currentColor" d="M6 4 20 12 6 20Z"/></svg>
      </button>
      <input type="range" aria-label="演示进度" :aria-valuetext="clip.item.title" min="0" :max="duration"
        step="50" :value="time" :style="{ '--progress': time / duration * 100 + '%' }" @input="seek" />
      <span v-if="items.length > 1">{{ index + 1 }} / {{ items.length }}</span>
      <button @click="emit('preview', clip.item)">
        <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.4"/><path d="m4 19 6-6 3 3 4-5 4 5"/></svg>
        查看原图
      </button>
    </div>
  </div>
</template>

<style scoped>
.player { scroll-margin-top: 18px; min-width: 0; position: sticky; top: 24px; }
.controls { display: flex; align-items: center; gap: 14px; margin-top: 10px; color: #526078; font-size: 13px; }
button { display: flex; align-items: center; gap: 6px; border: 0; padding: 0; min-height: 36px; color: inherit; background: none; }
button:first-child { justify-content: center; width: 32px; }
button:hover { color: var(--blue); }
svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; stroke-linecap: round; }
svg[stroke=none] { fill: currentColor; stroke: none; }
span { font-variant-numeric: tabular-nums; color: var(--text-secondary); }
input[type=range] {
  appearance: none;
  flex: 1;
  min-width: 0;
  height: 32px;
  border-radius: 0;
  border: none;
  box-shadow: none;
  padding: 0;
  margin: 0;
  cursor: pointer;
  background: linear-gradient(to right, var(--blue) var(--progress), #dce1ea var(--progress)) center / 100% 4px no-repeat;
}
input:focus-visible { outline: 2px solid var(--blue); }
input::-webkit-slider-thumb { appearance: none; background: var(--blue); width: 11px; height: 11px; border-radius: 50%; }
input::-moz-range-thumb { background: var(--blue); width: 11px; height: 11px; border: 0; border-radius: 50%; }
@media (max-width: 979px) {
  .player { position: static; }
  .controls { gap: 10px; margin-top: 5px; }
}
</style>
