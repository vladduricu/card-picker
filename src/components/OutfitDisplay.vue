<template>
  <!-- Full outfit mode: single large image -->
  <div v-if="outfit.mode === 'outfit'" class="flex justify-center">
    <img
      :src="outfit.image"
      :alt="outfit.label"
      class="rounded-2xl max-h-[60vh] w-auto object-contain shadow-2xl"
    />
  </div>

  <!-- Pieces mode: grid of garment images -->
  <div v-else class="grid grid-cols-3 gap-3 md:gap-5">
    <div
      v-for="(pieceId, idx) in outfit.pieces"
      :key="pieceId"
      class="piece-item flex flex-col items-center gap-2"
    >
      <div class="relative w-full aspect-[3/4] rounded-xl overflow-hidden bg-purple-900/40 shadow-lg">
        <img
          v-if="clothesMap[pieceId]"
          :src="clothesMap[pieceId].image"
          :alt="clothesMap[pieceId].label"
          class="w-full h-full object-cover"
        />
        <div v-else class="w-full h-full flex items-center justify-center text-purple-400 text-3xl">
          {{ typeEmoji(clothesMap[pieceId]?.type ?? guessPieceType(idx)) }}
        </div>
      </div>
      <span class="text-xs text-purple-300 text-center leading-snug">
        {{ clothesMap[pieceId]?.label ?? pieceId }}
      </span>
    </div>
  </div>
</template>

<script setup>
defineProps({
  outfit: { type: Object, required: true },
  clothesMap: { type: Object, default: () => ({}) },
})

function typeEmoji(type) {
  return { top: '👚', bottom: '👗', shoes: '👠', dress: '👘' }[type] ?? '✨'
}

function guessPieceType(idx) {
  return ['top', 'bottom', 'shoes'][idx] ?? 'top'
}
</script>
