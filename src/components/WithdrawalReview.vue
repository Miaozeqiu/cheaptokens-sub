<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import WithdrawalCode from './WithdrawalCode.vue'
import { withdrawalStatuses } from '../utils/withdrawalQuery'
import { useSubApp } from '../composables/useSubApp'

const props = defineProps({
  item: { type: Object, required: true },
  saving: Boolean,
  error: String,
})
const emit = defineEmits(['close', 'confirm', 'preview', 'clearError'])
const { formatMoney, formatDateTime } = useSubApp()
const dialog = ref(null)
const pending = computed(() => props.item.status === 'pending')
const decision = ref(null)
const reason = ref('')
const reasonInput = ref(null)
const methods = computed(() => [
  { name: '微信', account: props.item.wechat_account, code: props.item.wechat_qr_code_proxy_path },
  { name: '支付宝', account: props.item.alipay_account, code: props.item.alipay_qr_code_proxy_path },
].filter(method => method.account || method.code))

const codes = computed(() => methods.value.filter(method => method.code))
const accounts = computed(() => methods.value.filter(method => !method.code))

async function startRejection() {
  decision.value = false
  await nextTick()
  reasonInput.value?.focus()
}

function cancel() {
  if (props.saving) return
  if (decision.value === null) return emit('close')
  decision.value = null
  emit('clearError')
}

onMounted(() => dialog.value.showModal())
onBeforeUnmount(() => dialog.value.close())
</script>

<template>
  <dialog ref="dialog" class="review" aria-labelledby="review-title" @cancel.prevent="cancel"
    @click.self="cancel">
    <div class="panel">
      <header>
        <h2 id="review-title">{{ pending ? '提现审核' : '提现详情' }}</h2>
        <button type="button" class="close" aria-label="关闭" :disabled="saving" autofocus @click="emit('close')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
        </button>
      </header>
      <div class="applicant">
        <div>
          <strong>{{ item.user_name || '—' }}</strong>
          <small>{{ item.user_email }}</small>
        </div>
        <strong class="amount">{{ formatMoney(item.amount) }}</strong>
      </div>
      <dl>
        <template v-if="!pending">
          <dt>申请编号</dt><dd>#{{ item.id }}</dd>
        </template>
        <dt>申请时间</dt><dd>{{ formatDateTime(item.created_at) }}</dd>
        <dt>申请备注</dt><dd>{{ item.remark || '—' }}</dd>
        <template v-if="pending">
          <template v-for="method in accounts" :key="method.name">
            <dt>{{ method.name }}</dt><dd>{{ method.account }}</dd>
          </template>
          <template v-if="!methods.length">
            <dt>收款方式</dt><dd>未填写</dd>
          </template>
        </template>
      </dl>
      <dl v-if="!pending" class="result">
        <dt>审核状态</dt>
        <dd><span :class="item.status">{{ withdrawalStatuses[item.status] || item.status }}</span></dd>
        <dt>审核时间</dt><dd>{{ item.reviewed_at ? formatDateTime(item.reviewed_at) : '—' }}</dd>
        <dt>{{ item.status === 'rejected' ? '拒绝原因' : '审核备注' }}</dt><dd>{{ item.admin_remark || '—' }}</dd>
      </dl>
      <template v-else>
        <div v-if="codes.length" v-show="decision !== false" class="codes">
          <figure v-for="method in codes" :key="method.name">
            <WithdrawalCode :path="method.code" :name="method.name + '收款码'" :disabled="saving"
              @preview="(blob, title) => emit('preview', blob, title)" />
            <figcaption>
              {{ method.name }}收款码
              <small v-if="method.account">{{ method.account }}</small>
            </figcaption>
          </figure>
        </div>
        <p v-if="decision === true" role="status">确认通过这笔申请？通过后，提现金额将从对方钱包转入你的钱包。</p>
        <div v-else-if="decision === false" class="reason">
          <label for="rejection-reason">拒绝原因<span>必填</span></label>
          <textarea id="rejection-reason" ref="reasonInput" v-model="reason" rows="3" required
            :disabled="saving" placeholder="请说明拒绝原因，申请人可见" />
        </div>
        <p v-if="error" role="alert">{{ error }}</p>
        <div v-if="decision === null" class="actions">
          <button type="button" class="reject" @click="startRejection">拒绝</button>
          <button type="button" class="approve" @click="decision = true">通过</button>
        </div>
        <div v-else class="actions">
          <button type="button" :disabled="saving" @click="cancel">返回</button>
          <button type="button" :class="decision ? 'approve' : 'deny'" :disabled="saving || (!decision && !reason.trim())"
            @click="emit('confirm', decision, decision ? '' : reason.trim())">{{ saving ? '提交中…' : decision ? '确认通过' : '确认拒绝' }}</button>
        </div>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
