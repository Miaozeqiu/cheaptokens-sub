import { createRouter, createWebHistory } from 'vue-router'
import { useSubApp } from '../composables/useSubApp'
import LoginView from '../views/LoginView.vue'
import DashboardLayout from '../layouts/DashboardLayout.vue'
import OverviewView from '../views/OverviewView.vue'
import ProviderKeyCreateView from '../views/ProviderKeyCreateView.vue'
import ProviderKeysView from '../views/ProviderKeysView.vue'
import TutorialView from '../views/TutorialView.vue'
import WalletBalanceView from '../views/WalletBalanceView.vue'
import MyView from '../views/MyView.vue'
import ParentContactView from '../views/ParentContactView.vue'

const { hasSession, currentUser } = useSubApp()

const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...(import.meta.env.DEV ? [{
      path: '/preview/tutorial',
      name: 'sub-tutorial-preview',
      component: TutorialView,
    }] : []),
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'sub-login',
      component: LoginView,
      meta: { guestOnly: true, mode: 'login' },
    },
    {
      path: '/forgot-password',
      name: 'sub-forgot-password',
      component: LoginView,
      meta: { guestOnly: true, mode: 'forgot-password' },
    },
    {
      path: '/reset-password',
      name: 'sub-reset-password',
      component: LoginView,
      meta: { guestOnly: true, mode: 'reset-password' },
    },
    {
      path: '/app/provider-keys/new',
      name: 'sub-provider-keys-new',
      component: ProviderKeyCreateView,
      meta: { requiresAuth: true },
    },
    {
      path: '/app',
      component: DashboardLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/app/wallet',
        },
        {
          path: 'wallet',
          name: 'sub-wallet',
          component: WalletBalanceView,
        },
        {
          path: 'overview',
          redirect: '/app/me/overview',
        },
        {
          path: 'payout-settings',
          redirect: '/app/me/payout-settings',
        },
        {
          path: 'withdrawal',
          redirect: '/app/wallet',
        },
        {
          path: 'provider-keys',
          name: 'sub-provider-keys',
          component: ProviderKeysView,
        },
        {
          path: 'tutorial',
          name: 'sub-tutorial',
          component: TutorialView,
        },
        {
          path: 'me',
          name: 'sub-me',
          component: MyView,
        },
        {
          path: 'me/profile',
          redirect: '/app/me',
        },
        {
          path: 'me/overview',
          name: 'sub-me-overview',
          component: OverviewView,
        },
        {
          path: 'me/payout-settings',
          name: 'sub-me-payout-settings',
          component: OverviewView,
        },
        {
          path: 'me/members',
          name: 'sub-me-members',
          component: () => import('../views/MembersView.vue'),
        },
        {
          path: 'me/contact',
          name: 'sub-me-contact',
          component: ParentContactView,
        },
      ],
    },
  ],
})

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !hasSession()) {
    return '/login'
  }
  if (to.name === 'sub-provider-keys-new' && currentUser.value?.provider_withdraw_only) {
    return '/app/wallet'
  }
  if (to.meta.guestOnly && hasSession()) {
    return '/app/wallet'
  }
  return true
})

export default router
