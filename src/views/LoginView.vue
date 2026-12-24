<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import lottie from 'lottie-web'
import { showToast } from '../composables/useToast'
import { useSubApp } from '../composables/useSubApp'

const route = useRoute()
const router = useRouter()
const app = useSubApp()
const authAnimationRef = ref(null)
let authAnimationInstance = null
const mode = ref('login')
const routeMode = computed(() => String(route.meta.mode || 'login'))
const isForgotPassword = computed(() => routeMode.value === 'forgot-password')
const isResetPassword = computed(() => routeMode.value === 'reset-password')
const showModeSwitch = computed(() => !isForgotPassword.value && !isResetPassword.value)
const resetToken = computed(() => String(route.query.token || '').trim())
const forgotSubmitting = computed(() => (
  app.forgotPasswordLoading.value
  || app.authGuard.refreshing
  || app.authGuard.solving
))
const resetSubmitting = computed(() => app.resetPasswordLoading.value)
const modeSwitchRef = ref(null)
const modeIndicatorStyle = ref({
  width: '0px',
  transform: 'translateX(0px)',
  opacity: 0,
})
const showSendCodeDialog = ref(false)
const inviteCodeFromQuery = computed(() => String(route.query.invite || route.query.invite_code || '').trim())

const sendCodeDisabled = computed(() => (
  app.sendingCode.value
  || app.cooldown.value > 0
))

const registerSubmitting = computed(() => (
  app.registerLoading.value
  || app.authGuard.refreshing
  || app.authGuard.solving
))

function setStatus(text, type = 'info') {
  if (!text) {
    return
  }
  showToast(text, type)
}

function initAuthAnimation() {
  if (!authAnimationRef.value || authAnimationInstance) {
    return
  }
  authAnimationInstance = lottie.loadAnimation({
    container: authAnimationRef.value,
    renderer: 'svg',
    loop: true,
    autoplay: true,
    path: '/blue-working-cat-animation.json',
    rendererSettings: {
      preserveAspectRatio: 'xMidYMid meet',
    },
  })
}

function destroyAuthAnimation() {
  authAnimationInstance?.destroy()
  authAnimationInstance = null
}

function applyInviteCodeFromQuery() {
  if (!inviteCodeFromQuery.value) {
    return
  }
  app.registerForm.value.invite_code = inviteCodeFromQuery.value
  mode.value = 'register'
}

function switchMode(nextMode) {
  mode.value = nextMode
  setStatus('', 'info')
}

function updateModeIndicator(target) {
  if (!modeSwitchRef.value || !target) {
    return
  }
  const navRect = modeSwitchRef.value.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  modeIndicatorStyle.value = {
    width: `${targetRect.width}px`,
    transform: `translateX(${targetRect.left - navRect.left}px)`,
    opacity: 1,
  }
}

function resetModeIndicator() {
  const activeButton = modeSwitchRef.value?.querySelector('.mode-switch__item.active')
  if (!activeButton) {
    modeIndicatorStyle.value = {
      ...modeIndicatorStyle.value,
      opacity: 0,
    }
    return
  }
  updateModeIndicator(activeButton)
}

function handleWindowResize() {
  resetModeIndicator()
}

watch(mode, async () => {
  setStatus('', 'info')
  await nextTick()
  resetModeIndicator()
})

watch(
  () => routeMode.value,
  async (nextMode) => {
    setStatus('', 'info')
    if (nextMode === 'forgot-password') {
      app.forgotPasswordForm.value.email = app.forgotPasswordForm.value.email || app.loginForm.value.email
      app.authGuard.captchaCode = ''
      try {
        await app.refreshAuthGuard()
      } catch (error) {
        setStatus(error.message || '初始化图形验证码失败，请稍后重试', 'error')
      }
    }
    if (nextMode === 'reset-password' && !resetToken.value) {
      setStatus('重置链接无效或已过期，请重新申请。', 'error')
    }
    await nextTick()
    resetModeIndicator()
  },
  { immediate: true },
)

watch(
  () => inviteCodeFromQuery.value,
  (nextInvite) => {
    if (!nextInvite) {
      return
    }
    app.registerForm.value.invite_code = nextInvite
    if (mode.value !== 'register') {
      mode.value = 'register'
    }
  },
  { immediate: true },
)

onMounted(() => {
  applyInviteCodeFromQuery()
  initAuthAnimation()
  nextTick(() => {
    handleWindowResize()
  })
  window.addEventListener('resize', handleWindowResize)
})

