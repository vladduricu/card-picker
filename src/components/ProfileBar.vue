<template>
  <div class="profile-bar">
    <span class="profile-bar__name">
      {{ session.profile === 'her' ? '💗 Her wardrobe' : '💙 His wardrobe' }}
    </span>
    <div class="profile-bar__toggle">
      <button
        class="profile-bar__segment"
        :class="{ 'profile-bar__segment--active': session.profile === 'her' }"
        @click="switchTo('her')"
      >
        Her 💗
      </button>
      <button
        class="profile-bar__segment"
        :class="{ 'profile-bar__segment--active': session.profile === 'him' }"
        @click="switchTo('him')"
      >
        Him 💙
      </button>
    </div>
  </div>
</template>

<script setup>
import { useSessionStore } from '../stores/session.js'
import { useRouter } from 'vue-router'

const session = useSessionStore()
const router  = useRouter()

function switchTo(profile) {
  if (session.profile === profile) return
  session.setProfile(profile)
  router.push('/')
}
</script>

<style scoped>
.profile-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 14px;
  background: linear-gradient(135deg, var(--clr-surface), var(--clr-bg));
  border-bottom: 1px solid var(--clr-border);
  flex-shrink: 0;
  position: relative;
  z-index: 10;
  transition: background 0.3s ease, border-color 0.3s ease;
}

.profile-bar__name {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--clr-primary-dark);
  font-family: 'Dancing Script', cursive;
}

.profile-bar__toggle {
  display: flex;
  border: 1.5px solid var(--clr-border);
  border-radius: 9999px;
  overflow: hidden;
  transition: border-color 0.3s ease;
}

.profile-bar__segment {
  padding: 3px 12px;
  font-size: 0.72rem;
  font-weight: 600;
  background: white;
  color: var(--clr-muted);
  border: none;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
  font-family: 'Nunito', sans-serif;
}

.profile-bar__segment--active {
  background: var(--clr-primary);
  color: white;
}

.profile-bar__segment:hover:not(.profile-bar__segment--active) {
  background: var(--clr-surface);
}
</style>
