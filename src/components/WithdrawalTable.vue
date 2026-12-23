<script setup>
import { useSubApp } from '../composables/useSubApp'
import { withdrawalStatuses } from '../utils/withdrawalQuery'

defineProps({
  items: { type: Array, required: true },
  saving: Boolean,
})
defineEmits(['open'])

const { formatMoney } = useSubApp()
const date = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
const time = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
function stamp(value) {
  const d = new Date(value)
  return value && Number.isFinite(d.getTime()) ? [date.format(d), time.format(d)] : ['—']
}
</script>

<template>
  <table aria-label="提现申请">
    <thead>
      <tr>
        <th scope="col" class="member">申请人</th>
        <th scope="col" class="created">申请时间</th>
        <th scope="col" class="amount">提现金额</th>
        <th scope="col" class="remark">申请备注</th>
        <th scope="col" class="status">审核状态</th>
        <th scope="col" class="action">操作</th>
      </tr>
    </thead>
    <tbody v-for="item in items" :key="item.id">
      <tr class="record">
        <td class="member">
          <strong>{{ item.user_name || '—' }}</strong>
          <small>{{ item.user_email }}</small>
        </td>
        <td class="created">
          <time :datetime="item.created_at">
            <span v-for="part in stamp(item.created_at)" :key="part">{{ part }}</span>
          </time>
        </td>
        <td class="amount">{{ formatMoney(item.amount) }}</td>
        <td class="remark"><span>备注 </span>{{ item.remark || '—' }}</td>
        <td class="status">
          <span :class="item.status">{{ withdrawalStatuses[item.status] || item.status }}</span>
        </td>
        <td class="action">
          <button type="button" aria-haspopup="dialog" :disabled="saving" @click="$emit('open', item)">
            {{ item.status === 'pending' ? '审核' : '详情' }}
          </button>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style scoped>
table { table-layout: fixed; }
th, td {
  padding: 13px 8px;
  border: 0;
  overflow-wrap: anywhere;
  white-space: normal;
  line-height: 1.5;
}
th { position: static; font-weight: 500; }
tbody { border-top: 1px solid var(--border-color); }
.member { width: 26%; padding-left: 0; }
.member strong, .amount { font-size: 14px; font-weight: 600; }
.member small { display: block; margin-top: 2px; font-size: 12px; color: var(--text-secondary); }
.created { width: 19%; }
time { display: flex; flex-wrap: wrap; column-gap: 6px; color: var(--text-secondary); }
.amount { width: 13%; text-align: right; }
th.amount { font-size: 12px; font-weight: 500; }
.remark { padding-left: clamp(16px, 3vw, 48px); }
.remark span { display: none; }
.status { width: 96px; text-align: center; }
.status span { display: inline-block; font-size: 12px; padding: 3px 9px; border-radius: 7px; }
.pending { background: #fff0d5; color: #965309; }
.approved { background: #e1f5eb; color: #067850; }
.rejected { background: #fce8e8; color: #c22d38; }
.action { width: 72px; text-align: right; padding-right: 0; }
.action button {
  background: none;
  color: var(--blue);
  border: none;
  padding: 8px 0 8px 8px;
  font-weight: 500;
}
@media (max-width: 1000px) {
  .member { width: 24%; }
  .created { width: 104px; }
  .amount { width: 15%; }
  .status { width: 78px; }
  .action { width: 60px; }
  .remark { padding-left: 14px; }
}
@media (max-width: 640px) {
  table, tbody { display: block; }
  thead { display: none; }
  tbody:first-of-type { border-top: 0; }
  .record {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas: 'member amount' 'member status' 'remark remark' 'created action';
    align-items: center;
    gap: 4px 12px;
    padding: 14px 0 7px;
  }
  .record td { width: auto; padding: 0; }
  .member { grid-area: member; align-self: start; }
  .amount { grid-area: amount; }
  .record .status { grid-area: status; text-align: right; }
  .remark { grid-area: remark; margin-top: 4px; }
  .remark span { display: inline; color: var(--text-secondary); }
  .created { grid-area: created; font-size: 12px; }
  .action { grid-area: action; }
  .record:hover td { background: transparent; }
}
</style>
