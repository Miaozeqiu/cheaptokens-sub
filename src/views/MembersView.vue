<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { onBeforeRouteUpdate, useRouter } from 'vue-router'
import { memberLocation, memberSections as tabs } from '../router/memberSections'
import DirectMemberList from '../components/DirectMemberList.vue'
import WithdrawalReview from '../components/WithdrawalReview.vue'
import WithdrawalTable from '../components/WithdrawalTable.vue'
import ReviewBadge from '../components/ReviewBadge.vue'
import { usePendingReviews } from '../composables/usePendingReviews'
import { filterLegacyWithdrawals, withdrawalQuery, withdrawalStatuses } from '../utils/withdrawalQuery'
import { useSubApp } from '../composables/useSubApp'
import { showToast } from '../composables/useToast'

const app = useSubApp()
const { count: pendingReviews, reviewed } = usePendingReviews()
const router = useRouter()
const inviteCode = computed(() => app.currentUser.value?.provider_invite_code || '')
const inviteLink = computed(() => {
  const url = new URL(router.resolve({ path: '/login', query: { invite_code: inviteCode.value } }).href, window.location.origin)
  return url.href
})

async function copyInvitation(value, label) {
  try {
    await navigator.clipboard.writeText(value)
    showToast(label + '已复制', 'success')
  } catch {
    window.prompt('请手动复制' + label, value)
  }
}

const pageSize = 10
const props = defineProps({ sectionIndex: { type: Number, default: 0 } })
const tab = computed(() => tabs[props.sectionIndex])
const page = ref(1)
const total = ref(0)
const items = ref([])
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const visiblePages = computed(() => {
  const count = Math.min(5, pageCount.value)
  const first = Math.max(1, Math.min(page.value - 2, pageCount.value - count + 1))
  return Array.from({ length: count }, (_, i) => first + i)
})
function goToPage(target) {
  if (saving.value || target === page.value || target < 1 || target > pageCount.value) return
  page.value = target
  window.scrollTo({ top: 0, behavior: 'instant' })
}
const contact = ref({})
const loading = ref(false)
const saving = ref(false)
const error = ref('')
let revision = 0
let thumbnailBlob
const thumbnail = ref('')
const thumbnailError = ref(false)
const uploading = ref(false)
const thumbnailRevision = ref(0)
const imagePath = computed(() => tab.value.section === 'contact' && contact.value.wechat_image_proxy_path)
watch([imagePath, thumbnailRevision], async ([path], _, onCleanup) => {
  thumbnailBlob = null
  thumbnail.value = ''
  thumbnailError.value = false
  if (!path) return
  const controller = new AbortController()
  onCleanup(() => {
    controller.abort()
    if (thumbnail.value) URL.revokeObjectURL(thumbnail.value)
  })
  try {
    const blob = await app.fetchParentContactImage(path, controller.signal)
    if (controller.signal.aborted) return
    thumbnailBlob = blob
    thumbnail.value = URL.createObjectURL(blob)
  } catch {
    if (!controller.signal.aborted) thumbnailError.value = true
  }
})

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

const status = ref('')
const search = ref('')
const keyword = ref('')
const days = ref(0)
const filtered = computed(() => Boolean(status.value || keyword.value || days.value))

watch(search, (value, _, onCleanup) => {
  const timer = setTimeout(() => { keyword.value = value.trim() }, value.trim() ? 300 : 0)
  onCleanup(() => clearTimeout(timer))
})

function resetFilters() {
  status.value = search.value = keyword.value = ''
  days.value = 0
}

let supportsWithdrawalFilters
async function withdrawalPage(path, current) {
  const params = withdrawalQuery({ status: status.value, keyword: keyword.value, days: days.value })
  const advanced = params.has('keyword') || params.has('start_at')
  if (!advanced || supportsWithdrawalFilters !== false) {
    params.set('page', page.value)
    params.set('page_size', pageSize)
    const data = await request(`${path}?${params}`, 'GET')
    if (current !== revision) return data
    supportsWithdrawalFilters = Boolean(data.filters_applied)
    if (!advanced || supportsWithdrawalFilters) return data
  }
  const byStatus = params.get('status') || ''
  return filterLegacyWithdrawals(
    n => request(`${path}?page=${n}&page_size=50&status=${byStatus}`, 'GET'),
    params, page.value, pageSize, () => current === revision,
  )
}

