<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from '../composables/useToast'
import { useSubApp } from '../composables/useSubApp'
import ProviderKeyHelp from '../components/ProviderKeyHelp.vue'

const props = defineProps({ dialog: Boolean })
const emit = defineEmits(['close', 'created'])
const app = useSubApp()
const router = useRouter()
const suffix = crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase()
const defaultRemark = `百炼-${suffix}`
const form = reactive({ remark: defaultRemark, api_key: '', base_url: '' })
let disposed = false

const openSetting = ref(null)
const settingInput = ref(null)
function bindSettingInput(input) {
  if (input) settingInput.value = input
}
const ratioPercent = ref(84)
const settings = computed(() => [
  { id: 'remark', label: '备注', value: form.remark || defaultRemark },
  { id: 'ratio', label: '收益倍率', value: ratioPercent.value + '%' },
])

async function toggleSetting(id) {
  if (openSetting.value && !settingInput.value.reportValidity()) return
  if (!form.remark) form.remark = defaultRemark
  openSetting.value = openSetting.value === id ? null : id
  if (!openSetting.value) return
  await nextTick()
  settingInput.value?.focus()
  settingInput.value?.select()
}

const proxyIP = ref('')
const sshUser = ref('')
const sshPassword = ref('')
const useProxy = computed(() => Boolean(proxyIP.value || sshUser.value || sshPassword.value))

const createLabel = computed(() => {
  if (!app.providerKeyLoading.value) return '创建'
  return useProxy.value ? '安装并验证中…' : '创建中…'
})

function clearProxy() {
  proxyIP.value = ''
  sshUser.value = ''
  sshPassword.value = ''
}

function clearCreateSecrets() {
  clearProxy()
  form.api_key = ''
  disposed = true
}
onBeforeUnmount(clearCreateSecrets)

onMounted(() => {
  if (!props.dialog) window.scrollTo(0, 0)
})

function close() {
  if (app.providerKeyLoading.value) return
  if (props.dialog) {
    emit('close')
  } else if (window.history.state?.back === '/app/provider-keys') {
    router.back()
  } else {
    router.replace({ name: 'sub-provider-keys' })
  }
}

async function handleCreate() {
  if (app.providerKeyLoading.value) return
  if (!form.remark) form.remark = defaultRemark
  const proxy = useProxy.value
    ? { ip: proxyIP.value, ssh_username: sshUser.value, ssh_password: sshPassword.value }
    : null
  sshPassword.value = ''
  const result = await app.createProviderKey({ ...form, ratio: ratioPercent.value / 100 }, proxy)
  if (disposed) return
  if (result.ok) {
    showToast(result.message || '创建成功', 'success')
    close()
    emit('created')
  } else {
    showToast(result.message || '创建失败', 'error')
  }
}
</script>

