<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import WithdrawalCode from '../components/WithdrawalCode.vue'
import { useSubApp } from '../composables/useSubApp'
import { showToast } from '../composables/useToast'

const app = useSubApp()
const methods = [
  { kind: 'wechat', name: '微信', label: '微信号' },
  { kind: 'alipay', name: '支付宝', label: '支付宝账号' },
]
const form = reactive({})
const loading = ref(true)
const loadError = ref('')
const uploading = ref('')
const busy = computed(() => app.payoutSettingsLoading.value || Boolean(uploading.value))
const preview = ref(null)
const previewURL = ref('')
const previewTitle = ref('')

function showPreview(blob, title) {
  if (!blob || preview.value.open) return
  previewURL.value = URL.createObjectURL(blob)
  previewTitle.value = title
  preview.value.showModal()
}

function clearPreview() {
  if (previewURL.value) URL.revokeObjectURL(previewURL.value)
  previewURL.value = ''
}

async function load() {
  loading.value = true
  loadError.value = ''
  const result = await app.fetchPayoutSettings()
  if (result.ok) Object.assign(form, app.payoutSettings.value)
  else loadError.value = '收款信息加载失败'
  loading.value = false
}

async function save() {
  if (busy.value) return
  const result = await app.updatePayoutSettings({ ...form })
  if (result.ok) Object.assign(form, app.payoutSettings.value)
  showToast(result.message, result.ok ? 'success' : 'error')
}

async function upload(kind, event) {
  const input = event.target
  const file = input.files?.[0]
  input.value = ''
  if (!file || busy.value) return
  if (file.size > 5 * 1024 * 1024) {
    showToast('收款码图片不能超过 5 MB', 'error')
    return
  }
  uploading.value = kind
  try {
    const result = await app.uploadPayoutQRCode(kind, file)
    if (!result.ok) {
      showToast(result.message, 'error')
      return
    }
    form[kind + '_qr_code_url'] = result.url
    form[kind + '_qr_code_proxy_path'] = result.proxy_path
    // The upload already persists the code. Only send a second request for edited accounts.
    if (methods.some(({ kind }) => form[kind + '_account'] !== app.payoutSettings.value[kind + '_account'])) {
      const saved = await app.updatePayoutSettings({ ...form })
      if (!saved.ok) {
        showToast('收款码已上传，账号保存失败，请重试', 'error')
        return
      }
      Object.assign(form, app.payoutSettings.value)
    }
    showToast('收款码已保存', 'success')
  } finally {
    uploading.value = ''
  }
}

onMounted(load)
onBeforeUnmount(clearPreview)
</script>

<template>
  <div class="overview-page">
    <p v-if="loading" class="notice" role="status">加载中…</p>
    <p v-else-if="loadError" class="notice" role="alert">
      {{ loadError }} <button class="text-link-button" @click="load">重试</button>
    </p>
    <form v-else class="payout-form" @submit.prevent="save">
      <section v-for="{ kind, name, label } in methods" :key="kind" class="payout-col" :aria-label="name + '收款'">
        <h2>
          <svg v-if="kind === 'wechat'" class="brand" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#07b866"/>
            <path fill="white" d="M14 6.4c5 0 9 3.3 9 7.2v.4a9 9 0 0 0-3-.5c-4.3 0-7.8 2.8-7.8 6.5v.8a10 10 0 0 1-2.1-.6l-3.2 1.7.9-3.1A6.6 6.6 0 0 1 5 13.6c0-4 4-7.2 9-7.2Z"/>
            <path fill="white" d="M20 14.6c3.9 0 7 2.4 7 5.5 0 1.7-.9 3-2.3 4l.6 2.3-2.5-1.2c-.9.3-1.8.5-2.8.5-3.8 0-6.9-2.5-6.9-5.6s3.1-5.5 6.9-5.5Z"/>
            <g fill="#07b866"><circle cx="11" cy="12" r="1.1"/><circle cx="17" cy="12" r="1.1"/><circle cx="17.6" cy="19" r=".9"/><circle cx="22.3" cy="19" r=".9"/></g>
          </svg>
          <svg v-else class="brand" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#1677ff"/>
            <!-- Ant Design Icons · AlipayOutlined (MIT) -->
            <path fill="white" fill-rule="evenodd" transform="translate(3.2 3.2) scale(.025)" d="M557.2 129a6.68 6.68 0 016.72 6.65V250.2h243.8a6.74 6.74 0 016.65 6.84c.02 23.92-6.05 54.69-19.85 54.69H563.94v81.1h166.18c7.69 0 13.8 6.51 13.25 14.18l-.11 1.51c-.7 90.2-30.63 180.64-79.52 259.65l8.71 3.82c77.3 33.48 162.15 60.85 267.15 64.14a21.08 21.08 0 0120.38 22.07l-.2 3.95c-3.34 59.57-20 132.85-79.85 132.85-8.8 0-17.29-.55-25.48-1.61-78.04-9.25-156.28-57.05-236.32-110.27l-17.33-11.57-13.15-8.83a480.83 480.83 0 01-69.99 57.25 192.8 192.8 0 01-19.57 11.08c-65.51 39.18-142.21 62.6-227.42 62.62-118.2 0-204.92-77.97-206.64-175.9l-.03-2.95.03-1.7c1.66-98.12 84.77-175.18 203-176.72l3.64-.03c102.92 0 186.66 33.54 270.48 73.14l.44.38 1.7-3.47c21.27-44.14 36.44-94.95 42.74-152.06h-324.8a6.64 6.64 0 01-6.63-6.62c-.04-21.86 6-54.91 19.85-54.91h162.1v-81.1H191.92a6.71 6.71 0 01-6.64-6.85c-.01-22.61 6.06-54.68 19.86-54.68h231.4v-64.85l.02-1.99c.9-30.93 23.72-54.36 120.64-54.36M256.9 619c-74.77 0-136.53 39.93-137.88 95.6l-.02 1.26.08 3.24a92.55 92.55 0 001.58 13.64c20.26 96.5 220.16 129.71 364.34-36.59l-8.03-4.72C405.95 650.11 332.94 619 256.9 619"/>
          </svg>
          {{ name }}收款
        </h2>

        <label class="account">
          {{ label }}
          <input v-model.trim="form[kind + '_account']" :placeholder="'请输入' + label" type="text"
            maxlength="120" :disabled="busy" autocomplete="off" />
        </label>

        <div class="code-row">
          <WithdrawalCode v-if="form[kind + '_qr_code_proxy_path']" :path="form[kind + '_qr_code_proxy_path']"
            :name="name + '收款码'" @preview="showPreview" />
          <label v-else class="empty-code" :for="'code-' + kind" aria-hidden="true">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
              <rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h4m-7 0v4h3m4 0h.01M21 14h.01"/>
            </svg>
          </label>
          <div class="code-actions">
            <strong>{{ name }}收款码</strong>
            <small>PNG、JPG 或 WebP，最大 5 MB</small>
            <label class="upload" :class="{ disabled: busy }">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/></svg>
              {{ uploading === kind ? '上传中…' : form[kind + '_qr_code_proxy_path'] ? '更换图片' : '上传图片' }}
              <input :id="'code-' + kind" type="file" :aria-label="'上传' + name + '收款码'"
                accept="image/png,image/jpeg,image/webp" :disabled="busy" @change="upload(kind, $event)" />
            </label>
          </div>
        </div>
      </section>
      <footer>
        <button type="submit" :disabled="busy">{{ app.payoutSettingsLoading.value ? '保存中…' : '保存设置' }}</button>
      </footer>
    </form>

    <dialog ref="preview" :aria-label="previewTitle" @click.self="preview.close()" @close="clearPreview">
      <img v-if="previewURL" :src="previewURL" :alt="previewTitle" />
      <form method="dialog"><button class="secondary-button">关闭</button></form>
    </dialog>
  </div>
