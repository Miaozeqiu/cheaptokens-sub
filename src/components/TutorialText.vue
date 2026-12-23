<script setup>
defineProps({ text: { type: String, required: true } })
</script>

<template>
  <span>
    <template v-for="(part, index) in text.split(/「([^」]+)」/)" :key="index">
      <mark v-if="index % 2">{{ part }}</mark>
      <template v-else>{{ part }}</template>
    </template>
  </span>
</template>

<style scoped>
mark {
  margin-inline: .2em;
  padding: 1px .35em;
  border-radius: 4px;
  background: #ede7ff;
  color: #6237ad;
  white-space: nowrap;
}
</style>