onBeforeUnmount(() => {
  destroyAuthAnimation()
  window.removeEventListener('resize', handleWindowResize)
})

async function handleSubmit() {
  setStatus('', 'info')
  if (!app.loginForm.value.email || !app.loginForm.value.password) {
    setStatus('请输入邮箱和密码', 'error')
    return
  }
  const result = await app.submitLogin()
  if (!result.ok) {
    setStatus(result.message, 'error')
    return
  }
  router.replace('/app')
}

async function openSendCodeDialog() {
  const email = String(app.registerForm.value.email || '').trim()
  if (!email) {
    setStatus('请先输入邮箱', 'error')
    return
  }
  setStatus('', 'info')
  app.authGuard.captchaCode = ''
  showSendCodeDialog.value = true
  try {
    await app.refreshAuthGuard()
  } catch (error) {
    setStatus(error.message || '初始化图形验证码失败，请稍后重试', 'error')
  }
}

function closeSendCodeDialog() {
  if (app.sendingCode.value) return
  showSendCodeDialog.value = false
}

async function handleSendCode() {
  setStatus('', 'info')
  const result = await app.sendCode()
  if (!result.ok) {
    setStatus(result.message, 'error')
    return
  }
  showSendCodeDialog.value = false
  setStatus(result.message || '验证码已发送', 'success')
}

async function handleRegister() {
  setStatus('', 'info')
  if (!app.registerForm.value.name.trim()) {
    setStatus('请输入名称', 'error')
    return
  }
  if (!app.registerForm.value.email.trim()) {
    setStatus('请输入邮箱', 'error')
    return
  }
  if (!app.registerForm.value.invite_code.trim()) {
    setStatus('请填写上传站邀请码', 'error')
    return
  }
  if (!app.registerForm.value.code.trim()) {
    setStatus('请输入邮箱验证码', 'error')
    return
  }
  if (!app.registerForm.value.password || app.registerForm.value.password.length < 6) {
    setStatus('密码至少 6 位', 'error')
    return
  }
  const result = await app.submitRegister()
  if (!result.ok) {
    setStatus(result.message, 'error')
    return
  }
  setStatus(result.message || '注册成功，请直接登录', 'success')
  mode.value = 'login'
}

async function handleForgotPassword() {
  setStatus('', 'info')
  if (!String(app.forgotPasswordForm.value.email || '').trim()) {
    setStatus('请先输入邮箱', 'error')
    return
  }
  const result = await app.submitForgotPassword()
  setStatus(result.message, result.ok ? 'success' : 'error')
}

async function handleResetPassword() {
  setStatus('', 'info')
  if (!resetToken.value) {
    setStatus('重置链接无效或已过期，请重新申请。', 'error')
    return
  }
  const result = await app.submitResetPassword(resetToken.value)
  if (!result.ok) {
    setStatus(result.message, 'error')
    return
  }
  setStatus(result.message || '密码已重置，请使用新密码登录', 'success')
  router.replace('/login')
}
</script>

