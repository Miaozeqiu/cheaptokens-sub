import { createRouter, createWebHistory } from 'vue-router'
import { memberSectionIndex } from './memberSections'
import { useSubApp } from '../composables/useSubApp'
import LoginView from '../views/LoginView.vue'
import DashboardLayout from '../layouts/DashboardLayout.vue'
import ProviderKeyCreateView from '../views/ProviderKeyCreateView.vue'
import ProviderKeysView from '../views/ProviderKeysView.vue'
import TutorialView from '../views/TutorialView.vue'
import MyView from '../views/MyView.vue'
import ParentContactView from '../views/ParentContactView.vue'

const { hasSession, currentUser } = useSubApp()

const payoutSettings = { name: 'sub-earnings', query: { section: 'payout-settings' } }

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
          redirect: '/app/earnings',
        },
        {
          path: 'wallet',
          redirect: '/app/earnings',
        },
        {
          path: 'overview',
          redirect: '/app/earnings',
        },
        {
          path: 'payout-settings',
          name: 'sub-payout-settings',
          redirect: payoutSettings,
        },
        {
          path: 'withdrawal',
          name: 'sub-withdrawal',
          redirect: '/app/earnings',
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
          redirect: '/app/earnings',
        },
        {
          path: 'earnings',
          name: 'sub-earnings',
          props: route => ({ section: route.query.section === 'payout-settings' ? 'payout-settings' : '' }),
          component: () => import('../views/EarningsView.vue'),
        },
        {
          path: 'me/payout-settings',
          name: 'sub-me-payout-settings',
          redirect: payoutSettings,
        },
        {
          path: 'me/members',
          redirect: '/app/members',
        },
        {
          path: 'members',
          name: 'sub-members',
          props: route => ({ sectionIndex: memberSectionIndex(route) }),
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
  if (currentUser.value?.provider_withdraw_only && (to.name === 'sub-provider-keys-new' || to.name === 'sub-members')) {
    return '/app/me'
  }
  if (
    (to.name === 'sub-members' && to.query.section === 'shares') ||
    (to.name === 'sub-earnings' && to.query.section === 'withdrawal')
  ) {
    return { name: to.name, query: { ...to.query, section: undefined }, replace: true }
  }
  if (to.meta.guestOnly && hasSession()) {
    return '/app'
  }
  return true
})

export default router
