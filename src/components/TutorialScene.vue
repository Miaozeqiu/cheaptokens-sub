<script setup>
import { computed, onMounted, onBeforeUnmount, ref, shallowRef } from 'vue'
import TutorialScreen from './TutorialScreen.vue'

const props = defineProps({ scene: String, shots: Array, phase: Number, ms: Number, remaining: Number })
const camera = ref(null)
const targets = shallowRef([])
const origin = { x: 0, y: 0, zoom: 1 }
const start = { x: 44, y: 52 }
const clamp = (n, min, max) => Math.max(min, Math.min(n, max))
const mix = (a, b, t) => a + (b - a) * t
function ease(time, delay, duration) {
  const t = clamp((time - delay) / duration, 0, 1)
  return t * t * (3 - 2 * t)
}

// Clamp each framing before interpolation so the camera never exposes a canvas edge.
const frames = computed(() => props.shots.map(([x, y, zoom]) => ({
  x: clamp(50 - x * zoom, 100 * (1 - zoom), 0),
  y: clamp(35 - y * zoom, 70 * (1 - zoom), 0),
  zoom,
})))
const last = computed(() => props.phase === props.shots.length)
const cameraStyle = computed(() => {
  const previous = frames.value[props.phase - 1] || origin
  const next = frames.value[props.phase] || origin
  const t = last.value ? 1 - ease(props.remaining, 120, 1040) : ease(props.ms, 440, 1190)
  const x = mix(previous.x, next.x, t)
  const y = mix(previous.y, next.y, t)
  return { transform: 'translate3d(' + x + 'cqw,' + y + 'cqw,0) scale(' + mix(previous.zoom, next.zoom, t) + ')' }
})

// Read all controls once in unscaled coordinates, including those in later dialogs.
// Playback, pausing and scrubbing then use the same clock without per-frame layout reads.
function measure() {
  const rect = camera.value.getBoundingClientRect()
  if (!rect.width) return
  const unit = 100 / rect.width
  const hits = []
  for (const el of camera.value.querySelectorAll('[data-hit]')) {
    const box = el.getBoundingClientRect()
    const x = (box.left - rect.left) * unit
    const y = (box.top - rect.top) * unit
    const w = box.width * unit
    const h = box.height * unit
    hits[Number(el.dataset.hit) - 1] = {
      x: x + w * .63, y: y + h * .62,
      bounds: { left: x + 'cqw', top: y + 'cqw', width: w + 'cqw', height: h + 'cqw' },
    }
  }
  targets.value = hits
}
const resize = new ResizeObserver(measure)
onMounted(() => {
  resize.observe(camera.value)
  measure()
  document.fonts.ready.then(() => { if (camera.value) measure() })
})
onBeforeUnmount(() => resize.disconnect())

const focus = computed(() => targets.value[props.phase])
const cursor = computed(() => {
  const a = targets.value[props.phase - 1] || start
  const b = focus.value || a
  const t = ease(props.ms, 585, 1070)
  const x = mix(a.x, b.x, t)
  const arc = Math.min(4, Math.hypot(b.x - a.x, b.y - a.y) * .08)
  const y = mix(a.y, b.y, t) - arc * 4 * t * (1 - t)
  const press = props.phase && props.ms < 260 ? 1 - .18 * Math.sin(Math.PI * props.ms / 260) : 1
  return {
    transform: 'translate3d(' + x + 'cqw,' + y + 'cqw,0) scale(' + press + ')',
    opacity: last.value ? 1 - ease(props.ms, 320, 270) : ease(props.ms, 0, props.phase ? 1 : 300),
  }
})
const ripple = computed(() => ({
  opacity: 1 - ease(props.ms, 0, 560),
  transform: 'scale(' + (.3 + ease(props.ms, 0, 600)) + ')',
}))
</script>

<template>
  <div class="window" aria-hidden="true">
    <div ref="camera" class="camera" :style="cameraStyle">
      <TutorialScreen :scene="scene" :phase="phase" :ms="ms" />
      <div v-if="focus" class="focus" :style="{ ...focus.bounds, opacity: ease(ms, 1200, 370) }"></div>
      <div v-if="targets.length" class="pointer" :style="cursor">
        <i v-if="phase" :style="ripple"></i>
        <svg viewBox="0 0 24 28"><path d="M2 2 21 15 12 16 7 25Z" fill="#18243c" stroke="white" stroke-width="1.8" stroke-linejoin="round"/></svg>
      </div>
    </div>
  </div>
</template>

<style scoped>
.window {
  container-type: inline-size;
  overflow: hidden;
  border-radius: 14px;
  box-shadow: 0 0 0 1px #182f5114, 0 6px 20px #172c4f0a;
  user-select: none;
  isolation: isolate;
}
.camera { position: relative; height: 70cqw; transform-origin: 0 0; }
.focus {
  position: absolute;
  border-radius: .65cqw;
  outline: .32cqw solid #1677ff;
  outline-offset: .55cqw;
  box-shadow: 0 0 0 .9cqw #218aff22, 0 0 1.5cqw .6cqw #005dff1a;
}
.pointer { position: absolute; left: 0; top: 0; width: 3.45cqw; transform-origin: 0 0; }
.pointer svg { display: block; width: 100%; filter: drop-shadow(0 .25cqw .3cqw #183b694f); }
.pointer i {
  position: absolute; left: -2.8cqw; top: -2.8cqw; width: 6cqw; height: 6cqw;
  border-radius: 50%; background: #2679ff44; border: .3cqw solid #1677ff;
}
@media (prefers-reduced-motion: reduce) {
  .camera { transform: none !important; }
  .pointer { display: none; }
}
</style>
