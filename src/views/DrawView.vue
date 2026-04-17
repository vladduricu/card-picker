<template>
  <div class="flex flex-col min-h-screen">

    <!-- Header -->
    <header class="flex items-center gap-3 px-5 py-4 border-b flex-shrink-0" style="border-color:var(--clr-border);">
      <button @click="router.push('/filter')" class="p-1 -ml-1 transition-colors" style="color:var(--clr-primary);">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
      </button>
      <div>
        <h2 style="font-family:'Dancing Script',cursive; font-size:1.4rem; color:var(--clr-primary-dark);">Pick Your Card</h2>
        <p class="text-xs" style="color:var(--clr-light);">tap a card to reveal your outfit</p>
      </div>
    </header>

    <!-- Cards area -->
    <div class="flex-1 flex flex-col items-center justify-center px-5 py-8 gap-8">

      <Transition name="hint-fade">
        <p v-if="!selectedOutfit" class="text-sm animate-pulse" style="color:var(--clr-muted); font-family:'Dancing Script',cursive; font-size:1.1rem;">
          choose one card — destiny awaits 🌸
        </p>
      </Transition>

      <!-- Cards -->
      <div class="flex flex-col md:flex-row gap-4 w-full max-w-2xl">
        <div
          v-for="outfit in visibleCards"
          :key="outfit.id"
          class="flex-1 transition-all duration-500"
          :class="{
            'opacity-30 scale-95 pointer-events-none': selectedOutfit && selectedOutfit.id !== outfit.id,
          }"
        >
          <FlipCard
            :outfit="outfit"
            :revealed="selectedOutfit?.id === outfit.id"
            :clothes-map="session.clothesMap"
            :disabled="!!selectedOutfit"
            @select="handleSelect"
          />
        </div>
      </div>

      <!-- Continue after reveal -->
      <Transition name="hint-fade">
        <button
          v-if="selectedOutfit"
          @click="router.push('/reveal')"
          class="cta-btn px-10 py-4 rounded-3xl font-semibold"
          style="font-family:'Dancing Script',cursive; font-size:1.3rem;"
        >
          See Your Outfit →
        </button>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '../stores/session.js'
import FlipCard from '../components/FlipCard.vue'

const router = useRouter()
const session = useSessionStore()
const selectedOutfit = ref(null)
const visibleCards = computed(() => session.drawnOutfits)

onMounted(() => {
  if (!session.drawnOutfits.length) router.replace('/filter')
})

function handleSelect(outfit) {
  selectedOutfit.value = outfit
  session.revealOutfit(outfit)
}
</script>

<style scoped>
.cta-btn {
  background: var(--clr-gradient);
  color: white;
  border: none;
  box-shadow: 0 6px 20px color-mix(in srgb, var(--clr-primary-dark) 35%, transparent);
  transition: all 0.2s ease;
  animation: bounce-once 0.6s ease 0.3s both;
}
.cta-btn:hover { box-shadow: 0 8px 28px color-mix(in srgb, var(--clr-primary-dark) 45%, transparent); transform: translateY(-2px); }

@keyframes bounce-once {
  0%, 100% { transform: translateY(0); }
  40%       { transform: translateY(-8px); }
  60%       { transform: translateY(-4px); }
}

.hint-fade-enter-active, .hint-fade-leave-active { transition: opacity 0.4s ease; }
.hint-fade-enter-from, .hint-fade-leave-to       { opacity: 0; }
</style>
