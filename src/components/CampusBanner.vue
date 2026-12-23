<template>
  <div class="banner">
    <strong>云工开物</strong><small>高校激励计划</small>
    <p>青春有为全力开！邀请好友领福利</p>
    <svg viewBox="0 0 330 120">
      <defs>
        <linearGradient id="sky-wing" x2=".3" y2="1">
          <stop stop-color="#c9f4ff"/><stop offset=".52" stop-color="#6db6ff"/><stop offset="1" stop-color="#2560c4"/>
        </linearGradient>
      </defs>
      <path fill="#ffffffad" d="M0 120q2-19 21-17 1-14 15-13 9-25 38-13 13-19 34 1l30 42ZM202 120l-9-53q3-17 19-10 0-30 37-20 9-17 26-7 11-11 18 6 29-1 27 27l10 8v49Z"/>
      <path fill="#ffca6e" d="M12 120Q57 80 131 77C231 74 218-40 330 31v15C216-22 243 94 144 100L79 120Z"/>
      <path fill="#fff3a6" d="M10 120Q57 78 131 75C231 72 218-41 330 29v5C218-37 232 79 131 81Q57 85 18 120Z"/>
      <g transform="translate(176 71) rotate(-13)">
        <path fill="url(#sky-wing)" d="M-5-9Q-41-95-58-54Q-61-39-34-5L70 8 98-32Q93-46 83-37L54-14Z"/>
        <path fill="#ffffffc9" d="m-49-25 27-8 3 6-27 7Zm119 5 16 9 4-6-14-8Z"/>
        <path fill="url(#sky-wing)" d="M-62-8Q-45-31 74-8Q85-3 54 6Q-26 37-62 9Z"/>
        <path fill="#e4f8ff" d="M-46-16Q-21-24 18-17Q-13-18-45-13Z"/>
        <path fill="#ffd09e" d="M-11-20q-19-2-25-23l3-2q12 13 27 12Z"/>
        <path fill="#ff8543" d="M-12-14q0-23 24-20l12 23Z"/>
        <path fill="#ff684c" d="M8-28q19-1 45-13l-9 10 11 3q-20 6-43 5Z"/>
        <circle cx="0" cy="-46" r="19" fill="#653c31"/>
        <circle cx="-4" cy="-43" r="16" fill="#ffdbb7"/>
        <path fill="#673828" d="M-22-48q-3-21 21-19 24 1 16 25L2-57q-5 7-24 9Z"/>
        <g stroke="#094a92" stroke-width="3" fill="#cef1ff">
          <circle cx="-15" cy="-46" r="7"/><circle cx="1" cy="-46" r="8"/>
        </g>
        <circle cx="-16" cy="-46" r="2" fill="#23345d"/><circle cx="0" cy="-46" r="2" fill="#23345d"/>
        <path d="M-11-36h9q-5 9-9 0" fill="#f0573c"/>
        <path fill="url(#sky-wing)" d="M-17 4Q76 57 87 28L33-2Z"/>
        <path fill="#cdeaff" d="m33-2 53 30-55-26-48 2Z"/>
        <path fill="#649ff4" d="M-54-12q18 16-1 26l-14-11Z"/>
        <ellipse cx="-67" cy="2" rx="11" ry="31" stroke="white" stroke-width="1.5" fill="#ffffff52"/>
        <circle cx="-67" cy="2" r="6" fill="#fff"/>
      </g>
      <path fill="#fff" d="m60 30 3 10 10 3-10 3-3 10-3-10-10-3 10-3Zm222 36 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/>
      <path fill="#89e6db" d="m35 12 27-4 15 14-27 4Z"/>
      <path fill="#ffe7a3" d="m303 5-17 20 12 1 8 10Z"/>
    </svg>
  </div>
</template>

<style scoped>
.banner {
  height: 20cqw;
  background: linear-gradient(120deg,#daecff,#a8ceff 58%,#d4e8ff);
  position: relative;
  padding: 4cqw 5cqw;
  color: #1146b9;
}
strong { font-size: 5.4cqw; font-weight: 900; letter-spacing: -.25cqw; color: #125bef; font-style: italic; }
small { background: #5186fe; color: white; padding: .25cqw .7cqw; margin-left: 1cqw; font-size: 2cqw; }
p { margin: .5cqw 0; font-size: 1.78cqw; }
svg { position: absolute; height: 100%; right: 0; top: 0; }
</style>
