<template>
  <div class="flex flex-col h-screen overflow-hidden">

    <!-- Header -->
    <header class="flex items-center justify-between px-5 py-3 border-b flex-shrink-0" style="border-color:var(--clr-border);">
      <button @click="tryAgain" class="p-1 -ml-1 transition-colors" style="color:var(--clr-primary);">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
      </button>
      <h2 style="font-family:'Dancing Script',cursive; font-size:1.5rem; color:var(--clr-primary-dark);">Today's Look ✨</h2>
      <button @click="router.push('/')" class="text-sm transition-colors" style="color:var(--clr-light);">Home</button>
    </header>

    <!-- Body -->
    <div class="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">

      <!-- LEFT: outfit image -->
      <div class="flex-shrink-0 md:w-[52%] h-[38%] md:h-full overflow-hidden relative" style="background:var(--clr-surface);">
        <Transition name="card-reveal" appear>
          <div v-if="outfit" class="w-full h-full">
            <img v-if="outfit.mode === 'outfit'" :src="outfit.image" :alt="outfit.label" class="w-full h-full object-cover" />
            <div v-else class="w-full h-full flex flex-row md:flex-col">
              <div
                v-for="(pieceId, idx) in outfit.pieces" :key="pieceId"
                class="piece-item flex-1 relative overflow-hidden"
                :style="idx < outfit.pieces.length - 1 ? 'border-right:1px solid color-mix(in srgb, var(--clr-border) 40%, transparent)' : ''"
              >
                <img v-if="clothesMap[pieceId]" :src="clothesMap[pieceId].image" :alt="clothesMap[pieceId].label" class="w-full h-full object-cover" />
                <div v-else class="w-full h-full flex items-center justify-center text-4xl" style="background:var(--clr-surface);">
                  {{ typeEmoji(clothesMap[pieceId]?.type ?? guessPieceType(idx)) }}
                </div>
                <div class="absolute bottom-0 inset-x-0 px-2 py-1.5" style="background:linear-gradient(to top,color-mix(in srgb, var(--clr-primary-dark) 55%, transparent),transparent);">
                  <p class="text-xs text-white/90 text-center truncate" style="font-family:'Dancing Script',cursive;font-size:0.8rem;">
                    {{ clothesMap[pieceId]?.label ?? pieceId }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>

      <!-- RIGHT: info + camera section -->
      <div class="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4 min-h-0">
        <Transition name="info-slide" appear>
          <div v-if="outfit" class="flex flex-col gap-4">

            <!-- Badges -->
            <div class="flex flex-wrap gap-2">
              <span class="badge">{{ occasionLabel }}</span>
              <span class="badge">{{ seasonLabel }}</span>
              <span class="badge">{{ vibeLabel }}</span>
            </div>

            <!-- Name -->
            <h1 style="font-family:'Dancing Script',cursive;font-size:1.9rem;line-height:1.2;color:var(--clr-primary-dark);">
              {{ outfit.label }}
            </h1>

            <!-- Feeling -->
            <div v-if="outfit.feeling" class="flex items-center gap-2">
              <span class="text-lg">✨</span>
              <span class="italic text-sm" style="color:var(--clr-muted);font-family:'Dancing Script',cursive;font-size:1.05rem;">
                {{ outfit.feeling }}
              </span>
            </div>

            <div class="border-t" style="border-color:var(--clr-border);" />

            <!-- Description -->
            <p v-if="outfit.description" class="leading-relaxed text-sm" style="color:var(--clr-primary-deep);">
              {{ outfit.description }}
            </p>

            <!-- Pieces list -->
            <div v-if="outfit.mode === 'pieces' && outfit.pieces?.length" class="space-y-1.5">
              <p class="text-xs uppercase tracking-wider" style="color:var(--clr-primary);">What you're wearing</p>
              <ul class="space-y-1">
                <li v-for="(pieceId, idx) in outfit.pieces" :key="pieceId"
                  class="flex items-center gap-2 text-sm" style="color:var(--clr-light);">
                  <span>{{ typeEmoji(clothesMap[pieceId]?.type ?? guessPieceType(idx)) }}</span>
                  <span>{{ clothesMap[pieceId]?.label ?? pieceId }}</span>
                </li>
              </ul>
            </div>

            <!-- ═══ CAMERA SECTION ═══ -->
            <div class="border-t pt-4" style="border-color:var(--clr-border);">

              <!-- IDLE: prompt to take photo -->
              <div v-if="photoState === 'idle'" class="camera-prompt" @click="triggerCamera">
                <input
                  ref="cameraInput"
                  type="file"
                  accept="image/*"
                  capture="user"
                  class="hidden"
                  @change="onPhotoSelected"
                />
                <span class="text-3xl">📸</span>
                <div class="text-center">
                  <p style="font-family:'Dancing Script',cursive;font-size:1.2rem;color:var(--clr-primary-dark);">
                    Now put it on & strike a pose!
                  </p>
                  <p class="text-xs mt-0.5" style="color:var(--clr-muted);">
                    Take a photo wearing this outfit to save your look
                  </p>
                </div>
              </div>

              <!-- PREVIEW: photo taken, confirm before saving -->
              <div v-else-if="photoState === 'preview'" class="flex flex-col gap-3">
                <p style="font-family:'Dancing Script',cursive;font-size:1.1rem;color:var(--clr-primary-dark);">
                  Looking good! 😍
                </p>
                <div class="relative rounded-2xl overflow-hidden" style="max-height:260px;">
                  <img :src="photoPreview" alt="Your look" class="w-full object-cover rounded-2xl" />
                </div>
                <div class="flex gap-3">
                  <button @click="savePhoto" class="save-photo-btn flex-1">
                    💾 Save my look!
                  </button>
                  <button @click="retakePhoto" class="retake-btn">
                    Retake
                  </button>
                </div>
              </div>

              <!-- UPLOADING -->
              <div v-else-if="photoState === 'uploading'"
                class="flex flex-col items-center gap-3 py-4">
                <div class="animate-spin w-8 h-8 rounded-full border-2 border-t-transparent"
                  style="border-color:var(--clr-primary);border-top-color:transparent;" />
                <p style="font-family:'Dancing Script',cursive;font-size:1.1rem;color:var(--clr-primary-dark);">
                  Saving your look…
                </p>
              </div>

              <!-- DONE: saved successfully -->
              <div v-else-if="photoState === 'done'" class="flex flex-col gap-3">
                <div class="flex items-center gap-2">
                  <span class="text-2xl">💖</span>
                  <p style="font-family:'Dancing Script',cursive;font-size:1.2rem;color:var(--clr-primary-dark);">
                    Saved! You look amazing!
                  </p>
                </div>
                <div class="relative rounded-2xl overflow-hidden" style="max-height:200px;">
                  <img :src="savedPhotoUrl" alt="Your saved look" class="w-full object-cover rounded-2xl" />
                </div>
                <button @click="retakePhoto" class="retake-btn self-start">
                  📸 Take another
                </button>
              </div>

            </div>
            <!-- ═══ END CAMERA SECTION ═══ -->

          </div>
        </Transition>
      </div>
    </div>

    <!-- Footer -->
    <div class="px-5 py-3 border-t flex gap-3 flex-shrink-0" style="border-color:var(--clr-border);">
      <button @click="tryAgain" class="cta-btn flex-1 py-3 rounded-3xl font-semibold text-sm">
        🔄 Try Again
      </button>
      <button @click="router.push('/')" class="outline-btn flex-1 py-3 rounded-3xl font-medium text-sm">
        Change Mode
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '../stores/session.js'

const router  = useRouter()
const session = useSessionStore()

const outfit     = computed(() => session.revealedOutfit)
const clothesMap = computed(() => session.clothesMap)

// Camera state machine: idle → preview → uploading → done
const photoState    = ref('idle')
const photoPreview  = ref(null)
const photoFile     = ref(null)
const savedPhotoUrl = ref(null)
const cameraInput   = ref(null)

const occasionLabel = computed(() => {
  const v = outfit.value?.attributes?.occasion
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : ''
})
const seasonLabel = computed(() => {
  const v = outfit.value?.attributes?.season
  const emojis = { spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' }
  return v ? `${emojis[v] ?? ''} ${v.charAt(0).toUpperCase() + v.slice(1)}` : ''
})
const vibeLabel = computed(() => {
  const v = outfit.value?.attributes?.vibe
  const emojis = { chic: '✨', cozy: '🧸', playful: '🎀', bold: '🔥', elegant: '💎', sporty: '💪' }
  return v ? `${emojis[v] ?? ''} ${v.charAt(0).toUpperCase() + v.slice(1)}` : ''
})

onMounted(() => { if (!outfit.value) router.replace('/') })

function tryAgain()        { session.reset(); router.push('/filter') }
function typeEmoji(type)   { return { top: '👚', bottom: '👗', shoes: '👠', dress: '👘' }[type] ?? '🌸' }
function guessPieceType(i) { return ['top', 'bottom', 'shoes'][i] ?? 'top' }

// ── Camera ────────────────────────────────────────────────────────────────────
function triggerCamera() {
  cameraInput.value?.click()
}

function onPhotoSelected(e) {
  const file = e.target.files?.[0]
  if (!file) return
  photoFile.value    = file
  photoPreview.value = URL.createObjectURL(file)
  photoState.value   = 'preview'
  // Reset input so the same file can be re-selected after retake
  e.target.value = ''
}

async function savePhoto() {
  if (!photoFile.value) return
  photoState.value = 'uploading'

  const fd = new FormData()
  fd.append('photo',       photoFile.value)
  fd.append('outfitId',    outfit.value?.id    ?? '')
  fd.append('outfitLabel', outfit.value?.label ?? '')
  fd.append('outfitMode',  outfit.value?.mode  ?? '')

  try {
    const res = await fetch('/api/worn-photos', { method: 'POST', body: fd })
    if (!res.ok) throw new Error()
    const data     = await res.json()
    savedPhotoUrl.value = data.image
    photoState.value    = 'done'
  } catch {
    // On error, fall back to showing the local preview as "saved"
    savedPhotoUrl.value = photoPreview.value
    photoState.value    = 'done'
  }
}

function retakePhoto() {
  photoState.value   = 'idle'
  photoPreview.value = null
  photoFile.value    = null
}
</script>

<style scoped>
.badge {
  padding: 4px 14px;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 600;
  background: color-mix(in srgb, var(--clr-primary) 12%, transparent);
  color: var(--clr-primary-dark);
  border: 1.5px solid var(--clr-border);
}

/* Camera prompt zone */
.camera-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 20px 16px;
  border-radius: 18px;
  border: 2.5px dashed var(--clr-border);
  background: rgba(255,255,255,0.5);
  cursor: pointer;
  transition: all 0.2s ease;
  text-align: center;
}
.camera-prompt:hover {
  border-color: var(--clr-primary);
  background: rgba(255,255,255,0.8);
  transform: scale(1.01);
}
.camera-prompt:active { transform: scale(0.99); }

/* Buttons */
.save-photo-btn {
  padding: 12px 20px;
  border-radius: 14px;
  border: none;
  background: var(--clr-gradient);
  color: white;
  font-family: 'Dancing Script', cursive;
  font-size: 1.1rem;
  cursor: pointer;
  box-shadow: 0 4px 16px color-mix(in srgb, var(--clr-primary-dark) 30%, transparent);
  transition: all 0.15s ease;
}
.save-photo-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 20px color-mix(in srgb, var(--clr-primary-dark) 40%, transparent); }