<template>
  <div class="login-page">
    <section class="auth-panel app-shell-card">
      <div v-if="showModeSwitch" class="mode-switch" ref="modeSwitchRef" role="tablist" aria-label="登录与注册">
        <div class="mode-switch__indicator" :style="modeIndicatorStyle" />
        <button
          type="button"
          class="mode-switch__item"
          :class="{ active: mode === 'login' }"
          role="tab"
          :aria-selected="mode === 'login'"
          @click="switchMode('login')"
        >
          登录
        </button>
        <button
          type="button"
          class="mode-switch__item"
          :class="{ active: mode === 'register' }"
          role="tab"
          :aria-selected="mode === 'register'"
          @click="switchMode('register')"
        >
          注册
        </button>
      </div>

      <div v-else class="auth-card-head">
        <h2>{{ isForgotPassword ? '忘记密码' : '重置密码' }}</h2>
        <p>{{ isForgotPassword ? '输入上传站注册邮箱，我们将发送重置密码链接。' : '请设置新的上传站登录密码。' }}</p>
      </div>

      <p v-if="showModeSwitch" class="auth-footnote">百炼 Key 上传站与 Token 站独立登录。{{ mode === 'login' ? '原主账户可用原邮箱和密码登录。' : '上级会从你的 Key 收益和下级分成中按比例抽成。' }}</p>

      <form v-if="showModeSwitch && mode === 'login'" class="auth-form" @submit.prevent="handleSubmit">
        <label class="field">
          <span>邮箱</span>
          <input
            v-model.trim="app.loginForm.value.email"
            type="email"
            autocomplete="email"
          />
        </label>

        <label class="field">
          <span>密码</span>
          <input
            v-model="app.loginForm.value.password"
            type="password"
            autocomplete="current-password"
          />
        </label>

        <p class="auth-inline-link">
          <RouterLink to="/forgot-password">忘记密码？</RouterLink>
        </p>

        <button type="submit" class="primary-button submit-button" :disabled="app.loginLoading.value">
          {{ app.loginLoading.value ? '登录中...' : '进入工作台' }}
        </button>
      </form>

      <form v-else-if="showModeSwitch" class="auth-form" @submit.prevent="handleRegister">
        <label class="field">
          <span>名称</span>
          <input
            v-model.trim="app.registerForm.value.name"
            type="text"
            maxlength="32"
            placeholder="给这个子账户起个名字"
          />
        </label>

        <label class="field">
          <span>邮箱</span>
          <input
            v-model.trim="app.registerForm.value.email"
            type="email"
            autocomplete="email"
          />
        </label>

        <label class="field">
          <span>上传站邀请码<span class="field-required">必填</span></span>
          <input
            v-model.trim="app.registerForm.value.invite_code"
            type="text"
            maxlength="64"
            placeholder="请向邀请人获取邀请码"
          />
        </label>

        <div class="field">
          <span>邮箱验证码</span>
          <div class="code-row">
            <input
              v-model.trim="app.registerForm.value.code"
              type="text"
              maxlength="6"
            />

            <button
              type="button"
              class="secondary-button code-button"
              :disabled="sendCodeDisabled"
              @click="openSendCodeDialog"
            >
              {{
                app.sendingCode.value
                  ? '发送中...'
                  : app.cooldown.value > 0
                    ? `${app.cooldown.value}s`
                    : '发送验证码'
              }}
            </button>
          </div>
        </div>

        <label class="field">
          <span>密码</span>
          <input
            v-model="app.registerForm.value.password"
            type="password"
            autocomplete="new-password"
            placeholder="至少 6 位"
          />
        </label>

        <button type="submit" class="primary-button submit-button" :disabled="registerSubmitting">
          {{ registerSubmitting ? '处理中...' : '注册并绑定邀请人' }}
        </button>
      </form>

      <form v-else-if="isForgotPassword" class="auth-form" @submit.prevent="handleForgotPassword">
        <label class="field">
          <span>注册邮箱</span>
          <input
            v-model.trim="app.forgotPasswordForm.value.email"
            type="email"
            autocomplete="email"
            placeholder="上传站登录邮箱"
          />
        </label>

        <div class="field">
          <span>图形验证码</span>
          <div class="captcha-row">
            <button
              type="button"
              class="captcha-preview"
              :disabled="app.authGuard.refreshing"
              @click="app.refreshAuthGuard"
            >
              <img
                v-if="app.authGuard.captchaImage"
                :key="app.authGuard.captchaId"
                :src="app.authGuard.captchaImage"
                alt="图形验证码"
              />
              <span v-else class="captcha-preview__placeholder">加载中</span>
            </button>
            <input
              v-model.trim="app.authGuard.captchaCode"
              type="text"
              maxlength="6"
              autocomplete="off"
              placeholder="输入图中字符"
            />
            <button
              type="button"
              class="secondary-button refresh-button"
              :disabled="app.authGuard.refreshing"
              @click="app.refreshAuthGuard"
            >
              刷新
            </button>
          </div>
          <small v-if="app.authGuard.solving || !app.authGuard.workloadReady" class="field-hint">
            {{ app.authGuard.solving ? '正在进行人机校验…' : '准备人机校验…' }}
          </small>
        </div>

        <button type="submit" class="primary-button submit-button" :disabled="forgotSubmitting">
          {{ app.forgotPasswordLoading.value ? '发送中...' : forgotSubmitting ? '校验中...' : '发送重置邮件' }}
        </button>
      </form>

      <form v-else-if="isResetPassword" class="auth-form" @submit.prevent="handleResetPassword">
        <template v-if="resetToken">
          <label class="field">
            <span>新密码</span>
            <input
              v-model="app.resetPasswordForm.value.password"
              type="password"
              autocomplete="new-password"
              placeholder="至少 6 位"
            />
          </label>
          <label class="field">
            <span>确认新密码</span>
            <input
              v-model="app.resetPasswordForm.value.confirmPassword"
              type="password"
              autocomplete="new-password"
              placeholder="再次输入新密码"
            />
          </label>
          <button type="submit" class="primary-button submit-button" :disabled="resetSubmitting">
            {{ resetSubmitting ? '提交中...' : '确认重置' }}
          </button>
        </template>
      </form>

      <p v-if="!showModeSwitch" class="auth-footnote">
        <template v-if="isForgotPassword">
          想起密码了？
          <RouterLink to="/login">返回登录</RouterLink>
        </template>
        <template v-else>
          <RouterLink to="/login">返回登录</RouterLink>
        </template>
      </p>
    </section>

    <aside class="auth-shell__animation" aria-hidden="true">
      <div ref="authAnimationRef" class="auth-shell__animation-canvas" />
    </aside>

    <Transition name="auth-guard-dialog">
      <div v-if="showSendCodeDialog" class="dialog-overlay" @mousedown.self="closeSendCodeDialog">
        <div class="dialog-card auth-guard-dialog">
          <div class="dialog-header auth-guard-dialog__header">
            <button type="button" class="dialog-close-icon" :disabled="app.sendingCode.value" @click="closeSendCodeDialog">
              <svg viewBox="0 0 1024 1024" aria-hidden="true">
                <path d="M566.98 521.1 856.88 231.19c14.64-14.63 14.64-38.76 0-53.39l-1.58-1.58c-14.63-14.64-38.76-14.64-53.39 0L512 466.52 222.09 176.21c-14.63-14.64-38.76-14.64-53.39 0l-1.58 1.58c-15.03 14.63-15.03 38.76 0 53.39l289.91 289.91L167.12 811c-14.64 14.63-14.64 38.76 0 53.39l1.58 1.58c14.63 14.63 38.76 14.63 53.39 0L512 576.07l289.91 289.91c14.63 14.63 38.76 14.63 53.39 0l1.58-1.58c14.64-14.63 14.64-38.76 0-53.39L566.98 521.1z" fill="currentColor" />
              </svg>
            </button>
            <button type="button" class="primary-button auth-guard-dialog__submit" :disabled="app.sendingCode.value || app.authGuard.refreshing || app.authGuard.solving" @click="handleSendCode">
              {{ app.sendingCode.value ? '发送中...' : '确认发送' }}
            </button>
          </div>

          <div class="auth-guard-dialog__body">
            <div class="field auth-guard-field">
              <span>图形验证码</span>
              <div class="captcha-row auth-guard-row">
                <button
                  type="button"
                  class="captcha-preview"
                  :disabled="app.authGuard.refreshing"
                  @click="app.refreshAuthGuard"
                >
                  <img
                    v-if="app.authGuard.captchaImage"
                    :key="app.authGuard.captchaId"
                    :src="app.authGuard.captchaImage"
                    alt="图形验证码"
                  />
                  <span v-else class="captcha-preview__placeholder">加载中</span>
                </button>

                <input
                  v-model.trim="app.authGuard.captchaCode"
                  type="text"
                  maxlength="6"
                />

                <button
                  type="button"
                  class="secondary-button refresh-button"
                  :disabled="app.authGuard.refreshing"
                  @click="app.refreshAuthGuard"
                >
                  刷新
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>