async function load() {
  const current = ++revision
  error.value = ''
  loading.value = true
  let path = tab.value.path
  if (tab.value.section === '') path += `?page=${page.value}&page_size=${pageSize}`
  try {
    const data = tab.value.section === 'withdrawals' ? await withdrawalPage(path, current) : await request(path, 'GET')
    if (current !== revision) return
    items.value = data.items || []
    total.value = Number(data.total || 0)
    if (tab.value.section === 'contact') contact.value = data
    if (tab.value.section === 'withdrawals' && page.value > pageCount.value) page.value = pageCount.value
  } catch (e) {
    if (current === revision) error.value = e.message
  } finally {
    if (current === revision) loading.value = false
  }
}

onBeforeRouteUpdate(() => !saving.value)
watch(tab, () => {
  resetFilters()
  page.value = 1
  window.scrollTo({ top: 0, behavior: 'instant' })
})
watch([status, keyword, days], () => { page.value = 1 })
watch([tab, page, status, keyword, days], load, { immediate: true })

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

async function saveMember(id, payload) {
  saving.value = true
  try {
    const updated = await request('/api/sub-accounts/' + id, 'PATCH', payload)
    const member = items.value.find(item => item.id === id)
    if (member) {
      member.remark = updated.remark ?? payload.remark
      member.revenue_share_rate = updated.revenue_share_rate ?? payload.revenue_share_rate
    }
    showToast('已保存', 'success')
  } finally {
    saving.value = false
  }
}

const reviewItem = ref(null)
const reviewError = ref('')
function closeReview() {
  reviewItem.value = null
  reviewError.value = ''
}
watch(tab, closeReview)
watch(pendingReviews, (_, previous) => {
  if (previous != null && tab.value.section === 'withdrawals' && !saving.value && !reviewItem.value) load()
})

async function review(approve, reason) {
  const item = reviewItem.value
  if (saving.value || item?.status !== 'pending' || (!approve && !reason)) return
  saving.value = true
  reviewError.value = ''
  try {
    const path = `/api/sub-accounts/withdraw-requests/${item.id}/${approve ? 'approve' : 'reject'}`
    const data = await request(path, 'POST', approve ? {} : { admin_remark: reason })
    reviewed()
    closeReview()
    showToast(data.message || (approve ? '已通过' : '已拒绝'), 'success')
    await load()
  } catch (e) {
    reviewError.value = e.message
  } finally {
    saving.value = false
  }
}

function openCode(blob, title) {
  if (!blob || !preview.value || preview.value.open) return
  previewName.value = title
  previewURL.value = URL.createObjectURL(blob)
  preview.value.showModal()
}

async function uploadContact(event) {
  const file = event.target.files?.[0]
  if (!file || saving.value) return
  const body = new FormData()
  body.append('file', file)
  uploading.value = true
  saving.value = true
  try {
    const response = await app.authFetch('/api/parent-contact/upload', {method: 'POST', body})
    const data = await response.json()
    if (!response.ok) throw new Error(data.message || '上传失败')
    contact.value.wechat_image_proxy_path = data.proxy_path
    thumbnailRevision.value++
    showToast('微信图片已更新', 'success')
  } catch (e) {
    showToast(e.message, 'error')
  } finally {
    uploading.value = false
    event.target.value = ''
    saving.value = false
  }
}
</script>