<template>
  <div
    :class="dialog ? 'dialog-card create-dialog' : 'create-page'"
    :role="dialog ? 'dialog' : 'main'"
    aria-label="添加百炼 Key"
  >
    <header :class="dialog ? 'dialog-header' : 'page-header'">
      <button type="button" class="dialog-close-icon" :disabled="app.providerKeyLoading.value"
        :aria-label="dialog ? '关闭' : '返回 Key 列表'" @click="close">
        <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path :d="dialog ? 'M5 5l14 14M19 5L5 19' : 'M15 5l-7 7 7 7'" />
        </svg>
      </button>
      <h1 v-if="!dialog">添加百炼 Key</h1>
      <button type="submit" form="provider-create-form" class="primary-button provider-dialog-submit"
        :disabled="app.providerKeyLoading.value">
        {{ createLabel }}
      </button>
    </header>

    <form id="provider-create-form" class="form-grid provider-dialog-form" @submit.prevent="handleCreate">
      <fieldset class="create-fields" :disabled="app.providerKeyLoading.value">
        <section class="key-section">
          <h2 class="section-title">
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none"
              stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M13 14a6 6 0 1 0-3-3l-8 8v3h4v-3h3v-3h2z" />
              <circle cx="16.5" cy="7.5" r="1" />
            </svg>
            Key 信息
            <ProviderKeyHelp />
          </h2>
          <label>
            <span>阿里云百炼 API Key</span>
            <input
              v-model.trim="form.api_key"
              type="password"
              required
              autocomplete="off"
              placeholder="sk-ws-***"
            />
          </label>

          <label>
            <span>API Host</span>
            <input
              v-model.trim="form.base_url"
              type="text"
              placeholder="***.maas.aliyuncs.com"
              autocapitalize="none"
              spellcheck="false"
            />
          </label>

          <div class="key-settings">
            <div v-for="setting in settings" :key="setting.id" class="setting-row">
              <svg class="setting-icon" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"
                fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <template v-if="setting.id === 'remark'">
                  <path d="M3 4a1 1 0 0 1 1-1h8l9 9a1.5 1.5 0 0 1 0 2l-7 7a1.5 1.5 0 0 1-2 0l-9-9Z" />
                  <circle cx="8" cy="8" r="1.3" />
                </template>
                <template v-else>
                  <path d="M5 19 19 5" />
                  <circle cx="7" cy="7" r="2.6" />
                  <circle cx="17" cy="17" r="2.6" />
                </template>
              </svg>
              <button v-if="openSetting !== setting.id" class="setting-toggle" type="button"
                @click="toggleSetting(setting.id)">
                {{ setting.label }}
                <span class="setting-value">{{ setting.value }}</span>
                <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none"
                  stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m15 5 4 4M4 20l4.5-1L21 6.5a1.4 1.4 0 0 0 0-2L19.5 3a1.4 1.4 0 0 0-2 0L5 15.5Z" />
                </svg>
              </button>
              <template v-else>
                <label :for="'edit-' + setting.id">{{ setting.label }}</label>
                <div class="inline-editor" @keydown.enter.prevent="toggleSetting(setting.id)">
                  <input v-if="setting.id === 'remark'" id="edit-remark" :ref="bindSettingInput"
                    v-model.trim="form.remark" type="text" maxlength="80" autocomplete="off"
                    enterkeyhint="done" :placeholder="defaultRemark" @blur="form.remark ||= defaultRemark" />
                  <template v-else>
                    <input id="edit-ratio" :ref="bindSettingInput" v-model.number="ratioPercent" type="number"
                      inputmode="numeric" min="1" max="84" step="1" enterkeyhint="done" required />
                    <span>%</span>
                  </template>
                </div>
                <button class="text-link-button" type="button" @click="toggleSetting(setting.id)">完成</button>
              </template>
            </div>
            <p v-if="openSetting === 'ratio'" class="hint-text">可填写 1% 到 84% 之间的整数。倍率越低，调度优先级越高。</p>
          </div>
        </section>

        <section class="proxy-section">
          <div class="proxy-heading">
            <h2 class="section-title">
              <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none"
                stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="3" width="20" height="7" rx="2" />
                <rect x="2" y="14" width="20" height="7" rx="2" />
                <path d="M6 6.5h1M6 17.5h1" />
              </svg>
              专用代理 <small>可选</small>
            </h2>
            <button v-if="useProxy" class="text-link-button" type="button" @click="clearProxy">清空代理</button>
          </div>
          <div class="proxy-fields">
            <div class="proxy-host">
              <label>
                <span>服务器公网 IP</span>
                <input v-model.trim="proxyIP" type="text" :required="useProxy" maxlength="15" inputmode="decimal"
                  placeholder="公网 IPv4 地址" autocomplete="off" />
              </label>
              <label>
                <span>SSH 账号</span>
                <input v-model.trim="sshUser" type="text" :required="useProxy" maxlength="80" placeholder="登录用户名"
                  autocomplete="off" autocapitalize="none" spellcheck="false" />
              </label>
            </div>
            <label>
              <span>SSH 密码</span>
              <input v-model="sshPassword" type="password" :required="useProxy" maxlength="512"
                autocomplete="new-password" placeholder="密码" />
            </label>
          </div>
        </section>
      </fieldset>
    </form>
  </div>
</template>

