<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import TutorialDemo from './TutorialDemo.vue'
import TutorialText from './TutorialText.vue'
import { useSubApp } from '../composables/useSubApp'
import { tutorialSteps as steps } from './tutorialSteps'

const { isAuthenticated, currentUser, parentContact, fetchParentContact, fetchParentContactImage } = useSubApp()
const hasParent = computed(() => Boolean(currentUser.value?.parent_user_id))
const current = ref(0)
const selected = ref(0)
const step = computed(() => steps[current.value])
const showSupplement = ref(false)
const help = computed(() => step.value.help)
function toggleHelp(event) {
  if (!event.target.isConnected) return
  selected.value = 0
  showSupplement.value = event.target.open
}
const demo = ref(null)
const heading = ref(null)
const dialog = ref(null)
const preview = ref(null)
const fullSize = ref(false)
const contactStatus = ref('idle')
const contactImage = ref('')
const imageError = ref(false)
const imageController = new AbortController()

async function loadContact() {
  if (!isAuthenticated.value || !hasParent.value || contactStatus.value === 'loading') return
  contactStatus.value = 'loading'
  const result = await fetchParentContact()
  if (!result.ok) {
    contactStatus.value = 'error'
    return
  }
  contactStatus.value = 'ready'
  const path = parentContact.value.wechat_image_proxy_path
  if (!path || imageController.signal.aborted) return
  try {
    const image = await fetchParentContactImage(path, imageController.signal)
    if (!imageController.signal.aborted) contactImage.value = URL.createObjectURL(image)
  } catch {
    imageError.value = true
  }
}

onBeforeUnmount(() => {
  imageController.abort()
  if (contactImage.value) URL.revokeObjectURL(contactImage.value)
})

async function selectStep(index) {
  if (index < 0 || index >= steps.length || index === current.value) return
  current.value = index
  showSupplement.value = false
  selected.value = 0
  if (index === 2 && contactStatus.value === 'idle') loadContact()
  await nextTick()
  heading.value.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: 'instant' })
}

function enlarge(image) {
  preview.value = image
  fullSize.value = false
  dialog.value.showModal()
}
</script>

