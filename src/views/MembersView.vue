<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useSubApp } from '../composables/useSubApp'
import { showToast } from '../composables/useToast'

const app = useSubApp()
const tabs = [
  { label: '直属成员', path: '/api/sub-accounts' },
  { label: '提现审核', path: '/api/sub-accounts/withdraw-requests' },
  { label: '分成记录', path: '/api/sub-accounts/revenue-shares?scope=invited' },
  { label: '联系方式', path: '/api/parent-contact?scope=self' },
]
const tab = ref(0)
const page = ref(1)
const total = ref(0)
const items = ref([])
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / 10)))
const contact = ref({})
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const edit = ref(null)
let revision = 0
const preview = ref(null)
const previewURL = ref('')
const previewName = ref('')
function clearPreview() {
  if (previewURL.value) URL.revokeObjectURL(previewURL.value)
  previewURL.value = ''
}
onBeforeUnmount(() => {
  revision++
  clearPreview()
})

async function request(path, method, body) {
  const response = await app.authFetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body && JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.message || '操作失败')
  return data
}

async function load() {
  const current = ++revision
  error.value = ''
  loading.value = true
  edit.value = null
  let path = tabs[tab.value].path
  if (tab.value !== 3) path += (path.includes('?') ? '&' : '?') + `page=${page.value}&page_size=10`
  try {
    const data = await request(path, 'GET')
    if (current !== revision) return
    items.value = data.items || []
    total.value = Number(data.total || 0)
    if (tab.value === 3) contact.value = data
  } catch (e) {
    if (current === revision) error.value = e.message
  } finally {
    if (current === revision) loading.value = false
  }
}

watch([tab, page], load, { immediate: true })

async function save(path, payload, method = 'PATCH') {
  if (saving.value) return
  saving.value = true
  try {
    const data = await request(path, method, payload)
    showToast(data.message || '已保存', 'success')
    await load()
  } catch (e) {
    showToast(e.message, 'error')
  } finally {
    saving.value = false
  }
}

function review(item, approve) {
  const action = approve ? '通过' : '拒绝'
  const detail = approve ? '通过后，该金额将从对方钱包转入你的钱包。' : ''
  if (!window.confirm(`确认${action} ${item.user_name} 的 ${app.formatMoney(item.amount)} 提现申请？${detail}`)) return
  save(`/api/sub-accounts/withdraw-requests/${item.id}/${approve ? 'approve' : 'reject'}`, {}, 'POST')
}

async function openCode(path, title = '收款码') {
  const current = revision
  try {
    const blob = await app.fetchParentContactImage(path)
    if (current !== revision || !preview.value || preview.value.open) return
    previewName.value = title
    previewURL.value = URL.createObjectURL(blob)
    preview.value.showModal()
  } catch {
    clearPreview()
    showToast('图片加载失败', 'error')
  }
}

async function uploadContact(event) {
  const file = event.target.files?.[0]
  if (!file || saving.value) return
  const body = new FormData()
  body.append('file', file)
  saving.value = true
  try {
    const response = await app.authFetch('/api/parent-contact/upload', {method: 'POST', body})
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || '上传失败')
    contact.value.wechat_image_proxy_path = data.proxy_path
    showToast('微信图片已更新', 'success')
  } catch (e) {
    showToast(e.message, 'error')
  } finally {
    event.target.value = ''
    saving.value = false
  }
}
</script>

