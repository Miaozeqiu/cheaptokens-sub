<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { memberLocation, memberSectionIndex, memberSections } from '../router/memberSections'
import { useSubApp } from '../composables/useSubApp'
import { providePendingReviews } from '../composables/usePendingReviews'
import ReviewBadge from '../components/ReviewBadge.vue'

const route = useRoute()
const { currentUser } = useSubApp()
const pendingReviews = providePendingReviews()
const navCenterRef = ref(null)
const indicatorStyle = ref({
  width: '0px',
  transform: 'translateX(0px)',
  opacity: 0,
})

const navigationItems = computed(() => [
  {
    key: 'earnings', label: '收益', path: '/app/earnings',
    icon: 'M3 4v16h18M6.5 14.5l4.5-5 4 3L21 5m-5 0h5v5',
  },
  {
    key: 'provider-keys', label: 'KEY', desktopLabel: 'Key 管理', path: '/app/provider-keys',
    icon: 'M16 8h.01 M21 8.5a6.5 6.5 0 0 1-8.5 6.2L10 17.2V20H7v2H2v-4l6.3-6.4A6.5 6.5 0 1 1 21 8.5Z',
  },
  {
    key: 'members', label: '下级用户', path: '/app/members',
    icon: memberSections[0].icon,
  },
  {
    key: 'tutorial', label: '教程', path: '/app/tutorial',
    icon: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  },
  {
    key: 'me', label: '我的', path: '/app/me',
    icon: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  },
].filter(item => item.key !== 'members' || currentUser.value?.provider_invite_code))

const activeSection = computed(() => memberSectionIndex(route))

function isRouteActive(basePath) {
  return route.path === basePath || route.path.startsWith(`${basePath}/`)
}

function showMemberAlert(item) {
  return item.key === 'members' && !isRouteActive(item.path) && pendingReviews.value > 0
}

function resetPageScroll() {
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function updateIndicator(target) {
  if (!navCenterRef.value || !target) {
    return
  }

  const navRect = navCenterRef.value.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()

  indicatorStyle.value = {
    width: `${targetRect.width}px`,
    transform: `translateX(${targetRect.left - navRect.left}px)`,
    opacity: 1,
  }
}

function resetIndicatorToActive() {
  const activeLink = navCenterRef.value?.querySelector('.nav-link.active')
  if (activeLink) {
    updateIndicator(activeLink)
    return
  }

  indicatorStyle.value = {
    ...indicatorStyle.value,
    opacity: 0,
  }
}

watch(
  [() => route.path, () => navigationItems.value.length],
  async () => {
    await nextTick()
    resetIndicatorToActive()
  },
)

onMounted(async () => {
  await nextTick()
  resetIndicatorToActive()
  window.addEventListener('resize', resetIndicatorToActive)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resetIndicatorToActive)
})
</script>

<template>
  <div class="app-layout">
    <aside class="sidebar">
      <nav aria-label="主导航">
        <div v-for="item in navigationItems" :key="item.key" class="nav-group" :class="{ account: item.key === 'me' }">
          <RouterLink
            :to="item.path"
            class="side-link"
            :class="{ active: isRouteActive(item.path) }"
            :aria-current="item.key !== 'members' && isRouteActive(item.path) ? 'page' : 'false'"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon"/></svg>
            <span>{{ item.desktopLabel || item.label }}</span>
            <ReviewBadge v-if="showMemberAlert(item)" :count="pendingReviews" />
            <small v-if="item.key === 'me'">{{ currentUser?.name }}</small>
          </RouterLink>
          <div v-if="item.key === 'members' && isRouteActive(item.path)" class="member-links">
            <RouterLink
              v-for="(section, index) in memberSections"
              :key="section.section"
              :to="memberLocation(section)"
              :aria-current="index === activeSection ? 'page' : 'false'"
            >
              {{ section.label }}
              <ReviewBadge v-if="section.section === 'withdrawals'" :count="pendingReviews" />
            </RouterLink>
          </div>
        </div>
      </nav>
    </aside>

    <header class="top-navbar">
      <div class="navbar-container">
        <nav id="sub-dashboard-mobile-nav" aria-label="主导航" class="navbar-nav">
          <div class="nav-pill" ref="navCenterRef">
            <div class="nav-indicator" :style="indicatorStyle" />
            <RouterLink
              v-for="item in navigationItems"
              :key="item.key"
              :to="item.path"
              class="nav-link"
              :aria-label="showMemberAlert(item) ? `${item.label}，${pendingReviews} 笔提现待审核` : item.desktopLabel || item.label"
              :class="{ active: isRouteActive(item.path) }"
            >
              {{ item.label }}
              <span v-if="showMemberAlert(item)" class="review-dot" aria-hidden="true"></span>
            </RouterLink>
          </div>
        </nav>
      </div>
    </header>

    <main class="app-main">
      <RouterView v-slot="{ Component, route: currentRoute }">
        <Transition name="sub-page" mode="out-in" @after-leave="resetPageScroll">
          <component :is="Component" :key="['sub-members', 'sub-earnings'].includes(currentRoute.name) ? currentRoute.path : currentRoute.fullPath" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<style scoped>