.review {
  width: min(440px, calc(100vw - 32px));
  max-width: none;
  max-height: calc(100dvh - 40px);
  padding: 0;
  border: 0;
  border-radius: 20px;
  color: var(--text-primary);
  box-shadow: 0 20px 60px rgb(16 24 40 / 16%);
  overscroll-behavior: contain;
}
.review::backdrop { background: rgb(16 24 40 / 32%); backdrop-filter: blur(5px); }
.panel { padding: 20px 24px 24px; overflow-wrap: anywhere; }
header, .applicant, .actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
h2 { margin: 0; font-size: 19px; }
.review .close, .actions button { margin: 0; padding: 0; border: 0; background: transparent; color: inherit; }
.review button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.review .close { display: grid; place-items: center; width: 34px; height: 34px; color: var(--text-secondary); }
.close svg { width: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.applicant { padding: 22px 0; border-bottom: 1px solid var(--border-color); font-size: 16px; }
small { display: block; font-size: 13px; color: var(--text-secondary); margin-top: 4px; }
.amount { font-size: 24px; letter-spacing: -.03em; white-space: nowrap; }
dl { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 14px 20px; margin: 20px 0 24px; line-height: 1.5; }
dt { color: var(--text-secondary); }
dd { text-align: right; margin: 0; white-space: pre-wrap; }
.result { margin: 0; padding-top: 20px; border-top: 1px solid var(--border-color); }
.result span { padding: 3px 9px; border-radius: 7px; font-size: 12px; }
.approved { background: #e1f5eb; color: #067850; }
.rejected { background: #fce8e8; color: #c22d38; }
.codes { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 12px; margin-bottom: 24px; }
figure { margin: 0; text-align: center; }
figcaption { margin-top: 8px; font-weight: 500; }
figcaption small { font-weight: 400; }
p { margin: 0 0 18px; line-height: 1.6; }
.reason { display: grid; gap: 8px; margin-bottom: 20px; }
.reason label { font-weight: 600; }
.reason label span { margin-left: 8px; font-size: 12px; font-weight: 400; color: var(--danger); }
.reason textarea { padding: 10px 12px; line-height: 1.6; border-radius: 11px; resize: vertical; }
[role="alert"] { color: var(--danger); }
.actions { justify-content: flex-end; }
.actions button { min-width: 88px; height: 40px; padding: 0 16px; border-radius: 11px; border: 1px solid var(--border-color); }
.actions .reject { color: var(--danger); }
.actions .approve { background: var(--blue); color: white; border-color: transparent; }
.actions .deny { background: var(--danger); color: white; border-color: transparent; }
.actions button:hover:not(:disabled) { filter: brightness(.93); }
@media (max-width: 480px) {
  .panel { padding: 16px 18px 18px; }
  .applicant { flex-wrap: wrap; padding: 16px 0; }
  .amount { font-size: 22px; }
  .reason textarea { font-size: 16px; }
  .actions button { flex: 1; height: 44px; padding: 0 8px; }
}
</style>