<template>
  <main class="members">
    <RouterLink class="text-link-button" to="/app/me">‹ 我的</RouterLink>
    <h1>直属子账户管理</h1>
    <nav aria-label="管理内容">
      <button v-for="(item, index) in tabs" :key="item.path" :aria-pressed="tab === index"
        :disabled="saving" @click="tab = index; page = 1">{{ item.label }}</button>
    </nav>
    <p v-if="loading">加载中…</p>
    <p v-else-if="error" role="alert">{{ error }} <button class="text-link-button" @click="load">重试</button></p>
    <form v-else-if="tab === 3" class="form-grid" @submit.prevent="save('/api/parent-contact', {
      wechat_account: contact.wechat_account, qq_group_url: contact.qq_group_url,
      require_contact_main_for_withdraw: contact.require_contact_main_for_withdraw,
    })">
      <p>以下联系方式会展示给你直接邀请的成员。</p>
      <label><span>微信号</span><input v-model.trim="contact.wechat_account" maxlength="120" /></label>
      <label><span>微信图片（选择后立即上传）</span><input type="file" accept="image/png,image/jpeg,image/webp" :disabled="saving" @change="uploadContact" /></label>
      <button v-if="contact.wechat_image_proxy_path" type="button" class="text-link-button" @click="openCode(contact.wechat_image_proxy_path, '微信图片')">查看微信图片</button>
      <label><span>QQ 群链接</span><input v-model.trim="contact.qq_group_url" type="url" placeholder="https://qm.qq.com/q/…" /></label>
      <div><label class="check"><input v-model="contact.require_contact_main_for_withdraw" type="checkbox" />提交提现后提醒成员联系我</label></div>
      <button class="primary-button" :disabled="saving">保存</button>
    </form>
    <template v-else>
      <p v-if="tab === 0">共 {{ total }} 人。你只参与直属成员的 Key 收益分成。</p>
      <p v-if="!items.length">{{ ['暂时没有直属成员', '暂无提现申请', '暂无分成记录'][tab] }}</p>
      <article v-for="item in items" :key="item.id">
        <template v-if="tab === 0">
          <div>
            <strong>{{ item.remark || item.name }}</strong>
            <p>{{ item.email || item.name }} · {{ item.provider_key_count }} 把 Key</p>
            <p>我的分成 {{ Number((item.revenue_share_rate * 100).toFixed(4)) }}% · 累计 {{ app.formatMoney(item.parent_total_income) }}</p>
          </div>
          <button class="text-link-button" :disabled="saving" @click="edit = {id: item.id, remark: item.remark, rate: Number((item.revenue_share_rate * 100).toFixed(4))}">编辑</button>
          <form v-if="edit?.id === item.id" class="form-grid" @submit.prevent="save('/api/sub-accounts/' + item.id, {remark: edit.remark, revenue_share_rate: edit.rate / 100})">
            <label><span>备注</span><input v-model.trim="edit.remark" maxlength="120" /></label>
            <label><span>我的分成比例（%）</span><input v-model.number="edit.rate" required type="number" min="0" max="100" step="0.0001" /></label>
            <div class="actions">
              <button class="primary-button" :disabled="saving">保存</button>
              <button type="button" class="text-link-button" @click="edit = null">取消</button>
            </div>
          </form>
        </template>
        <template v-else-if="tab === 1">
          <div>
            <strong>{{ item.user_name }} · {{ app.formatMoney(item.amount) }}</strong>
            <p>{{ item.user_email }} · {{ app.formatDateTime(item.created_at) }}</p>
            <p>{{ item.remark }}</p>
            <template v-if="item.status === 'pending'">
              <p v-if="item.wechat_account">微信 {{ item.wechat_account }}</p>
              <p v-if="item.alipay_account">支付宝 {{ item.alipay_account }}</p>
              <div class="actions">
                <button v-if="item.wechat_qr_code_proxy_path" class="text-link-button" @click="openCode(item.wechat_qr_code_proxy_path)">微信收款码</button>
                <button v-if="item.alipay_qr_code_proxy_path" class="text-link-button" @click="openCode(item.alipay_qr_code_proxy_path)">支付宝收款码</button>
              </div>
            </template>
          </div>
          <div v-if="item.status === 'pending'" class="actions">
            <button class="text-link-button danger" :disabled="saving" @click="review(item, false)">拒绝</button>
            <button class="primary-button" :disabled="saving" @click="review(item, true)">通过</button>
          </div>
          <span v-else>{{ item.status === 'approved' ? '已通过' : '已拒绝' }}</span>
        </template>
        <template v-else>
          <div><strong>{{ item.sub_user_name }}</strong><p>{{ app.formatDateTime(item.hour_bucket) }} · {{ item.request_count }} 次调用</p></div>
          <strong>分成 {{ app.formatMoney(item.parent_share) }}</strong>
        </template>
      </article>
      <footer v-if="pageCount > 1">
        <button class="text-link-button" :disabled="page === 1 || saving" @click="page--">上一页</button>
        {{ page }} / {{ pageCount }}
        <button class="text-link-button" :disabled="page >= pageCount || saving" @click="page++">下一页</button>
      </footer>
    </template>
    <dialog ref="preview" :aria-label="previewName" @close="clearPreview">
      <img v-if="previewURL" :src="previewURL" :alt="previewName" />
      <form method="dialog"><button class="secondary-button">关闭</button></form>
    </dialog>
  </main>
</template>

<style scoped>
.members { max-width: 760px; margin: auto; padding: 16px 0 48px; font-size: 14px; }
h1 { font-size: 22px; margin: 18px 0; }
nav, article, .actions, footer, .form-grid label.check { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
nav { gap: 0; margin: 12px 0 24px; border-bottom: 1px solid var(--border-color); }
nav button { background: none; border: 0; padding: 12px 0; flex: 1; font-size: 13px; color: var(--text-secondary); border-bottom: 2px solid transparent; }
nav button[aria-pressed="true"] { color: #1674ce; border-bottom-color: currentColor; font-weight: 600; }
p { color: var(--text-secondary); line-height: 1.6; margin: 6px 0; }
article { justify-content: space-between; padding: 18px 0; border-bottom: 1px solid var(--border-color); }
article > div { min-width: 0; overflow-wrap: anywhere; }
.form-grid { flex-basis: 100%; }
.form-grid > button { justify-self: start; }
.form-grid .check input { width: 18px; height: 18px; }
footer { justify-content: center; margin-top: 24px; }
dialog { border: 0; border-radius: 16px; text-align: center; }
dialog img { display: block; max-width: min(70vw, 360px); max-height: 70vh; margin-bottom: 12px; }
</style>
