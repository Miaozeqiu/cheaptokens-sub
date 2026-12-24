<script setup>
import { nextTick, ref } from 'vue'
import { useSubApp } from '../composables/useSubApp'

const props = defineProps({
  items: { type: Array, required: true },
  saving: Boolean,
  saveMember: { type: Function, required: true },
})
const { formatMoney } = useSubApp()
const edit = ref(null)
const dialog = ref(null)
const error = ref('')

function percent(rate) {
  return Number((rate * 100).toFixed(4))
}

async function startEdit(item) {
  error.value = ''
  edit.value = { item, remark: item.remark ?? '', rate: percent(item.revenue_share_rate) }
  await nextTick()
  dialog.value?.showModal()
}

function closeEdit() {
  if (props.saving) return
  dialog.value?.close()
  edit.value = null
}

async function submit() {
  if (props.saving || !edit.value) return
  const { item, remark, rate } = edit.value
  error.value = ''
  try {
    await props.saveMember(item.id, { remark, revenue_share_rate: rate / 100 })
    closeEdit()
  } catch (e) {
    error.value = e.message || '保存失败，请重试'
  }
}
</script>

<template>
  <table aria-label="下级用户列表">
    <thead>
      <tr>
        <th scope="col">成员</th>
        <th scope="col">Key 数量</th>
        <th scope="col">我的分成</th>
        <th scope="col">我的收益</th>
        <th scope="col">操作</th>
      </tr>
    </thead>
    <tbody v-for="item in items" :key="item.id">
      <tr class="member">
        <td class="identity">
          <strong>{{ item.name || '—' }}</strong><small v-if="item.remark?.trim()">（{{ item.remark.trim() }}）</small>
          <span v-if="item.email">{{ item.email }}</span>
        </td>
        <td><span class="label">Key 数量</span>{{ item.provider_key_count }}</td>
        <td><span class="label">我的分成</span>{{ percent(item.revenue_share_rate) }}%</td>
        <td class="income"><span class="label">我的收益</span>{{ formatMoney(item.parent_total_income) }}</td>
        <td class="operation">
          <button
            type="button"
            class="text-link-button"
            aria-haspopup="dialog"
            :disabled="saving"
            @click="startEdit(item)"
          >编辑</button>
        </td>
      </tr>
    </tbody>
  </table>

  <dialog ref="dialog" class="editor" aria-labelledby="member-editor-title"
    @cancel.prevent="closeEdit" @click.self="closeEdit">
    <form v-if="edit" class="form-grid" @submit.prevent="submit">
      <header>
        <h2 id="member-editor-title">编辑成员</h2>
        <button type="button" class="dialog-close-icon" aria-label="关闭" :disabled="saving" @click="closeEdit">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
        </button>
      </header>
      <div class="identity">
        <strong>{{ edit.item.name || '—' }}</strong>
        <span v-if="edit.item.email">{{ edit.item.email }}</span>
      </div>
      <label>
        <span>备注</span>
        <input v-model.trim="edit.remark" maxlength="120" :disabled="saving" placeholder="填写成员备注" />
      </label>
      <div>
        <label>
          <span>我的分成比例（%）</span>
          <input v-model.number="edit.rate" required type="number" inputmode="decimal"
            min="0" max="100" step="0.0001" :disabled="saving" aria-describedby="member-share-hint" />
        </label>
        <p id="member-share-hint">从下级收益中抽取的收益</p>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="button" :disabled="saving" @click="closeEdit">取消</button>
        <button type="submit" :disabled="saving">{{ saving ? '保存中…' : '保存' }}</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
table {
  table-layout: fixed;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

th, td {
  border: none;
  padding: 13px 6px;
  text-align: right;
}

th {
  position: static;
  font-weight: 500;
}

th:first-child { width: 26%; }
th:last-child { width: 16%; }

th:first-child, .identity {
  text-align: left;
  padding-left: 0;
}

th:nth-child(2), th:nth-child(3),
td:nth-child(2), td:nth-child(3) { text-align: center; }

th:last-child, .operation {
  padding-right: 0;
}

.member { border-top: 1px solid var(--border-color); }
.identity { white-space: normal; overflow-wrap: anywhere; }
.identity strong { font-weight: 600; }
.identity small { color: var(--text-secondary); font-size: 13px; font-weight: 400; }
.identity span, .label {
  display: block;
  margin-top: 3px;
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 400;
}

.label { display: none; }
.income { font-weight: 600; white-space: normal; overflow-wrap: anywhere; }
.operation button { text-align: right; min-width: 44px; min-height: 40px; font-weight: 500; }
.editor {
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
.editor::backdrop { background: rgb(16 24 40 / 32%); backdrop-filter: blur(5px); }
.form-grid { grid-template-columns: minmax(0, 1fr); padding: 20px 24px 24px; }
header, .actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
h2 { margin: 0; font-size: 19px; }
.dialog-close-icon svg { stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.editor .identity { padding: 0 0 16px; border-bottom: 1px solid var(--border-color); font-size: 16px; }
.editor .identity span { font-size: 13px; }
.form-grid label > span { font-weight: 500; }
.form-grid input { border-radius: 11px; font-size: 16px; }
#member-share-hint { margin: 6px 0 0; color: var(--text-secondary); font-size: 12px; line-height: 1.6; }
[role="alert"] { margin: 0; color: var(--danger); overflow-wrap: anywhere; }
.actions { justify-content: flex-end; margin-top: 6px; }
.actions button {
  min-width: 88px;
  height: 40px;
  padding: 0 16px;
  border-radius: 11px;
  border: 1px solid var(--border-color);
  color: inherit;
  background: transparent;
  font-weight: 500;
}
.actions button[type="submit"] { background: var(--blue); color: white; border-color: transparent; }
.actions button[type="submit"]:hover:not(:disabled) { background: #185dce; }
@media (max-width: 480px) {
  .form-grid { padding: 16px 18px 18px; }
  .actions button { flex: 1; height: 44px; }
}

@media (max-width: 640px) {
  table, tbody { display: block; }
  thead { display: none; }
  tbody:first-of-type .member { border-top: none; }
  .member {
    display: grid;
    grid-template-columns: 1fr 1fr 1.25fr;
    row-gap: 12px;
    padding-block: 14px;
    align-items: center;
  }
  .member td {
    padding: 0;
    min-width: 0;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .member .identity {
    grid-area: 1 / 1 / 2 / -1;
    padding-right: 52px;
  }
  .member .operation { grid-area: 1 / 3; justify-self: end; }
  .member td:nth-child(2) { text-align: left; }
  .label { display: block; margin: 0 0 4px; }
  .member:hover td { background: transparent; }
}
</style>