<style scoped>
.login-page {
  display: grid;
  grid-template-columns: 1fr;
  justify-items: center;
  align-content: center;
  justify-content: center;
  min-height: 100vh;
  gap: 4px;
  padding: 20px;
}

.auth-shell__animation {
  width: min(100%, 520px);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  pointer-events: none;
}

.auth-shell__animation-canvas {
  width: 100%;
  height: clamp(220px, 28vw, 320px);
  position: relative;
  z-index: 0;
}

@media (min-width: 900px) {
  .login-page {
    max-width: 1000px;
    margin: 0 auto;
    padding-top: 128px;
    grid-template-columns: minmax(0, 1fr) min(100%, 460px);
    align-items: center;
    gap: 40px;
  }

  .auth-panel {
    grid-column: 2;
    grid-row: 1;
  }

  .auth-shell__animation {
    grid-column: 1;
    grid-row: 1;
    width: 100%;
    max-width: 440px;
  }

}

.auth-guard-dialog-enter-active,
.auth-guard-dialog-leave-active {
  transition: opacity 0.22s ease;
}

.auth-guard-dialog-enter-active .dialog-card,
.auth-guard-dialog-leave-active .dialog-card {
  transition: transform 0.22s ease, opacity 0.22s ease;
}

.auth-guard-dialog-enter-from,
.auth-guard-dialog-leave-to {
  opacity: 0;
}

