<script setup>
import { computed, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useSubApp } from '../composables/useSubApp'
import { showToast } from '../composables/useToast'

const router = useRouter()
const app = useSubApp()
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
    showToast('请手动复制邀请码', 'error')
  }
}

const accountItems = computed(() => [
  {
    label: '用户名',
    value: app.currentUser.value?.name || '未设置',
  },
  {
    label: '邮箱',
    value: app.currentUser.value?.email || '-',
  },
  {
    label: '钱包余额',
    value: app.walletLoading.value ? '加载中...' : app.formatMoney(app.wallet.value?.balance),
  },
])

const subEntries = computed(() => [
  ...(inviteCode.value ? [{ key: 'members', label: '直属子账户管理', path: '/app/me/members' }] : []),
  {
    key: 'overview',
    label: '收益记录',
    path: '/app/me/overview',
  },
  {
    key: 'payout',
    label: '收款信息',
    path: '/app/me/payout-settings',
  },
  {
    key: 'contact',
    label: '上级联系方式',
    path: '/app/me/contact',
  },
].filter(entry => entry.key !== 'contact' || app.currentUser.value?.parent_user_id))

async function handleLogout() {
  await app.logout()
  router.replace('/login')
}

onMounted(() => {
  app.fetchWallet()
})
</script>

<template>
  <div class="my-page">
    <div class="my-panel">
      <div class="my-content">
        <div class="my-list">
          <div v-for="item in accountItems" :key="item.label" class="my-row">
            <span class="my-label">{{ item.label }}</span>
            <span class="my-value">{{ item.value }}</span>
          </div>
        </div>

        <section v-if="inviteCode" class="invitation" aria-label="邀请子账户">
          <div>
            <h2>邀请子账户</h2>
            <p>对方通过链接注册时会自动填入你的邀请码。</p>
          </div>
          <div class="invite-actions">
            <code>{{ inviteCode }}</code>
            <button type="button" class="text-link-button" @click="copyInvitation(inviteCode, '邀请码')">复制邀请码</button>
            <button type="button" class="primary-button" @click="copyInvitation(inviteLink, '邀请链接')">复制链接</button>
          </div>
        </section>

        <div class="my-entry-list" aria-label="我的子页面入口">
          <RouterLink
            v-for="item in subEntries"
            :key="item.key"
            :to="item.path"
            class="my-entry"
          >
            <span class="my-entry__label">{{ item.label }}</span>
            <span class="my-entry__arrow" aria-hidden="true">></span>
          </RouterLink>
        </div>

        <div class="my-actions">
          <button type="button" class="secondary-button my-logout-button" @click="handleLogout">退出登录</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.my-page {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
}

.my-panel {
  display: grid;
}

.my-content {
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 180px);
}

.my-list {
  display: grid;
  gap: 0;
}

.my-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 56px;
  padding: 0 4px;
  border-bottom: 1px solid var(--border-color);
}

.my-label {
  color: var(--text-secondary);
  font-size: 13px;
}

.my-value {
  color: var(--text-primary);
  font-size: 14px;
  text-align: right;
  word-break: break-all;
}

.invitation,
.invite-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}

.invitation {
  padding: 20px 4px;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-color);
}

.invitation h2 {
  font-size: 15px;
  margin: 0;
}

.invitation p {
  font-size: 13px;
  margin: 5px 0 0;
  color: var(--text-secondary);
}

.invite-actions code {
  user-select: all;
  font-size: 16px;
  letter-spacing: 1px;
}

.invite-actions button {
  font-size: 13px;
  min-height: 38px;
}

.my-entry-list {
  display: grid;
  margin-top: 18px;
}

.my-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 56px;
  padding: 0 4px;
  color: var(--text-primary);
  text-decoration: none;
  border-bottom: 1px solid var(--border-color);
}

.my-entry__label {
  font-size: 14px;
}

.my-entry__arrow {
  color: var(--text-secondary);
  font-size: 16px;
  line-height: 1;
}

.my-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 24px;
}

.my-logout-button {
  font-weight: 400;
}

@media (max-width: 640px) {
  .my-content {
    min-height: auto;
  }

  .my-row,
  .my-entry {
    align-items: flex-start;
    padding: 14px 4px;
  }

  .my-row {
    flex-direction: column;
  }

  .my-value {
    text-align: left;
  }

}
</style>
