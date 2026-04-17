<template>
  <div class="flex flex-col min-h-screen overflow-hidden">

    <!-- Header -->
    <header class="flex items-center gap-3 px-5 py-4 border-b flex-shrink-0" style="border-color:#f4aec8;">
      <button @click="handleBack" class="p-1 -ml-1 transition-colors" style="color:#e07098;">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
      </button>
      <div class="flex-1">
        <h2 style="font-family:'Dancing Script',cursive; font-size:1.4rem; color:#b84a74;">
          Filter Your Style
        </h2>
        <p class="text-xs" style="color:#a85070;">
          {{ session.mode === 'outfit' ? 'Full Outfits' : 'Mix & Match' }} mode
        </p>
      </div>
    </header>

    <!-- Progress dots -->
    <div v-if="!loading" class="flex justify-center gap-2 px-5 pt-5 flex-shrink-0">
      <div
        v-for="(attr, idx) in attributes"
        :key="attr.key"
        class="h-1.5 rounded-full transition-all duration-300"
        :style="{
          width: idx === currentStep ? '2rem' : (idx < currentStep ? '1.5rem' : '1rem'),
          background: idx < currentStep ? '#e07098' : (idx === currentStep ? '#b84a74' : '#f4aec8'),
        }"
      />
    </div>

    <!-- Step area -->
    <div class="flex-1 flex flex-col justify-center px-5 py-6 relative overflow-hidden">
      <div v-if="loading" class="flex justify-center">
        <div class="animate-spin w-8 h-8 border-2 border-t-transparent rounded-full" style="border-color:#e07098; border-top-color:transparent;" />
      </div>

      <!-- Done state -->
      <Transition name="slide" mode="out-in">
        <div v-if="!loading && isDone" key="done" class="flex flex-col items-center gap-6 text-center">
          <div class="text-6xl">🌸</div>
          <div>
            <p style="font-family:'Dancing Script',cursive; font-size:1.8rem; color:#b84a74;">
              Ready to draw!
            </p>
            <p class="text-sm mt-1" style="color:#a85070;">
              {{ matchCount }} outfit{{ matchCount !== 1 ? 's' : '' }} match your picks
            </p>
          </div>
          <div class="flex flex-wrap justify-center gap-2 max-w-xs">
            <span
              v-for="(val, key) in selectedSummary"
              :key="key"
              class="px-3 py-1.5 rounded-full text-sm"
              style="background:rgba(224,112,152,0.15); color:#b84a74; border:1.5px solid #f4aec8;"
            >
              <span style="color:#a85070; font-size:0.7rem; text-transform:uppercase;">{{ key }} · </span>{{ val }}
            </span>
          </div>
        </div>

        <!-- Current step -->
        <div v-else-if="!loading && currentAttr" :key="currentStep" class="flex flex-col gap-6">
          <div class="text-center space-y-1">
            <p class="text-xs uppercase tracking-widest" style="color:#e07098;">
              Step {{ currentStep + 1 }} of {{ attributes.length }}
            </p>
            <h3 style="font-family:'Dancing Script',cursive; font-size:2.2rem; color:#b84a74;">
              {{ currentAttr.label }}
            </h3>
            <p class="text-sm" style="color:#a85070;">
              {{ matchCount }} outfit{{ matchCount !== 1 ? 's' : '' }} remaining
            </p>
          </div>

          <div class="flex flex-wrap justify-center gap-3">
            <button
              v-for="(value, idx) in availableValues"
              :key="idx"
              @click="selectValue(value.raw)"
              class="option-chip"
            >
              {{ value.label }}
              <span style="color:#e07098; opacity:0.7; font-size:0.75rem; margin-left:2px;">({{ value.count }})</span>
            </button>
          </div>

          <button @click="skipStep" class="skip-btn">
            skip — any {{ currentAttr.label.toLowerCase() }}
          </button>
        </div>
      </Transition>
    </div>

    <!-- CTA -->
    <div class="px-5 py-5 border-t flex-shrink-0" style="border-color:#f4aec8;">
      <button
        @click="drawCards"
        :disabled="drawing || loading"
        class="cta-btn w-full py-4 rounded-3xl font-semibold text-lg flex items-center justify-center gap-2"
      >
        <span v-if="drawing" class="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
        <span style="font-family:'Dancing Script',cursive; font-size:1.3rem;">
          {{ drawing ? 'Drawing…' : '🃏 Draw Cards' }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore, drawOutfits } from '../stores/session.js'

const router = useRouter()
const session = useSessionStore()

const attributes = ref([])
const allOutfits = ref([])
const loading = ref(true)
const drawing = ref(false)
const currentStep = ref(0)

const filteredPool = computed(() => {
  const modePool = allOutfits.value.filter(o => o.mode === session.mode)
  const keys = Object.keys(session.selectedFilters)
  if (keys.length === 0) return modePool
  return modePool.filter(outfit =>
    keys.every(key => {
      const allowed = session.selectedFilters[key]
      const val = outfit.attributes?.[key]
      return allowed.some(a => String(a) === String(val))
    })
  )
})

