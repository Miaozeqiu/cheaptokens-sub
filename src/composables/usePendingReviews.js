import { computed, inject, provide, ref, watch } from 'vue'
import { useSubApp } from './useSubApp'

const reviewKey = Symbol('pendingWithdrawalReviews')

export function providePendingReviews() {
  const { currentUser, authFetch } = useSubApp()
  const reviewer = computed(() => {
    const user = currentUser.value
    return user?.provider_invite_code && !user.provider_withdraw_only ? user.id : null
  })
  const count = ref(null)
  let controller

  async function refresh() {
    if (!reviewer.value || document.hidden) return
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller
    try {
      const response = await authFetch('/api/sub-accounts/withdraw-requests?status=pending&page=1&page_size=1', { signal })
      if (!response.ok) return
      const { total } = await response.json()
      if (!signal.aborted && Number.isInteger(total) && total >= 0) count.value = total
    } catch {
      // 网络短暂中断时保留上次的待审核数，下次刷新再核对。
    }
  }

  watch(reviewer, (id, _, onCleanup) => {
    count.value = null
    if (!id) return
    refresh()
    const timer = window.setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    onCleanup(() => {
      controller?.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    })
  }, { immediate: true })

  function reviewed() {
    if (count.value > 0) count.value--
    refresh()
  }

  provide(reviewKey, { count, reviewed })
  return count
}

export function usePendingReviews() {
  return inject(reviewKey)
}
