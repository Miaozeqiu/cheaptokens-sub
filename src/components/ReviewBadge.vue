<script setup>
defineProps({ count: Number })
</script>

<template>
  <span v-if="count > 0" class="review-badge" role="img"
    :title="`${count} 笔提现待审核`" :aria-label="`${count} 笔提现待审核`">
    {{ count > 99 ? '99+' : count }}
  </span>
</template>

<style scoped>
.review-badge {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--danger);
  color: white;
  font: 600 11px/1 system-ui, sans-serif;
  font-variant-numeric: tabular-nums;
}
</style>