.app-layout {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  position: relative;
}

.sidebar { display: none; }
.sidebar .review-badge { margin-left: auto; }
.review-dot {
  position: absolute;
  top: 6px;
  right: 2px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--danger);
}

.top-navbar {
  position: relative;
  z-index: 21;
  padding-top: env(safe-area-inset-top, 0);
}

.navbar-container {
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 14px 24px 12px;
  min-height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  pointer-events: none;
}

.navbar-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  pointer-events: auto;
}

.nav-pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  width: auto;
  max-width: 100%;
  padding: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.65);
  box-shadow:
    4px 8px 20px rgba(0, 0, 0, 0.085),
    1px 3px 8px rgba(0, 0, 0, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.55);
  backdrop-filter: blur(14px);
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.nav-pill::before {
  content: '';
  position: absolute;
  inset: 1px;
  border-radius: inherit;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.42),
    rgba(255, 255, 255, 0.08) 45%,
    rgba(255, 255, 255, 0) 72%
  );
  pointer-events: none;
  z-index: 0;
}

.nav-pill:hover {
  transform: translateY(-1px);
  box-shadow:
    6px 10px 24px rgba(0, 0, 0, 0.1),
    2px 4px 10px rgba(0, 0, 0, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.nav-indicator {
  position: absolute;
  top: 6px;
  left: 0;
  height: calc(100% - 12px);
  border-radius: 999px;
  background: rgba(236, 236, 241, 0.78);
  transition:
    transform 0.28s cubic-bezier(0.25, 0.8, 0.25, 1),
    width 0.28s cubic-bezier(0.25, 0.8, 0.25, 1),
    opacity 0.2s ease;
  pointer-events: none;
  z-index: 0;
}

.nav-link {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  padding: 8px 18px;
  border-radius: 999px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  transition: color 0.2s ease;
}

.nav-link:hover {
  color: var(--text-primary);
}

.nav-link.active {
  color: #6b6b6b;
  font-weight: 600;
}

.app-main {
  width: 100%;
  flex: 1;
  min-width: 0;
  padding: 36px;
}

.app-main :deep(.dashboard-title) {
  margin: 4px 0 0;
  font-size: 24px;
  line-height: 40px;
}

.sub-page-enter-active,
.sub-page-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.sub-page-enter-from,
.sub-page-leave-to {
  opacity: 0;
  transform: translateY(10px);
}

@media (min-width: 800px) {
  .app-layout { flex-direction: row; }
  .top-navbar { display: none; }
  .app-main { padding: 32px clamp(16px, 2.6vw, 36px) 40px; }

  .sidebar {
    display: block;
    position: sticky;
    align-self: flex-start;
    top: 0;
    flex: 0 0 clamp(164px, 17vw, 212px);
    min-width: 0;
    height: 100vh;
    height: 100dvh;
    overflow-y: auto;
    background: rgb(255 255 255 / 72%);
    border-right: 1px solid var(--border-color);
  }

  .sidebar nav {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-height: 100%;
    padding: 24px clamp(10px, 1.15vw, 16px) 16px;
  }

  .nav-group { min-width: 0; }
  .side-link, .member-links a {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 42px;
    padding: 0 14px;
    border-radius: 999px;
    white-space: nowrap;
    font-size: 14px;
    color: #475467;
    font-weight: 500;
    transition: background-color .18s ease, color .18s ease;
  }

  .side-link svg {
    width: 18px;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .member-links {
    margin: 1px 0 4px 28px;
    display: grid;
    gap: 2px;
  }

  .member-links a {
    min-height: 36px;
    font-size: 13px;
    color: var(--text-secondary);
  }

  .side-link:hover, .member-links a:hover {
    background: rgb(236 236 241 / 52%);
    color: var(--text-primary);
  }

  .side-link.active, .member-links a[aria-current="page"] {
    color: var(--text-primary);
    font-weight: 600;
  }

  .sidebar a[aria-current="page"] { background: rgb(236 236 241 / 86%); }
  .account { margin-top: auto; }
  .account::before {
    content: '';
    display: block;
    height: 1px;
    margin: 5px 14px 8px;
    background: var(--border-color);
  }

  .account small {
    min-width: 0;
    margin-left: auto;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 12px;
    font-weight: 400;
    color: var(--text-secondary);
  }
}

@media (max-width: 640px) {
  .nav-link {
    padding-inline: clamp(8px, calc(9vw - 21px), 18px);
  }

  .top-navbar {
    padding: 12px 12px 0;
  }

  .navbar-container {
    padding: 10px 12px;
  }

  .app-main {
    padding: 24px;
  }
}
@media (max-width: 480px) {
  .navbar-container { padding-inline: 0; }
  .nav-pill { gap: 0; }
}
@media (max-width: 365px) {
  .nav-link { font-size: 13px; }
}
</style>