<template>
  <section class="members" :class="{ 'has-sidebar-nav': inviteCode }">
    <header class="page-heading">
      <h1><span class="mobile-title">下级用户</span><span class="section-title">{{ tab.label }}</span></h1>
      <div v-if="inviteCode" class="invitation">
        <button class="copy-code" type="button" title="复制邀请码" aria-label="复制邀请码" @click="copyInvitation(inviteCode, '邀请码')">
          邀请码 <code>{{ inviteCode }}</code>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2"/></svg>
        </button>
        <button class="invite-link" type="button" @click="copyInvitation(inviteLink, '邀请链接')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 14 4-4m-6 1-3 3a4 4 0 0 0 6 6l3-3m-4-10 3-3a4 4 0 0 1 6 6l-3 3"/></svg>
          复制邀请链接
        </button>
      </div>
    </header>

    <div class="management">
      <nav aria-label="管理内容">
        <button v-for="item in tabs" :key="item.path" type="button" :aria-pressed="tab.section === item.section"
          :disabled="saving" @click="router.push(memberLocation(item))">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon"/></svg>
          {{ item.label }}
          <ReviewBadge v-if="item.section === 'withdrawals'" :count="pendingReviews" />
        </button>
      </nav>
      <div v-if="tab.section === 'withdrawals'" class="filters" role="search" aria-label="筛选提现申请">
        <div class="status-options" role="group" aria-label="审核状态">
          <button v-for="(label, value) in { '': '全部', ...withdrawalStatuses }" :key="value"
            type="button" :aria-pressed="status === value" :disabled="saving" @click="status = value">{{ label }}</button>
        </div>
        <div class="criteria">
          <label class="search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
            <input v-model="search" type="search" maxlength="120" :disabled="saving"
              aria-label="搜索成员、邮箱或备注" placeholder="搜索成员、邮箱或备注" />
          </label>
          <label class="range">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></svg>
            <select v-model="days" :disabled="saving" aria-label="申请时间">
              <option :value="0">全部时间</option>
              <option :value="1">今天</option>
              <option :value="7">近 7 天</option>
              <option :value="30">近 30 天</option>
              <option :value="90">近 90 天</option>
            </select>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </label>
          <button type="button" class="reset" :disabled="saving || (!filtered && !search)" @click="resetFilters">重置</button>
        </div>
      </div>
      <div v-if="loading" class="notice" role="status">加载中…</div>
      <div v-else-if="error" class="notice" role="alert">
        {{ error }} <button class="text-link-button" @click="load">重试</button>
      </div>
      <form v-else-if="tab.section === 'contact'" class="contact" @submit.prevent="save('/api/parent-contact', {
        wechat_account: contact.wechat_account, qq_group_url: contact.qq_group_url,
        require_contact_main_for_withdraw: contact.require_contact_main_for_withdraw,
      })">
        <p class="contact-description">你直接邀请的成员可以查看以下联系方式。</p>
        <div class="contact-grid">
          <div class="accounts">
            <label class="field">
              <span class="field-label">
                <svg class="chat" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20.5 10a6.5 6.5 0 0 1 0 10l.6 2-3.1-1a8 8 0 0 1-2 .3c-4 0-7-2.7-7-6.3s3-6.3 7-6.3a8 8 0 0 1 4.5 1.3Z"/>
                  <path d="M6.5 16.5 3 18l.8-3.5A6.5 6.5 0 0 1 1.5 10C1.5 6 5 3 9.5 3c3.1 0 5.3 1.2 6.8 3.1M13.8 14h.1m4.2 0h.1"/>
                </svg>
                微信号
              </span>
              <input v-model.trim="contact.wechat_account" maxlength="120" placeholder="输入微信号" :disabled="saving && !uploading" />
            </label>
            <label class="field">
              <span class="field-label">
                <svg class="link" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 15 6-6m-5 0 4-4a4.2 4.2 0 0 1 6 6l-4 4m-2 0-4 4a4.2 4.2 0 0 1-6-6l4-4"/></svg>
                QQ 群链接
              </span>
              <input v-model.trim="contact.qq_group_url" type="url" placeholder="https://qm.qq.com/q/…" :disabled="saving && !uploading" />
            </label>
          </div>
          <div class="wechat">
            <span class="field-label">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="1.5"/><path d="m4 18 5-5 3 3 5-6 4 5"/></svg>
              微信图片
            </span>
            <div class="image-controls">
              <button v-if="thumbnailError" class="thumbnail retry-image" type="button"
                :disabled="uploading" @click="thumbnailRevision++">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10a8 8 0 1 0-2 7M20 4v6h-6"/></svg>
                图片加载失败
                <span>重试</span>
              </button>
              <button v-else-if="imagePath" type="button" class="thumbnail" aria-label="查看图片" title="点击放大"
                :disabled="!thumbnail || uploading" @click="openCode(thumbnailBlob, '微信图片')">
                <img v-if="thumbnail" :src="thumbnail" alt="微信图片" @error="thumbnailError = true" />
                <span v-else>加载中…</span>
              </button>
              <label v-else for="wechat-file" class="thumbnail empty" aria-label="选择微信图片">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-7-7h14"/></svg>
              </label>
              <div class="upload-actions">
                <label class="upload">
                  <input id="wechat-file" type="file" accept="image/png,image/jpeg,image/webp" :disabled="saving" @change="uploadContact" />
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/></svg>
                  {{ uploading ? '上传中…' : contact.wechat_image_proxy_path ? '更换图片' : '上传图片' }}
                </label>
                <small>PNG、JPG 或 WebP<br />上限 5 MB，选择后立即上传</small>
              </div>
            </div>
          </div>
        </div>
        <label class="check">
          <span>
            <span class="field-label">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 5 2.5 5 2.5 8H3.5C3.5 14 6 14 6 9ZM10 20a2.4 2.4 0 0 0 4 0"/></svg>
              提现提醒
            </span>
            <small>成员申请提现后，提醒对方联系我。</small>
          </span>
          <input v-model="contact.require_contact_main_for_withdraw" type="checkbox" role="switch" :disabled="saving && !uploading" />
        </label>
        <button class="save" :disabled="saving">{{ saving && !uploading ? '保存中…' : '保存设置' }}</button>
      </form>
      <div v-else-if="!items.length" class="notice">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="tab.icon"/></svg>
        {{ tab.section === '' ? '暂无下级用户' : filtered ? '没有符合筛选条件的提现申请' : '暂无提现申请' }}
      </div>
      <template v-else>
        <DirectMemberList
          v-if="tab.section === ''"
          :items="items"
          :saving="saving"
          :save-member="saveMember"
        />
        <WithdrawalTable v-else-if="tab.section === 'withdrawals'" :items="items" :saving="saving"
          @open="reviewItem = $event" />
        <footer>
          <span class="total">共 {{ total.toLocaleString('zh-CN') }} {{ tab.section === '' ? '人' : '条' }}<span v-if="tab.section === ''" class="rule"> · 我的收益已扣除上级分成</span></span>
          <div v-if="pageCount > 1" class="pager" aria-label="分页">
            <button aria-label="上一页" :disabled="page === 1 || saving" @click="goToPage(page - 1)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>
            </button>
            <button v-for="n in visiblePages" :key="n" class="page" :aria-current="page === n ? 'page' : undefined"
              :disabled="saving" @click="goToPage(n)">{{ n }}</button>
            <span class="page-count">{{ page }} / {{ pageCount }}</span>
            <button aria-label="下一页" :disabled="page >= pageCount || saving" @click="goToPage(page + 1)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
            </button>
          </div>
        </footer>
      </template>
    </div>

    <WithdrawalReview v-if="reviewItem" :item="reviewItem" :saving="saving" :error="reviewError"
      @confirm="review" @clear-error="reviewError = ''" @close="closeReview" @preview="openCode" />
    <dialog ref="preview" :aria-label="previewName" @close="clearPreview">
      <img v-if="previewURL" :src="previewURL" :alt="previewName" />
      <form method="dialog"><button class="secondary-button">关闭</button></form>
    </dialog>
  </section>
