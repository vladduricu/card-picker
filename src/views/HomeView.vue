<template>
  <div class="flex flex-col items-center justify-center min-h-screen px-6 py-12 gap-8">

    <!-- Title -->
    <div class="text-center space-y-2">
      <h1 class="text-5xl font-bold text-rose-dark" style="font-family:'Dancing Script',cursive; color:var(--clr-primary-dark);">
        Outfit Picker ✨
      </h1>
      <p class="text-plum-light text-lg" style="font-family:'Dancing Script',cursive; color:var(--clr-light);">
        how will you dress today?
      </p>
    </div>

    <!-- Mode cards -->
    <div class="flex flex-col md:flex-row gap-5 w-full max-w-lg">
      <button @click="selectMode('outfit')" class="mode-card">
        <div class="text-5xl">👗</div>
        <div class="mode-title">Full Outfits</div>
        <div class="mode-desc">Pick a complete look — one card, one outfit</div>
      </button>

      <button @click="selectMode('pieces')" class="mode-card">
        <div class="text-5xl">🎀</div>
        <div class="mode-title">Mix & Match</div>
        <div class="mode-desc">Cards assembled from your tops, bottoms & shoes</div>
      </button>
    </div>

    <!-- Admin link -->
    <button
      @click="router.push('/admin')"
      class="text-xs underline underline-offset-4 transition-colors"
      style="color:var(--clr-muted);"
    >
      ⚙️ manage wardrobe
    </button>

    <!-- Decorative cards preview -->
    <div class="flex gap-3 mt-2 opacity-50 pointer-events-none">
      <div v-for="i in 3" :key="i"
        class="w-14 h-20 rounded-2xl border-2 flex items-center justify-center text-xl shadow-sm"
        style="border-color:var(--clr-border); background:white;"
        :style="{ transform: `rotate(${(i - 2) * 7}deg)` }"
      >
        🃏
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
import { useSessionStore } from '../stores/session.js'

const session = useSessionStore()

function selectMode(mode) {
  session.setMode(mode)
  router.push('/filter')
}
</script>

<style scoped>
@reference "tailwindcss";

.mode-card {
  @apply relative flex flex-col items-center gap-3 p-7 rounded-3xl
         cursor-pointer transition-all duration-200 text-center
         hover:scale-[1.03] active:scale-[0.97];
  background: rgba(255,255,255,0.65);
  border: 2px solid var(--clr-border);
  backdrop-filter: blur(6px);
  box-shadow: 0 4px 24px color-mix(in srgb, var(--clr-primary) 12%, transparent);
  min-height: 170px;
}
.mode-card:hover {
  background: rgba(255,255,255,0.85);
  border-color: var(--clr-primary);
  box-shadow: 0 8px 32px color-mix(in srgb, var(--clr-primary) 22%, transparent);
}

.mode-title {
  font-family: 'Dancing Script', cursive;
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--clr-primary-dark);
}

.mode-desc {
  font-size: 0.8rem;
  color: var(--clr-light);
  line-height: 1.4;
}
</style>