<template>
  <div class="tutorial">
    <h1>使用教程</h1>
    <nav aria-label="步骤导航">
      <button v-for="(item, index) in steps" :key="item.label"
        :aria-current="current === index ? 'step' : undefined" @click="selectStep(index)">
        <span>{{ index + 1 }}</span>{{ item.label }}
      </button>
    </nav>

    <aside v-if="current === 2" class="contact" aria-labelledby="contact-title">
      <div>
        <strong id="contact-title">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4v-.2"/></svg>
          {{ isAuthenticated && !hasParent ? '领取前请确认试用资格及配置' : '领取前请先联系上级' }}
        </strong>
        <p><template v-if="hasParent">确认试用资格和配置，</template>请勿发送密钥或密码。</p>
        <div v-if="!isAuthenticated || hasParent" class="contact-links" aria-live="polite">
          <template v-if="!isAuthenticated">登录后可查看上级联系方式。</template>
          <template v-else-if="contactStatus === 'loading'">正在加载上级联系方式…</template>
          <template v-else-if="contactStatus === 'error'">
            联系方式加载失败 <button @click="loadContact">重新加载</button>
          </template>
          <template v-else-if="contactStatus === 'ready'">
            <span v-if="parentContact.wechat_account">上级微信号 <b>{{ parentContact.wechat_account }}</b></span>
            <a v-if="parentContact.qq_group_url" :href="parentContact.qq_group_url" target="_blank" rel="noopener noreferrer">加入上级的 QQ 群</a>
            <RouterLink v-if="imageError" to="/app/me/contact">查看上级微信图片</RouterLink>
            <template v-if="!parentContact.wechat_account && !parentContact.qq_group_url && !parentContact.wechat_image_proxy_path">
              上级暂未设置联系方式。
            </template>
          </template>
        </div>
      </div>
      <button v-if="hasParent && contactImage && !imageError" class="contact-image" aria-label="放大上级微信图片"
        @click="enlarge({ image: contactImage, alt: '上级微信图片' })">
        <img :src="contactImage" alt="上级微信图片" @error="imageError = true" />
      </button>
    </aside>

    <section :key="current" class="lesson" aria-labelledby="lesson-title">
      <div class="lesson-header">
        <h2 id="lesson-title" ref="heading" tabindex="-1">{{ step.title }}</h2>
        <p v-if="step.intro" class="intro"><TutorialText :text="step.intro" /></p>
        <a v-if="step.link" class="action" :href="step.link" target="_blank" rel="noopener noreferrer">
          {{ step.action }}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg>
        </a>
        <RouterLink v-else-if="step.route && isAuthenticated && !(current === 3 && currentUser?.provider_withdraw_only)" class="action" :to="step.route">
          {{ step.action }}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
        </RouterLink>
      </div>
      <details class="instructions" @toggle="toggleHelp">
        <summary>{{ help.question }}</summary>
        <p><TutorialText :text="help.text" /></p>
        <a v-if="help.link" :href="help.link" target="_blank" rel="noopener noreferrer">{{ help.action }} ↗</a>
        <ol v-if="help.items[0].text">
          <li v-for="(item, index) in help.items" :key="item.scene" :class="{ selected: selected === index }">
            <h3>
              <button :aria-pressed="selected === index" aria-controls="tutorial-demo" @click="demo.jump(index)">
                {{ item.title }}
              </button>
            </h3>
            <p><TutorialText :text="item.text" /></p>
          </li>
        </ol>
        <dl v-if="help.fields">
          <template v-for="[label, value] in help.fields" :key="label">
            <dt>{{ label }}</dt><dd><TutorialText :text="value" /></dd>
          </template>
        </dl>
        <p v-if="help.note"><TutorialText :text="help.note" /></p>
      </details>

      <TutorialDemo ref="demo" :key="showSupplement" :items="showSupplement ? help.items : step.items" :suspended="!!preview"
        @select="selected = $event" @preview="enlarge" />
    </section>

    <footer>
      <button v-if="current > 0" class="back" @click="selectStep(current - 1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>上一步
      </button>
      <button v-if="current < steps.length - 1" class="next" @click="selectStep(current + 1)">
        下一步<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>
      </button>
      <RouterLink v-else-if="isAuthenticated" class="next" to="/app/provider-keys">前往 Key 管理</RouterLink>
    </footer>

    <dialog ref="dialog" :aria-label="preview?.alt" @click.self="dialog.close()" @close="preview = null">
      <button class="close" aria-label="关闭预览" @click="dialog.close()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>
      </button>
      <button v-if="preview" class="zoom" :class="{ full: fullSize }" :aria-label="fullSize ? '适应窗口' : '查看原图'"
        @click="fullSize = !fullSize">
        <img :src="preview.image" :alt="preview.alt" />
      </button>
    </dialog>
  </div>
</template>