</template>

<style scoped>
.members {
  --blue: #206cea;
  max-width: 960px;
  margin: 4px auto 32px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}
.page-heading, .invitation, nav, footer, .pager, .filters, .status-options, .criteria,
.contact .check, .upload, .members button {
  display: flex;
  align-items: center;
  gap: 10px;
}
.page-heading, footer, .filters { justify-content: space-between; }
.page-heading { margin-bottom: 22px; }
h1 { font-size: 24px; margin: 0; letter-spacing: -.025em; }
.members button, .upload {
  justify-content: center;
  gap: 7px;
  font-weight: 500;
  white-space: nowrap;
}
.copy-code, .invite-link, .save, .upload {
  min-height: 40px;
  border-radius: 11px;
  padding: 0 15px;
  border: 1px solid var(--border-color);
  background: white;
  font-size: 13px;
  color: var(--text-secondary);
}
.copy-code code { font: 500 14px var(--font-mono); letter-spacing: .04em; color: var(--text-primary); }
.copy-code svg { margin-left: 4px; }
.copy-code:hover, .upload:hover { color: var(--blue); border-color: #b8d2fb; }
.invite-link, .save { background: var(--blue); color: white; border-color: transparent; }
.invite-link:hover, .save:hover { background: #185dce; }
nav {
  gap: 32px;
  border-bottom: 1px solid var(--border-color);
}
nav button {
  background: none;
  color: var(--text-secondary);
  border: 0;
  padding: 0 2px;
  height: 58px;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
nav button:hover, nav button[aria-pressed="true"] { color: var(--blue); }
nav button[aria-pressed="true"] { border-color: currentColor; font-weight: 600; }
.notice {
  display: grid;
  gap: 12px;
  place-items: center;
  align-content: center;
  min-height: 225px;
  padding-block: 20px;
  color: var(--text-secondary);
}
.notice svg { width: 28px; height: 28px; color: var(--text-tertiary); }
.page-count { display: none; }

.filters { flex-wrap: wrap; gap: 12px; margin: 18px 0 10px; }
.status-options { gap: 2px; padding: 3px; border-radius: 20px; background: #eaeaec; }
.filters button { border: 0; background: none; color: var(--text-secondary); font-size: 13px; }
.status-options button { padding: 0 14px; height: 32px; border-radius: 18px; }
.filters button:hover:not(:disabled) { color: var(--text-primary); }
.status-options button[aria-pressed="true"] {
  background: var(--surface-color);
  color: var(--text-primary);
  box-shadow: 0 1px 4px rgb(16 24 40 / 10%);
  font-weight: 600;
}
.criteria { gap: 10px; }
.search, .range { position: relative; color: var(--text-secondary); }
.criteria svg { position: absolute; top: 50%; transform: translateY(-50%); left: 12px; pointer-events: none; }
.range svg:last-child { left: auto; right: 10px; width: 14px; }
.criteria input, .criteria select {
  height: 38px;
  background: transparent;
  border-color: var(--border-strong);
  font-size: 13px;
  border-radius: 11px;
  padding: 0 10px 0 36px;
}
.criteria input { width: 224px; }
.criteria select { appearance: none; cursor: pointer; padding-right: 30px; }
.criteria :is(input,select):focus { border-color: var(--blue); }
.reset { padding: 0; height: 38px; }
@media (max-width: 990px) {
  .criteria, .status-options { width: 100%; }
  .status-options button { flex: 1; padding-inline: 4px; }
  .search { flex: 1; min-width: 0; }
  .criteria input { width: 100%; }
}
@media (max-width: 460px) {
  .criteria { display: grid; grid-template-columns: 1fr auto; }
  .search { grid-column: 1 / -1; }
  .criteria input { font-size: 16px; }
}
.contact { display: grid; padding-bottom: 16px; }
.contact-description, .contact small {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-secondary);
}
.contact-description { margin: -6px 0 28px; font-size: 14px; }
.contact-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(342px, 1fr);
  gap: clamp(28px, 5vw, 72px);
  padding-bottom: 30px;
}
.accounts, .field, .wechat, .upload-actions { display: grid; gap: 10px; min-width: 0; }
.accounts { gap: 22px; }
.field-label { display: flex; align-items: center; gap: 8px; font-weight: 600; line-height: 22px; }
.field-label svg { color: var(--text-secondary); width: 18px; height: 18px; }
.field-label .chat { color: #059b62; }
.field-label .link { color: var(--blue); }
.field input { padding: 0 14px; height: 44px; border-radius: 11px; min-width: 0; }
.wechat { grid-template-rows: auto 1fr; }
.image-controls { display: flex; align-items: center; gap: 20px; }
.thumbnail {
  display: grid;
  place-items: center;
  width: 142px;
  aspect-ratio: 1;
  flex: none;
  border: 0;
  background: var(--surface-color);
  border-radius: 12px;
  padding: 6px;
  color: var(--text-secondary);
  cursor: zoom-in;
  overflow: hidden;
}
.thumbnail img { width: 100%; height: 100%; object-fit: contain; border-radius: 7px; min-width: 0; }
.thumbnail.empty { background: transparent; border: 1px dashed var(--border-strong); cursor: pointer; }
.contact .retry-image {
  flex-direction: column;
  cursor: pointer;
  background: rgba(100, 116, 139, .06);
  font-size: 12px;
}
.retry-image span { color: var(--blue); }
.thumbnail.empty svg { width: 26px; height: 26px; stroke-width: 1.5; }
.thumbnail:hover { outline: 2px solid var(--accent-soft); color: var(--blue); }
.upload-actions { justify-items: start; gap: 12px; }
.upload { position: relative; overflow: hidden; color: var(--text-primary); }
.upload input { position: absolute; inset: 0; height: 100%; opacity: 0; cursor: pointer; }
.upload:focus-within { outline: 2px solid var(--blue); }
.contact .check {
  border-block: 1px solid var(--border-color);
  padding: 22px 0;
  justify-content: space-between;
  cursor: pointer;
}
.check small { display: block; margin: 5px 0 0 26px; }
.check input {
  appearance: none;
  flex: none;
  width: 42px;
  height: 24px;
  margin: 0;
  padding: 3px;
  background: #c8cfd9;
  border: 0;
  border-radius: 14px;
  cursor: pointer;
}
.check input::before {
  content: '';
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 1px 3px rgb(16 24 40 / 15%);
  transition: transform .16s;
}
.check input:checked { background: var(--blue); }
.check input:checked::before { transform: translateX(18px); }
.check input:focus-visible { outline: 2px solid var(--blue); outline-offset: 3px; }
.save { justify-self: end; min-width: 104px; margin-top: 22px; }
@media (max-width: 960px) {
  .contact-grid { grid-template-columns: minmax(0, 1fr); gap: 22px; padding-bottom: 22px; }
  .thumbnail { width: 112px; }
  .image-controls { gap: 16px; }
  .contact-description { margin: 20px 0 22px; }
  .field input { font-size: 16px; }
}
footer {
  border-top: 1px solid var(--border-color);
  padding-block: 12px;
  color: var(--text-secondary);
  font-size: 13px;
  min-height: 52px;
  flex-wrap: wrap;
}
.pager { gap: 4px; }
.pager button {
  min-width: 34px;
  height: 34px;
  padding: 0 6px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: inherit;
}
.pager button[aria-current], .pager button:hover:not(:disabled) { background: var(--accent-soft); color: var(--blue); }
dialog { border: 0; border-radius: 16px; }
dialog::backdrop { background: rgb(16 24 40 / 35%); }
dialog img { display: block; max-width: min(70vw, 360px); max-height: 70vh; margin-bottom: 12px; }
dialog button { margin: 0 auto; }

.section-title { display: none; }
@media (min-width: 800px) {
  .has-sidebar-nav .mobile-title, .has-sidebar-nav nav { display: none; }
  .has-sidebar-nav .section-title { display: inline; }
}
@media (max-width: 1080px) {
  nav { justify-content: space-between; gap: 12px; }
  .page-count { display: inline; margin: 0 6px; }
  .pager .page { display: none; }
}
@media (max-width: 720px) {
  .members { margin-top: 0; }
  .page-heading { flex-direction: column; align-items: stretch; gap: 16px; margin-bottom: 16px; }
  h1 { font-size: 21px; }
  .invitation { justify-content: space-between; }
  .copy-code, .invite-link { padding-inline: 10px; }
  nav { gap: 0; }
  nav button { height: 50px; font-size: 13px; }
  nav svg { display: none; }
  .save { width: 100%; min-height: 44px; }
  .rule { display: none; }
  .pager button { height: 40px; min-width: 40px; }
}
@media (max-width: 480px) {
  .members { margin-inline: -8px; }
}
@media (max-width: 370px) {
  .thumbnail { width: 94px; }
  .image-controls { gap: 12px; }
  .contact small { font-size: 12px; }
  .invitation { gap: 6px; }
  .invitation button { font-size: 12px; padding-inline: 7px; gap: 5px; }
  .invite-link svg { display: none; }
}
</style>