const matchCount = computed(() => filteredPool.value.length)
const currentAttr = computed(() => attributes.value[currentStep.value] ?? null)
const isDone = computed(() => currentStep.value >= attributes.value.length)

const availableValues = computed(() => {
  if (!currentAttr.value) return []
  const attr = currentAttr.value
  const counts = {}
  for (const outfit of filteredPool.value) {
    const val = outfit.attributes?.[attr.key]
    if (val !== undefined && val !== null) {
      counts[String(val)] = (counts[String(val)] ?? 0) + 1
    }
  }
  return attr.values
    .map((raw, idx) => ({ raw, label: attr.labels?.[idx] ?? String(raw), count: counts[String(raw)] ?? 0 }))
    .filter(v => v.count > 0)
})

const selectedSummary = computed(() => {
  const result = {}
  for (const [key, vals] of Object.entries(session.selectedFilters)) {
    const attr = attributes.value.find(a => a.key === key)
    if (!attr) continue
    vals.forEach(v => {
      const idx = attr.values.findIndex(av => String(av) === String(v))
      result[attr.label] = attr.labels?.[idx] ?? String(v)
    })
  }
  return result
})

onMounted(async () => {
  if (!session.mode) { router.replace('/'); return }
  session.reset()
  const owner = encodeURIComponent(session.profile)
  try {
    const [attrRes, outfitsRes, clothesRes] = await Promise.all([
      fetch('/data/attributes.json'),
      fetch(`/api/outfits?owner=${owner}`),
      fetch(`/api/clothes?owner=${owner}`),
    ])
    if (!outfitsRes.ok) throw new Error(`outfits ${outfitsRes.status}`)
    if (!clothesRes.ok) throw new Error(`clothes ${clothesRes.status}`)
    const [attrData, outfitsData, clothesData] = await Promise.all([
      attrRes.json(), outfitsRes.json(), clothesRes.json(),
    ])
    attributes.value = attrData.attributes
    allOutfits.value = outfitsData
    session.setClothesMap(clothesData)
    loading.value = false
    skipEmptySteps()
  } catch (err) {
    console.error('FilterView: failed to load data', err)
    router.replace('/')
  }
})

function skipEmptySteps() {
  while (currentStep.value < attributes.value.length && availableValues.value.length <= 1) {
    currentStep.value++
  }
}
function selectValue(raw) {
  session.setFilter(currentAttr.value.key, raw)
  currentStep.value++
  skipEmptySteps()
}
function skipStep() {
  session.clearFilter(currentAttr.value?.key)
  currentStep.value++
  skipEmptySteps()
}
function handleBack() {
  if (currentStep.value > 0) {
    currentStep.value--
    const key = attributes.value[currentStep.value]?.key
    if (key) session.clearFilter(key)
  } else {
    router.push('/')
  }
}
async function drawCards() {
  drawing.value = true
  const drawn = drawOutfits(allOutfits.value, session.mode, session.selectedFilters)
  session.setDrawnOutfits(drawn)
  router.push('/draw')
}
</script>

<style scoped>
.option-chip {
  display: inline-flex;
  align-items: center;
  padding: 12px 22px;
  border-radius: 9999px;
  font-size: 1rem;
  font-family: 'Nunito', sans-serif;
  font-weight: 600;
  border: 2px solid #f4aec8;
  background: rgba(255,255,255,0.65);
  color: #b84a74;
  cursor: pointer;
  transition: all 0.15s ease;
  min-height: 52px;
  backdrop-filter: blur(4px);
}
.option-chip:hover {
  background: rgba(255,255,255,0.92);
  border-color: #e07098;
  transform: scale(1.05);
  box-shadow: 0 4px 16px rgba(224,112,152,0.25);
}
.option-chip:active { transform: scale(0.96); }

.skip-btn {
  font-family: 'Dancing Script', cursive;
  font-size: 1.05rem;
  color: #c47a9a;
  text-decoration: underline;
  text-underline-offset: 4px;
  text-align: center;
  width: 100%;
  padding: 8px;
  background: none;
  border: none;
  cursor: pointer;
  transition: color 0.15s;
}
.skip-btn:hover { color: #b84a74; }

.cta-btn {
  background: linear-gradient(135deg, #e07098, #c4587a);
  color: white;
  border: none;
  box-shadow: 0 6px 20px rgba(184,74,116,0.35);
  transition: all 0.15s ease;
}
.cta-btn:hover { box-shadow: 0 8px 28px rgba(184,74,116,0.45); transform: translateY(-1px); }
.cta-btn:active { transform: translateY(0); }
.cta-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

.slide-enter-active, .slide-leave-active { transition: all 0.3s ease; }
.slide-enter-from { opacity: 0; transform: translateX(40px); }
.slide-leave-to   { opacity: 0; transform: translateX(-40px); }
</style>
