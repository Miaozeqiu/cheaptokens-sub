<script setup>
import { onBeforeUnmount, ref, useId } from 'vue'

const id = useId()
const trigger = ref(null)
const preview = ref(null)
const position = ref(null)
let timer
let closeOnClick = false

function close() {
  clearTimeout(timer)
  position.value = null
  document.removeEventListener('pointerdown', onOutside, true)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('scroll', close, true)
  window.removeEventListener('resize', close)
}

function onOutside(event) {
  if (!trigger.value?.contains(event.target) && !preview.value?.contains(event.target)) close()
}

function onKeydown(event) {
  if (event.key === 'Escape') close()
}

function show() {
  clearTimeout(timer)
  const rect = trigger.value.getBoundingClientRect()
  const margin = 12
  const width = Math.min(440, window.innerWidth - margin * 2, (window.innerHeight - margin * 2) * 958 / 1179)
  const height = width * 1179 / 958
  const beside = window.innerWidth >= 800 && rect.right + width + margin * 2 <= window.innerWidth
  const left = beside ? rect.right + margin : (window.innerWidth - width) / 2
  const top = beside ? rect.top + (rect.height - height) / 2 : rect.bottom + margin
  position.value = {
    width: width + 'px',
    left: left + 'px',
    top: Math.max(margin, Math.min(top, window.innerHeight - height - margin)) + 'px',
  }
  document.addEventListener('pointerdown', onOutside, true)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('scroll', close, true)
  window.addEventListener('resize', close)
}

function onPress(event) {
  closeOnClick = event.pointerType !== 'mouse' && !!position.value
}

function onClick() {
  if (closeOnClick) close()
  else show()
  closeOnClick = false
}

function keepOpen() {
  clearTimeout(timer)
}

function leave(event) {
  if (event.pointerType === 'mouse') timer = setTimeout(close, 160)
}

onBeforeUnmount(close)
</script>

<template>
  <button
    ref="trigger" class="key-help" type="button" aria-label="查看 API Key 和 API Host 示例"
    :aria-expanded="!!position" :aria-describedby="position ? id : undefined"
    @pointerenter="$event.pointerType === 'mouse' && show()"
    @pointerleave="leave" @focus="$event.target.matches(':focus-visible') && show()"
    @blur="close" @pointerdown="onPress" @click="onClick"
  >
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.4 9a2.65 2.65 0 1 1 4.2 2.2c-1 .7-1.6 1.1-1.6 2.3M12 17h.01" />
    </svg>
  </button>
  <Teleport to="body">
    <div v-if="position" :id="id" ref="preview" class="key-preview-help" role="tooltip"
      :style="position" @pointerenter="keepOpen" @pointerleave="leave">
      <img src="/aliyun-key-created-result.png" width="958" height="1179"
        alt="百炼创建成功后，复制蓝框内的 API Key 和 API Host" />
    </div>
  </Teleport>
</template>

<style scoped>
.key-help {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin: -4px -6px;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: 50%;
  color: var(--text-secondary);
}

.key-help:hover,
.key-help:focus-visible,
.key-help[aria-expanded="true"] {
  color: var(--accent);
}

.key-preview-help {
  position: fixed;
  z-index: 1100;
  overflow: hidden;
  border-radius: 14px;
  background: white;
  box-shadow: 0 0 0 1px #10182812, 0 10px 42px #10182829;
}

.key-preview-help img {
  display: block;
  width: 100%;
  height: auto;
}
</style>