</template>

<style scoped>
.overview-page { --blue: #206cea; }
.notice { margin: 24px 0; color: var(--text-secondary); }
.payout-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  row-gap: 30px;
  margin-top: 22px;
  --gap: clamp(20px, 3vw, 40px);
}
.payout-col:first-child { padding-right: var(--gap); }
.payout-col + .payout-col { border-left: 1px solid var(--border-color); padding-left: var(--gap); }
h2 { display: flex; gap: 10px; align-items: center; font-size: 17px; margin: 0 0 23px; }
.brand { width: 30px; height: 30px; }
.account { display: grid; gap: 9px; font-weight: 500; }
.account input { height: 44px; padding-inline: 14px; border-radius: 11px; font-weight: 400; }
.account input::placeholder { color: var(--text-tertiary); }
.code-row {
  display: grid;
  grid-template-columns: clamp(118px, 34%, 148px) 1fr;
  gap: clamp(14px, 2vw, 24px);
  align-items: center;
  margin-top: 24px;
}
.empty-code {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  border: 1px dashed var(--border-strong);
  border-radius: 12px;
  color: var(--text-tertiary);
  cursor: pointer;
}
.empty-code:hover { border-color: var(--blue); color: var(--blue); }
.code-row svg { width: 17px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.empty-code svg { width: 34px; stroke-width: 1.4; }
.code-actions strong { font-weight: 500; }
.code-actions small { display: block; color: var(--text-secondary); line-height: 1.6; font-size: 12px; margin: 5px 0 12px; }
.upload, footer button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border-radius: 10px;
  font-weight: 500;
  white-space: nowrap;
}
.upload {
  position: relative;
  height: 36px;
  padding: 0 13px;
  background: white;
  border: 1px solid var(--border-color);
  font-size: 13px;
  overflow: hidden;
  cursor: pointer;
}
.upload input { position: absolute; inset: 0; height: 100%; opacity: 0; cursor: inherit; }
.upload:hover, .upload:focus-within { border-color: var(--blue); color: var(--blue); }
.upload.disabled { opacity: .6; cursor: not-allowed; }
footer { grid-column: 1 / -1; display: flex; justify-content: flex-end; border-top: 1px solid var(--border-color); padding-top: 20px; }
footer button { color: white; background: var(--blue); padding: 0 20px; border: 0; min-height: 40px; }
footer button:hover:not(:disabled) { background: #185dce; }
dialog { padding: 16px; border: 0; border-radius: 16px; }
dialog::backdrop { background: rgb(16 24 40 / 35%); }
dialog img { display: block; max-width: min(78vw, 420px); max-height: 70dvh; object-fit: contain; margin-bottom: 14px; }
dialog button { display: block; margin: auto; }
@media (max-width: 900px) {
  .payout-form { grid-template-columns: minmax(0, 1fr); row-gap: 24px; margin-top: 14px; }
  .payout-col:first-child { padding-right: 0; }
  .payout-col + .payout-col { border-left: 0; padding: 24px 0 0; border-top: 1px solid var(--border-color); }
  h2 { margin-bottom: 16px; }
  .code-row { margin-top: 18px; }
  .account input { font-size: 16px; }
  .upload { height: 40px; }
  footer button { width: 100%; height: 44px; }
}
</style>