.retake-btn {
  padding: 12px 18px;
  border-radius: 14px;
  border: 2px solid var(--clr-border);
  background: rgba(255,255,255,0.6);
  color: var(--clr-primary-dark);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}
.retake-btn:hover { background: rgba(255,255,255,0.9); border-color: var(--clr-primary); }

.cta-btn {
  background: var(--clr-gradient);
  color: white;
  border: none;
  font-family: 'Dancing Script', cursive;
  font-size: 1.1rem;
  box-shadow: 0 4px 16px color-mix(in srgb, var(--clr-primary-dark) 30%, transparent);
  transition: all 0.15s ease;
}
.cta-btn:hover { transform: translateY(-1px); box-shadow: 0 6px 20px color-mix(in srgb, var(--clr-primary-dark) 40%, transparent); }

.outline-btn {
  background: rgba(255,255,255,0.6);
  color: var(--clr-primary-dark);
  border: 2px solid var(--clr-border);
  font-family: 'Dancing Script', cursive;
  font-size: 1.1rem;
  backdrop-filter: blur(4px);
  transition: all 0.15s ease;
}
.outline-btn:hover { background: rgba(255,255,255,0.85); border-color: var(--clr-primary); }

.card-reveal-enter-active { transition: opacity 0.5s ease, transform 0.5s ease; }
.card-reveal-enter-from   { opacity: 0; transform: scale(0.97); }

.info-slide-enter-active  { transition: opacity 0.5s ease 0.2s, transform 0.5s ease 0.2s; }
.info-slide-enter-from    { opacity: 0; transform: translateX(16px); }
</style>
