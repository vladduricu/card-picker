<template>
  <div class="space-y-2">
    <h3 class="text-sm font-semibold uppercase tracking-wider" style="color:#a85070; font-family:'Nunito',sans-serif;">
      {{ attribute.label }}
    </h3>
    <div class="flex flex-wrap gap-2">
      <button
        v-for="(value, idx) in attribute.values"
        :key="idx"
        @click="$emit('toggle', attribute.key, value)"
        class="chip"
        :class="{ 'chip-active': isSelected(value) }"
      >
        {{ attribute.labels?.[idx] ?? value }}
      </button>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  attribute: { type: Object, required: true },
  selectedValues: { type: Array, default: () => [] },
})
defineEmits(['toggle'])

function isSelected(value) {
  return props.selectedValues.some(v => String(v) === String(value))
}
</script>

<style scoped>
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: 9999px;
  font-size: 0.875rem;
  font-family: 'Nunito', sans-serif;
  font-weight: 500;
  border: 2px solid #f4aec8;
  background: rgba(255,255,255,0.6);
  color: #b84a74;
  cursor: pointer;
  transition: all 0.15s ease;
  min-height: 44px;
}
.chip:hover {
  background: rgba(255,255,255,0.9);
  border-color: #e07098;
}
.chip:active {
  transform: scale(0.95);
}
.chip-active {
  background: #e07098;
  border-color: #e07098;
  color: white;
  box-shadow: 0 3px 12px rgba(224,112,152,0.35);
}
</style>
