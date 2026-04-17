<template>
  <div id="app-theme" :style="themeVars" style="min-height:100vh; position:relative; overflow-x:hidden; background-color:var(--clr-bg-base);">

    <!-- Fixed wave background — inside wrapper so CSS vars apply -->
    <div class="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      <!-- Base blush -->
      <div class="absolute inset-0" :style="{ background: `linear-gradient(160deg, var(--clr-bg-base) 0%, var(--clr-bg-mid) 50%, var(--clr-bg-deep) 100%)` }" />

      <!-- Wave 1 — bottom -->
      <svg class="absolute bottom-0 w-full" viewBox="0 0 1440 260" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <path fill="var(--clr-wave-1)" fill-opacity="0.35"
          d="M0,160 C240,220 480,80 720,140 C960,200 1200,100 1440,160 L1440,260 L0,260 Z"/>
      </svg>

      <!-- Wave 2 — mid -->
      <svg class="absolute bottom-0 w-full" viewBox="0 0 1440 200" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <path fill="var(--clr-wave-2)" fill-opacity="0.18"
          d="M0,100 C360,160 720,40 1080,120 C1260,160 1380,80 1440,100 L1440,200 L0,200 Z"/>
      </svg>

      <!-- Wave 3 — top accent -->
      <svg class="absolute top-0 w-full rotate-180" viewBox="0 0 1440 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <path fill="var(--clr-wave-1)" fill-opacity="0.2"
          d="M0,60 C360,100 720,20 1080,80 C1260,110 1380,40 1440,60 L1440,120 L0,120 Z"/>
      </svg>

      <!-- Scattered dots -->
      <div class="absolute top-[12%] left-[8%] w-3 h-3 rounded-full opacity-30" :style="{ background: 'var(--clr-primary)' }" />
      <div class="absolute top-[22%] right-[12%] w-2 h-2 rounded-full opacity-20" :style="{ background: 'var(--clr-primary-dark)' }" />
      <div class="absolute top-[55%] left-[5%] w-2 h-2 rounded-full opacity-25" :style="{ background: 'var(--clr-primary)' }" />
      <div class="absolute top-[70%] right-[7%] w-4 h-4 rounded-full opacity-15" :style="{ background: 'var(--clr-border)' }" />
      <div class="absolute top-[38%] left-[88%] w-2 h-2 rounded-full opacity-20" :style="{ background: 'var(--clr-primary-dark)' }" />

      <!-- Subtle decorative accents (theme-sensitive) -->
      <span class="absolute top-[18%] left-[15%] text-xl opacity-10 select-none">{{ session.profile === 'her' ? '🌸' : '❄️' }}</span>
      <span class="absolute top-[42%] right-[14%] text-lg opacity-10 select-none">{{ session.profile === 'her' ? '🌸' : '❄️' }}</span>
      <span class="absolute top-[75%] left-[20%] text-2xl opacity-10 select-none">{{ session.profile === 'her' ? '🌸' : '❄️' }}</span>
    </div>

    <ProfileBar />

    <RouterView v-slot="{ Component }">
      <Transition name="fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useSessionStore } from './stores/session.js'
import ProfileBar from './components/ProfileBar.vue'

const session = useSessionStore()

const THEMES = {
  her: {
    '--clr-primary':      '#e07098',
    '--clr-primary-dark': '#b84a74',
    '--clr-primary-deep': '#7c2d52',
    '--clr-muted':        '#c47a9a',
    '--clr-light':        '#a85070',
    '--clr-surface':      '#fce8f1',
    '--clr-border':       '#f4aec8',
    '--clr-bg':           '#fdf2f8',
    '--clr-gradient':     'linear-gradient(135deg, #e07098, #c4587a)',
    '--clr-bg-base':      '#fdf0f5',
    '--clr-bg-mid':       '#fce8f1',
    '--clr-bg-deep':      '#f9d5e5',
    '--clr-wave-1':       '#f4aec8',
    '--clr-wave-2':       '#e07098',
  },
  him: {
    '--clr-primary':      '#4ab4e0',
    '--clr-primary-dark': '#1a6a8a',
    '--clr-primary-deep': '#0d4a62',
    '--clr-muted':        '#5a9ab8',
    '--clr-light':        '#3a7a98',
    '--clr-surface':      '#e6f4fb',
    '--clr-border':       '#9ecfec',
    '--clr-bg':           '#f0f8ff',
    '--clr-gradient':     'linear-gradient(135deg, #4ab4e0, #2896c8)',
    '--clr-bg-base':      '#f0f8ff',
    '--clr-bg-mid':       '#e6f4fb',
    '--clr-bg-deep':      '#d6efff',
    '--clr-wave-1':       '#9ecfec',
    '--clr-wave-2':       '#4ab4e0',
  },
}

const themeVars = computed(() => THEMES[session.profile] ?? THEMES.her)
</script>

<style>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