.auth-guard-dialog-enter-from .dialog-card,
.auth-guard-dialog-leave-to .dialog-card {
  opacity: 0;
  transform: translateY(10px) scale(0.985);
}

.auth-panel {
  display: grid;
  align-content: center;
  gap: 18px;
  width: min(100%, 460px);
  min-height: auto;
  padding: 32px;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.mode-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  width: fit-content;
  max-width: 100%;
  margin: 0 auto;
  justify-self: center;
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
}

.mode-switch::before {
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

.mode-switch__indicator {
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

.mode-switch__item {
  position: relative;
  z-index: 1;
  min-height: 42px;
  border: 0;
  padding: 8px 18px;
  border-radius: 999px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  transition: color 0.2s ease;
}

.mode-switch__item:hover {
  color: var(--text-primary);
}

.mode-switch__item.active {
  color: #6b6b6b;
  font-weight: 600;
}

.auth-card-head {
  display: grid;
  gap: 6px;
  text-align: center;
}

.auth-card-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: var(--text-primary);
}

.auth-card-head p {
  margin: 0;
  font-size: 13px;
  line-height: 1.5;
  color: var(--text-secondary);
}

.auth-form {
  display: grid;
  gap: 16px;
}

.auth-inline-link {
  margin: -6px 0 0;
  text-align: right;
}

.auth-inline-link a,
.auth-footnote a {
  color: #2783de;
  text-decoration: none;
}

.auth-inline-link a:hover,
.auth-footnote a:hover {
  text-decoration: underline;
}

.auth-footnote {
  margin: 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
}

.field-hint {
  font-size: 12px;
  color: var(--text-tertiary, #8b8b8b);
}

.field {
  display: grid;
  gap: 8px;
}

.field > span {
  font-size: 13px;
  font-weight: 400;
  color: var(--text-secondary);
}

.field input {
  min-height: 46px;
  padding: 10px 14px;
  border: 0;
  box-shadow: none;
}

.field-required {
  margin-left: 6px;
  padding: 1px 6px;
  font-size: 11px;
  font-weight: 500;
  color: var(--danger, #e5484d);
  background: rgba(229, 72, 77, 0.1);
  border-radius: 4px;
}

.field input:focus {
  border: 0;
  box-shadow: none;
}

.captcha-row {
  display: grid;
  grid-template-columns: 132px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
}

.code-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
}

.captcha-preview {
  height: 46px;
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: 14px;
  background: #f8fafc;
  overflow: hidden;
}

.captcha-preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.captcha-preview__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--text-tertiary);
  font-size: 12px;
}

.refresh-button,
.code-button {
  white-space: nowrap;
}

.code-button {
  min-height: 46px;
  padding: 0 18px;
  font-weight: 400;
  align-self: stretch;
}

.auth-guard-dialog {
  width: min(100%, 560px);
}

.auth-guard-dialog__header {
  justify-content: space-between;
}

.auth-guard-dialog__submit {
  min-height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  background: #2783de;
  box-shadow: none;
  font-weight: 400;
}

.auth-guard-dialog__submit:hover:not(:disabled) {
  background: #1f72c6;
  transform: none;
  box-shadow: none;
}

.auth-guard-dialog__body {
  display: grid;
  gap: 14px;
}

.auth-guard-field {
  gap: 10px;
}

.auth-guard-row {
  grid-template-columns: 132px minmax(0, 1fr) auto;
}

.auth-guard-row input {
  background: #f3f3f3;
}

.auth-guard-row input:focus {
  background: #f3f3f3;
}

.submit-button {
  width: 100%;
  min-height: 46px;
  margin-top: 4px;
  border-radius: 6px;
  background: #2783de;
  box-shadow: none;
  font-weight: 400;
}

.submit-button:hover:not(:disabled) {
  background: #1f76cd;
  transform: none;
  box-shadow: none;
}

@media (max-width: 1100px) {
  .auth-panel {
    min-height: auto;
  }
}

@media (max-width: 640px) {
  .login-page {
    padding: 12px;
    gap: 8px;
  }

  .auth-panel {
    padding: 20px;
    border-radius: 22px;
  }

  .auth-shell__animation {
    width: min(100%, 420px);
    gap: 10px;
  }

  .captcha-row,
  .auth-guard-row,
  .code-row {
    grid-template-columns: 1fr;
  }
}
</style>