<style scoped>
.hint-text {
  margin: 0;
  color: var(--text-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.provider-dialog-submit {
  min-height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  background: #2783de;
  box-shadow: none;
  font-weight: 400;
}

.provider-dialog-submit:hover:not(:disabled) {
  background: #1f72c6;
  transform: none;
  box-shadow: none;
}

.create-dialog {
  max-height: calc(100dvh - 48px);
  padding-top: 0;
}

.create-dialog .dialog-header {
  position: sticky;
  z-index: 1;
  top: 0;
  padding: 16px 0 12px;
  margin-bottom: 8px;
  background: var(--surface-color);
}

.create-fields,
.key-section,
.proxy-fields,
.proxy-section {
  display: grid;
  min-width: 0;
  gap: 12px;
}

.create-fields {
  padding: 0;
  border: 0;
  margin: 0;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 24px;
}

.section-title small {
  font-size: 12px;
  color: var(--text-secondary);
  font-weight: 400;
  background: var(--surface-hover);
  border-radius: 6px;
  padding: 0 7px;
  line-height: 21px;
}

.key-settings {
  min-width: 0;
}

.setting-row,
.setting-toggle,
.inline-editor {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 9px;
}

.setting-row {
  position: relative;
  min-height: 46px;
  font-size: 14px;
  color: var(--text-primary);
  white-space: nowrap;
}

.setting-row + .setting-row {
  border-top: 1px solid var(--border-color);
}

.setting-icon {
  color: var(--text-secondary);
  flex: none;
}

.setting-toggle {
  flex: 1;
  min-height: 45px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: inherit;
}

.setting-toggle::before {
  content: '';
  position: absolute;
  inset: 0;
}

.setting-value {
  margin-left: auto;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}

.setting-toggle svg {
  color: var(--accent);
  flex: none;
}

.inline-editor {
  flex: 1;
  justify-content: flex-end;
  gap: 4px;
}

.inline-editor input {
  min-width: 0;
  min-height: 40px;
  padding: 0 2px;
  background: transparent;
  border: 0;
  box-shadow: none;
  text-align: right;
}

.inline-editor input[type='number'] {
  width: 5ch;
}

.setting-row .text-link-button {
  min-height: 44px;
  min-width: 40px;
  text-align: right;
}

.proxy-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.proxy-host {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 10px;
}

.proxy-host label, .proxy-host input {
  min-width: 0;
}

@media (min-width: 800px) {
  .create-dialog {
    width: min(100%, 920px);
    padding: 0 28px 26px;
  }

  .create-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0;
  }

  .key-section,
  .proxy-fields,
  .proxy-section {
    align-content: start;
    gap: 16px;
  }

  .create-dialog .key-section {
    padding-right: 26px;
    overflow-wrap: anywhere;
  }

  .create-dialog .proxy-section {
    border-left: 1px solid var(--border-color);
    padding: 0 0 0 26px;
  }

  .proxy-host {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
}

@media (max-width: 480px) {
  .proxy-host { grid-template-columns: minmax(0, 1fr); }
  .create-dialog input { font-size: 16px; }
}

.provider-dialog-form label > span {
  font-weight: 400;
}

.provider-dialog-form input[type='number'] {
  appearance: textfield;
  -moz-appearance: textfield;
}

.provider-dialog-form input::-webkit-inner-spin-button,
.provider-dialog-form input::-webkit-outer-spin-button {
  -webkit-appearance: none;
}

.create-page {
  width: min(100%, 920px);
  margin: 0 auto;
  padding-bottom: calc(28px + env(safe-area-inset-bottom, 0px));
}

.page-header {
  display: flex;
  align-items: center;
  gap: 8px;
  position: sticky;
  top: 0;
  z-index: 2;
  padding: calc(10px + env(safe-area-inset-top, 0px)) 16px 10px 10px;
  background: var(--bg-color);
}

.page-header h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.page-header .dialog-close-icon {
  background: transparent;
  width: 40px;
  height: 42px;
  color: var(--text-primary);
}

.page-header svg {
  width: 22px;
  height: 22px;
}

.page-header .provider-dialog-submit {
  margin-left: auto;
  min-height: 38px;
  font-size: 14px;
  min-width: 68px;
  white-space: nowrap;
}

.create-page form {
  margin: 10px 18px 0;
  min-width: 0;
}

.create-page .create-fields {
  grid-template-columns: minmax(0, 1fr);
  gap: 28px;
  overflow-wrap: anywhere;
}

.create-page .section-title small {
  background: transparent;
  padding: 0;
}

.create-page input {
  font-size: 16px;
  scroll-margin-top: 88px;
}

@media (min-width: 800px) {
  .create-page .create-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 36px;
  }
}
</style>
