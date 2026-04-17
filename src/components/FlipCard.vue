<template>
  <div
    class="card-scene w-full"
    :style="{ height: cardHeight }"
    @click="handleClick"
  >
    <div class="card-inner" :class="{ flipped: revealed }">

      <!-- Front: decorative card back -->
      <div class="card-face card-front-face" style="cursor:pointer;">
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-3"
          style="background: linear-gradient(145deg, var(--clr-bg-deep), var(--clr-border), var(--clr-primary));">
          <!-- Subtle diagonal pattern -->
          <div class="absolute inset-0 opacity-15"
            style="background-image: repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 0, transparent 50%); background-size: 14px 14px;" />
          <!-- Decorative corner flourishes -->
          <span class="absolute top-3 left-3 text-white/40 text-lg select-none">✿</span>
          <span class="absolute top-3 right-3 text-white/40 text-lg select-none">✿</span>
          <span class="absolute bottom-3 left-3 text-white/40 text-lg select-none">✿</span>
          <span class="absolute bottom-3 right-3 text-white/40 text-lg select-none">✿</span>
          <!-- Center -->
          <div class="text-5xl select-none z-10 drop-shadow">🌸</div>
          <div class="z-10 text-xs font-semibold tracking-widest uppercase text-white/80"
            style="font-family:'Dancing Script',cursive; font-size:0.95rem; letter-spacing:0.12em;">
            tap to reveal
          </div>
        </div>
      </div>

      <!-- Back: outfit preview -->
      <div class="card-face card-back-face">
        <div class="absolute inset-0 flex items-center justify-center"
          style="background: linear-gradient(145deg, var(--clr-surface), var(--clr-bg-deep));">
          <img
            v-if="previewImage"
            :src="previewImage"
            :alt="outfit?.label ?? 'Outfit'"
            class="w-full h-full object-cover"
          />
          <div v-else class="text-center p-4" style="color:var(--clr-primary-dark);">
            <div class="text-4xl mb-2">🌸</div>
            <div class="text-sm" style="font-family:'Dancing Script',cursive;">{{ outfit?.label }}</div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  outfit: { type: Object, required: true },
  revealed: { type: Boolean, default: false },
  clothesMap: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
})
const emit = defineEmits(['select'])
const cardHeight = '260px'

const previewImage = computed(() => {
  if (!props.outfit) return null
  if (props.outfit.mode === 'outfit') return props.outfit.image
  const firstPieceId = props.outfit.pieces?.[0]
  return props.clothesMap[firstPieceId]?.image ?? null
})

function handleClick() {
  if (!props.disabled && !props.revealed) emit('select', props.outfit)
}
</script>