<style scoped>
.tutorial {
  --blue: #206cea;
  --muted: #53617a;
  width: min(100%, 1000px);
  margin: 0 auto;
  font-size: 14px;
  line-height: 1.7;
}
h1, h2, h3, ol, p, figure, dd { margin: 0; }
h1 { font-size: 24px; line-height: 40px; }
h2 { font-size: 21px; line-height: 1.45; outline: none; }
h3 { font-size: 15px; font-weight: 600; }
button {
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
}
button, .action, footer a { display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
svg {
  width: 17px;
  height: 17px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
a, .contact-links button { color: var(--blue); font-weight: 500; }
a:hover, .contact-links button:hover { color: var(--accent-hover); }
nav {
  margin: 18px 0 32px;
  display: flex;
  justify-content: space-between;
  border-bottom: 1px solid var(--border-color);
}
nav button {
  position: relative;
  padding: 10px 0 16px;
  gap: 9px;
  color: var(--muted);
  font-weight: 500;
  white-space: nowrap;
}
nav button span {
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  background: #e7e9ee;
  border-radius: 50%;
  font-size: 13px;
  font-weight: 600;
}
nav button:hover, nav [aria-current] { color: var(--blue); }
nav [aria-current] span, .next { background: var(--blue); color: white; }
nav [aria-current]::after {
  content: '';
  position: absolute;
  bottom: -1px;
  inset-inline: 0;
  height: 2px;
  background: currentColor;
}
.lesson {
  display: grid;
  grid-template-columns: minmax(270px, 33%) minmax(0, 1fr);
  grid-template-rows: auto auto 1fr;
  column-gap: clamp(28px, 4vw, 54px);
  align-items: start;
}
.lesson-header, .instructions { min-width: 0; }
.instructions { grid-area: 2 / 1; margin-top: 26px; }
.player { grid-area: 1 / 2 / 4 / 3; }
.intro, .instructions { color: var(--muted); line-height: 1.75; text-wrap: pretty; }
.intro { margin-top: 14px; }
.action svg { width: 15px; }
.action {
  margin-top: 20px;
  padding: 0 18px;
  min-height: 40px;
  border-radius: 10px;
  background: var(--blue);
  color: white;
}
.action:hover { background: var(--accent-hover); }
.instructions { font-size: 13px; }
.instructions summary { cursor: pointer; width: fit-content; }
.instructions summary:hover { color: var(--text-primary); }
.instructions > p { margin-top: 8px; line-height: 1.9; }
ol { list-style: none; padding: 0; margin-top: 16px; }
li { position: relative; padding-left: 25px; }
li:not(:last-child) { padding-bottom: 22px; }
li:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 6px;
  top: 13px;
  bottom: -13px;
  width: 1px;
  background: #d4dbe6;
}
li::after {
  content: '';
  position: absolute;
  left: 2px;
  top: 9px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #c3cdda;
  box-shadow: 0 0 0 5px var(--bg-color);
}
.selected::after { background: var(--blue); box-shadow: 0 0 0 4px #dfebff; }
li p { margin-top: 4px; }
.instructions a { display: inline-block; margin-top: 6px; }
h3 button { display: block; text-align: left; font-weight: 600; }
h3 button::after { content: ''; position: absolute; inset: -5px 0 10px; }
h3 button:hover, .selected h3 { color: var(--blue); }
dl { display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; font-size: 13px; }
dt { font-weight: 500; }
footer {
  display: flex;
  align-items: center;
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}
.back { color: var(--muted); min-height: 40px; }
.next {
  margin-left: auto;
  min-height: 40px;
  border-radius: 10px;
  padding: 0 18px;
  font-weight: 500;
}
.next:hover { color: white; background: var(--accent-hover); }
.contact {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  margin: -6px 0 26px;
  padding: 14px 18px;
  background: #fff4df;
  border-radius: 12px;
  color: #814811;
  overflow-wrap: anywhere;
}
.contact strong { display: flex; align-items: center; gap: 7px; font-size: 15px; }
.contact p { margin-top: 3px; }
.contact-links { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 6px; }
.contact-image { width: 84px; flex: none; cursor: zoom-in; }
.contact-image img { max-height: 88px; border-radius: 6px; }
dialog {
  padding: 0;
  border: 0;
  border-radius: 10px;
  max-width: 94vw;
  max-height: 86dvh;
  background: transparent;
}
dialog::backdrop { background: rgb(14 21 33 / 74%); }
.close {
  position: fixed;
  top: 10px;
  right: 12px;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: white;
  z-index: 1;
}
.zoom { display: block; cursor: zoom-in; }
.zoom img { display: block; max-height: 86dvh; max-width: 94vw; }
.zoom.full { cursor: zoom-out; }
.zoom.full img { max-height: none; max-width: none; }
:global(body:has(.tutorial dialog[open])) { overflow: hidden; }

@media (max-width: 979px) {
  .lesson { display: flex; flex-direction: column; gap: 20px; }
  .lesson > * { width: 100%; }
  .instructions { order: 1; margin-top: 0; }
  .player { max-width: 630px; align-self: center; }
  nav { margin: 14px 0 24px; }
  nav button { gap: 5px; font-size: 13px; }
  nav button span { width: 20px; height: 20px; font-size: 12px; }
}
@media (max-width: 720px) {
  h1 { font-size: 22px; line-height: 32px; }
  h2 { font-size: 19px; }
  nav {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 2px;
    padding-bottom: 14px;
    margin-bottom: 20px;
  }
  nav button { padding: 0; min-height: 40px; border-radius: 9px; }
  nav [aria-current] { background: var(--accent-soft); }
  nav [aria-current]::after { display: none; }
  .contact { padding: 14px; gap: 10px; }
  .contact-links { flex-direction: column; align-items: flex-start; }
  .contact-image { width: 72px; }
  .contact-image img { max-height: 84px; }
}
@media (max-width: 365px) {
  nav button { font-size: 12px; gap: 3px; }
  nav button span { width: 16px; height: 16px; font-size: 11px; }
}
</style>
