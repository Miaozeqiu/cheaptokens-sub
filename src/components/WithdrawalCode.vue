<script setup>
import { ref, watch } from 'vue'
import { useSubApp } from '../composables/useSubApp'

const props = defineProps({ path: String, name: String, disabled: Boolean })
const emit = defineEmits(['preview'])
const { fetchParentContactImage } = useSubApp()
const image = ref('')
const failed = ref(false)
const attempt = ref(0)
let blob

watch([() => props.path, attempt], async ([path], _, onCleanup) => {
  const controller = new AbortController()
  failed.value = false
  image.value = ''
  blob = null
  onCleanup(() => {
    controller.abort()
    if (image.value) URL.revokeObjectURL(image.value)
  })
  try {
    const file = await fetchParentContactImage(path, controller.signal)
    if (controller.signal.aborted) return
    blob = file
    image.value = URL.createObjectURL(file)
  } catch {
    if (!controller.signal.aborted) failed.value = true
  }
}, { immediate: true })
</script>

<template>
  <button v-if="failed" type="button" class="code retry" :disabled="disabled" @click="attempt++">
    加载失败<span>重试</span>
  </button>
  <button v-else type="button" class="code" :disabled="disabled || !image" :aria-label="'查看' + name"
    title="点击放大" @click="emit('preview', blob, name)">
    <img v-if="image" :src="image" :alt="name" @error="failed = true" />
    <span v-else>加载中…</span>
  </button>
</template>

<style scoped>
button.code {
  display: grid;
  place-items: center;
  width: min(100%, 176px);
  aspect-ratio: 1;
  margin: 0 auto;
  padding: 5px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: white;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: zoom-in;
}
.code img { width: 100%; height: 100%; min-height: 0; object-fit: contain; }
.code.retry { align-content: center; gap: 6px; cursor: pointer; }
.code:hover:not(:disabled) { border-color: var(--blue); }
.retry span { color: var(--blue); }
</style>
