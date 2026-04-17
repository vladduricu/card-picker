<template>
  <div class="flex flex-col min-h-screen">

    <!-- Header -->
    <header class="flex items-center gap-3 px-5 py-4 border-b flex-shrink-0" style="border-color:var(--clr-border);">
      <button @click="router.push('/')" class="p-1 -ml-1" style="color:var(--clr-primary);">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
        </svg>
      </button>
      <h1 style="font-family:'Dancing Script',cursive; font-size:1.6rem; color:var(--clr-primary-dark); flex:1;">
        Manage Wardrobe ✨
      </h1>
    </header>

    <!-- Toast -->
    <Transition name="toast">
      <div v-if="toast.show" class="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl text-sm font-semibold shadow-lg"
        :style="toast.error ? 'background:var(--clr-surface);color:var(--clr-primary-dark);border:2px solid var(--clr-border)' : 'background:var(--clr-primary);color:white'">
        {{ toast.message }}
      </div>
    </Transition>

    <!-- Profile tabs -->
    <div class="flex border-b flex-shrink-0" style="border-color:var(--clr-border); background:var(--clr-surface);">
      <button
        v-for="prof in [{ id:'her', label:'💗 Her' }, { id:'him', label:'💙 Him' }]"
        :key="prof.id"
        @click="switchAdminProfile(prof.id)"
        class="flex-1 py-2 text-sm font-semibold transition-all"
        :style="adminProfile === prof.id
          ? 'color:var(--clr-primary-dark); border-bottom:3px solid var(--clr-primary); background:rgba(255,255,255,0.5);'
          : 'color:var(--clr-muted); border-bottom:3px solid transparent;'"
        style="font-family:'Nunito',sans-serif; font-size:0.95rem;"
      >
        {{ prof.label }}
      </button>
    </div>

    <!-- Tabs -->
    <div class="flex border-b flex-shrink-0" style="border-color:var(--clr-border);">
      <button
        v-for="tab in tabs" :key="tab.id"
        @click="activeTab = tab.id"
        class="flex-1 py-3 text-sm font-semibold transition-all"
        :style="activeTab === tab.id
          ? 'color:var(--clr-primary-dark); border-bottom:3px solid var(--clr-primary); background:color-mix(in srgb, var(--clr-border) 10%, transparent);'
          : 'color:var(--clr-muted); border-bottom:3px solid transparent;'"
        style="font-family:'Dancing Script',cursive; font-size:1.1rem;"
      >
        {{ tab.label }}
      </button>
    </div>

    <!-- Content -->
    <div class="flex-1 overflow-y-auto pb-10">

      <!-- ═══════════════ CLOTHES TAB ═══════════════ -->
      <div v-if="activeTab === 'clothes'" class="max-w-2xl mx-auto px-4 py-6 space-y-6">

        <!-- Add form toggle -->
        <button @click="showClothesForm = !showClothesForm" class="add-toggle-btn w-full">
          {{ showClothesForm ? '✕ Cancel' : '+ Add New Piece' }}
        </button>

        <!-- Add / Edit Piece form -->
        <Transition name="form-slide">
          <div v-if="showClothesForm" class="glass-card p-5 space-y-4">
            <h3 class="section-title">{{ editingClothes ? 'Edit Piece' : 'New Clothing Piece' }}</h3>

            <!-- Image upload -->
            <ImageDropzone
              :preview="clothesForm.imagePreview"
              @file-selected="f => handleClothesImage(f)"
            />

            <div class="grid grid-cols-2 gap-3">
              <div class="col-span-2">
                <label class="field-label">Label</label>
                <input v-model="clothesForm.label" placeholder="e.g. Silk Button Blouse" class="field-input" />
              </div>
              <div>
                <label class="field-label">Type</label>
                <select v-model="clothesForm.type" class="field-input">
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                  <option value="shoes">Shoes</option>
                </select>
              </div>
              <div>
                <label class="field-label">Occasion</label>
                <select v-model="clothesForm.occasion" class="field-input">
                  <option v-for="v in attrValues('occasion')" :key="v.value" :value="v.value">{{ v.label }}</option>
                </select>
              </div>
              <div>
                <label class="field-label">Season</label>
                <select v-model="clothesForm.season" class="field-input">
                  <option v-for="v in attrValues('season')" :key="v.value" :value="v.value">{{ v.label }}</option>
                </select>
              </div>
              <div>
                <label class="field-label">Vibe</label>
                <select v-model="clothesForm.vibe" class="field-input">
                  <option v-for="v in attrValues('vibe')" :key="v.value" :value="v.value">{{ v.label }}</option>
                </select>
              </div>
              <!-- Style — only for Him single-owner items -->
              <div v-if="adminProfile === 'him' && clothesForm.owner !== 'both'" class="col-span-2">
                <label class="field-label">Style</label>
                <select v-model="clothesForm.style" class="field-input">
                  <option value="">— not set —</option>
                  <option value="feminine">Feminine ✨</option>
                  <option value="masculine">Masculine 💫</option>
                </select>
              </div>
            </div>

            <div class="flex gap-3 pt-1">
              <button @click="saveClothes" :disabled="saving" class="save-btn flex-1">
                {{ saving ? 'Saving…' : (editingClothes ? 'Save Changes' : 'Add Piece') }}
              </button>
              <button @click="cancelClothesEdit" class="cancel-btn">Cancel</button>
            </div>
          </div>
        </Transition>

        <!-- Existing pieces -->
        <div class="space-y-3">
          <p class="section-title">Existing Pieces ({{ clothes.length }})</p>
          <div v-if="loadingData" class="text-center py-8" style="color:var(--clr-muted);">Loading…</div>
          <div v-else-if="!clothes.length" class="text-center py-8 text-sm" style="color:var(--clr-muted);">No pieces yet — add your first one above!</div>
          <div v-else class="grid grid-cols-2 gap-3">
            <div
              v-for="item in clothes" :key="item.id"
              class="glass-card overflow-hidden"
            >
              <!-- Thumbnail -->
              <div class="relative h-36 w-full overflow-hidden" style="background:var(--clr-surface);">
                <img :src="item.image" :alt="item.label" class="w-full h-full object-cover" />
                <span class="absolute top-2 left-2 type-badge">{{ item.type }}</span>
              </div>
              <!-- Info -->
              <div class="p-3 space-y-1">
                <p class="text-sm font-semibold truncate" style="color:var(--clr-primary-deep);">{{ item.label }}</p>
                <p class="text-xs" style="color:var(--clr-muted);">
                  {{ item.attributes.occasion }} · {{ item.attributes.season }} · {{ item.attributes.vibe }}
                </p>
                <div class="flex gap-2 pt-1">
                  <button @click="startEditClothes(item)" class="action-btn flex-1">Edit</button>
                  <button
                    v-if="item.owner !== 'both'"
                    @click="shareClothes(item.id)"
                    class="action-btn flex-1"
                    style="border-color:var(--clr-border); color:var(--clr-muted);"
                  >
                    Share 💗💙
                  </button>
                  <span v-else class="text-xs text-center flex-1 self-center" style="color:var(--clr-muted);">Shared 💗💙</span>
                  <button @click="deleteClothes(item.id)" class="delete-btn flex-1">Delete</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ═══════════════ OUTFITS TAB ═══════════════ -->
      <div v-if="activeTab === 'outfits'" class="max-w-2xl mx-auto px-4 py-6 space-y-6">

        <!-- Mode toggle for add -->
        <div class="flex gap-3">
          <button @click="openOutfitForm('outfit')" class="add-toggle-btn flex-1"
            :style="showOutfitForm && outfitFormMode === 'outfit' ? 'border-color:var(--clr-primary);background:color-mix(in srgb, var(--clr-primary) 12%, transparent)' : ''">
            {{ showOutfitForm && outfitFormMode === 'outfit' ? '✕ Cancel' : '+ Full Outfit' }}
          </button>
          <button @click="openOutfitForm('pieces')" class="add-toggle-btn flex-1"
            :style="showOutfitForm && outfitFormMode === 'pieces' ? 'border-color:var(--clr-primary);background:color-mix(in srgb, var(--clr-primary) 12%, transparent)' : ''">
            {{ showOutfitForm && outfitFormMode === 'pieces' ? '✕ Cancel' : '+ Mix & Match' }}
          </button>
        </div>

        <!-- Outfit form -->
        <Transition name="form-slide">
          <div v-if="showOutfitForm" class="glass-card p-5 space-y-4">
            <h3 class="section-title">
              {{ editingOutfit ? 'Edit Outfit' : (outfitFormMode === 'outfit' ? 'New Full Outfit' : 'New Mix & Match') }}
            </h3>

            <!-- Full outfit: image upload -->
            <ImageDropzone
              v-if="outfitFormMode === 'outfit'"
              :preview="outfitForm.imagePreview"
              @file-selected="f => handleOutfitImage(f)"
            />

            <!-- Pieces outfit: visual image pickers -->
            <div v-else class="space-y-5">
              <div v-for="type in ['top','bottom','shoes']" :key="type">
                <label class="field-label capitalize mb-2 block">
                  {{ { top: '👚 Top', bottom: '👗 Bottom', shoes: '👠 Shoes' }[type] }}
                  <span v-if="outfitForm.pieces[type]" style="color:var(--clr-primary); text-transform:none; font-size:0.7rem; margin-left:4px;">
                    ✓ selected
                  </span>
                </label>

                <!-- No pieces of this type yet -->
                <div v-if="!clothesByType(type).length"
                  class="text-xs italic py-3 text-center rounded-xl"
                  style="color:var(--clr-muted); border:2px dashed var(--clr-border); background:rgba(255,255,255,0.4);">
                  No {{ type }}s added yet — go to the Pieces tab first
                </div>

                <!-- Horizontal scroll of image cards -->
                <div v-else class="flex gap-3 overflow-x-auto pb-2 piece-scroll">
                  <button
                    v-for="item in clothesByType(type)"
                    :key="item.id"
                    type="button"
                    @click="outfitForm.pieces[type] = outfitForm.pieces[type] === item.id ? '' : item.id"
                    class="piece-pick-card flex-shrink-0"
                    :class="{ 'piece-pick-selected': outfitForm.pieces[type] === item.id }"
                  >
                    <div class="piece-pick-img">
                      <img :src="item.image" :alt="item.label" />
                      <div v-if="outfitForm.pieces[type] === item.id" class="piece-pick-check">✓</div>
                    </div>
                    <p class="piece-pick-label">{{ item.label }}</p>
                  </button>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div class="col-span-2">
                <label class="field-label">Label</label>
                <input v-model="outfitForm.label" placeholder="e.g. Summer Night Siren" class="field-input" />
              </div>
              <div>
                <label class="field-label">Occasion</label>
                <select v-model="outfitForm.occasion" class="field-input">
                  <option v-for="v in attrValues('occasion')" :key="v.value" :value="v.value">{{ v.label }}</option>
                </select>
              </div>
              <div>
                <label class="field-label">Season</label>
                <select v-model="outfitForm.season" class="field-input">
                  <option v-for="v in attrValues('season')" :key="v.value" :value="v.value">{{ v.label }}</option>
                </select>
              </div>
              <div class="col-span-2">
                <label class="field-label">Vibe</label>
                <select v-model="outfitForm.vibe" class="field-input">
                  <option v-for="v in attrValues('vibe')" :key="v.value" :value="v.value">{{ v.label }}</option>
                </select>
              </div>
              <div class="col-span-2">
                <label class="field-label">Feeling <span style="color:var(--clr-muted); font-size:0.7rem;">(short tag line)</span></label>
                <input v-model="outfitForm.feeling" placeholder="e.g. Fierce & Magnetic" class="field-input" />
              </div>
              <div class="col-span-2">
                <label class="field-label">Description</label>
                <textarea
                  v-model="outfitForm.description"
                  placeholder="An evocative description of the outfit and the feeling it gives…"
                  rows="3"
                  class="field-input resize-none"
                />
              </div>
              <!-- Style — only for Him single-owner outfits -->
              <div v-if="adminProfile === 'him' && outfitForm.owner !== 'both'" class="col-span-2">
                <label class="field-label">Style</label>
                <select v-model="outfitForm.style" class="field-input">
                  <option value="">— not set —</option>
                  <option value="feminine">Feminine ✨</option>
                  <option value="masculine">Masculine 💫</option>
                </select>
              </div>
            </div>

            <div class="flex gap-3 pt-1">
              <button @click="saveOutfit" :disabled="saving" class="save-btn flex-1">
                {{ saving ? 'Saving…' : (editingOutfit ? 'Save Changes' : 'Add Outfit') }}
              </button>
              <button @click="cancelOutfitEdit" class="cancel-btn">Cancel</button>
            </div>
          </div>
        </Transition>

        <!-- Existing outfits -->
        <div class="space-y-3">
          <p class="section-title">Existing Outfits ({{ outfits.length }})</p>
          <div v-if="loadingData" class="text-center py-8" style="color:var(--clr-muted);">Loading…</div>
          <div v-else-if="!outfits.length" class="text-center py-8 text-sm" style="color:var(--clr-muted);">No outfits yet — add your first one above!</div>
          <div v-else class="space-y-3">
            <div
              v-for="outfit in outfits" :key="outfit.id"
              class="glass-card overflow-hidden flex"
            >
              <!-- Thumbnail -->
              <div class="w-24 flex-shrink-0 relative overflow-hidden" style="background:var(--clr-surface); min-height:96px;">
                <img
                  v-if="outfit.mode === 'outfit' && outfit.image"
                  :src="outfit.image" :alt="outfit.label"
                  class="w-full h-full object-cover"
                />
                <div v-else class="w-full h-full flex flex-col items-center justify-center gap-1 py-2">
                  <span v-for="(pid, i) in (outfit.pieces || []).slice(0,3)" :key="i" class="text-lg">
                    {{ typeEmoji(clothes.find(c => c.id === pid)?.type) }}
                  </span>
                </div>
                <span class="absolute bottom-1 left-1 type-badge" style="font-size:0.6rem; padding:1px 6px;">
                  {{ outfit.mode === 'outfit' ? 'full' : 'mix' }}
                </span>
              </div>
              <!-- Info -->
              <div class="flex-1 p-3 space-y-1 min-w-0">
                <p class="text-sm font-semibold truncate" style="color:var(--clr-primary-deep);">{{ outfit.label }}</p>
                <p class="text-xs truncate" style="color:var(--clr-muted);">
                  {{ outfit.attributes?.occasion }} · {{ outfit.attributes?.season }} · {{ outfit.attributes?.vibe }}
                </p>
                <p v-if="outfit.feeling" class="text-xs italic truncate" style="color:var(--clr-primary);">✨ {{ outfit.feeling }}</p>
                <div class="flex gap-2 pt-1">
                  <button @click="startEditOutfit(outfit)" class="action-btn flex-1">Edit</button>
                  <button
                    v-if="outfit.owner !== 'both'"
                    @click="shareOutfit(outfit.id)"
                    class="action-btn flex-1"
                    style="border-color:var(--clr-border); color:var(--clr-muted);"
                  >
                    Share 💗💙
                  </button>
                  <span v-else class="text-xs text-center flex-1 self-center" style="color:var(--clr-muted);">Shared 💗💙</span>
                  <button @click="deleteOutfit(outfit.id)" class="delete-btn flex-1">Delete</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>

  <!-- Image Dropzone is defined as a local component below -->
</template>

<!-- ─────────────────────────────────────────── ImageDropzone sub-component ── -->
<script>
// Declared separately so it can be used in the template
import { defineComponent, ref } from 'vue'

export const ImageDropzone = defineComponent({
  name: 'ImageDropzone',
  props: { preview: String },
  emits: ['file-selected'],
  setup(_, { emit }) {
    const dragging = ref(false)
    const inputRef = ref(null)
    function onDrop(e) {
      dragging.value = false
      const file = e.dataTransfer?.files?.[0]
      if (file && file.type.startsWith('image/')) emit('file-selected', file)
    }
    function onPick(e) {
      const file = e.target.files?.[0]
      if (file) emit('file-selected', file)
    }
    return { dragging, inputRef, onDrop, onPick }
  },
  template: `
    <div
      class="dropzone"
      :class="{ 'dropzone-active': dragging }"
      @dragover.prevent="dragging = true"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
      @click="inputRef.click()"
    >
      <img v-if="preview" :src="preview" class="dropzone-img" />
      <div v-else class="dropzone-placeholder">
        <span style="font-size:2rem;">🖼️</span>
        <span style="font-family:'Dancing Script',cursive; color:var(--clr-primary-dark); font-size:1rem;">
          tap or drag an image here
        </span>
        <span style="font-size:0.75rem; color:var(--clr-muted);">JPG, PNG, WEBP — max 15 MB</span>
      </div>
      <input ref="inputRef" type="file" accept="image/*" class="hidden" @change="onPick" />
    </div>
  `,
})
</script>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// ── State ────────────────────────────────────────────────────────────────────
const adminProfile  = ref('her')  // admin tab is independent of session.profile
const activeTab     = ref('clothes')
const tabs          = [{ id: 'clothes', label: '👚 Pieces' }, { id: 'outfits', label: '👗 Outfits' }]
const loadingData   = ref(true)
const saving        = ref(false)
const attributes    = ref([])
const clothes       = ref([])
const outfits       = ref([])

// Clothes form
const showClothesForm = ref(false)
const editingClothes  = ref(null)
const clothesForm     = ref(blankClothesForm())
const clothesFile     = ref(null)

// Outfit form
const showOutfitForm  = ref(false)
const outfitFormMode  = ref('outfit')
const editingOutfit   = ref(null)
const outfitForm      = ref(blankOutfitForm())
const outfitFile      = ref(null)

// Toast
const toast = ref({ show: false, message: '', error: false })

// ── Helpers ──────────────────────────────────────────────────────────────────
function blankClothesForm() {
  return { label: '', type: 'top', occasion: '', season: '', vibe: '', style: '', owner: '', imagePreview: null }
}
function blankOutfitForm() {
  return {
    label: '', occasion: '', season: '', vibe: '',
    description: '', feeling: '',
    style: '', owner: '',
    imagePreview: null,
    pieces: { top: '', bottom: '', shoes: '' },
  }
}
function attrValues(key) {
  const attr = attributes.value.find(a => a.key === key)
  if (!attr) return []
  return attr.values.map((v, i) => ({ value: String(v), label: attr.labels?.[i] ?? String(v) }))
}
function clothesByType(type) { return clothes.value.filter(c => c.type === type) }
function typeEmoji(type)     { return { top: '👚', bottom: '👗', shoes: '👠' }[type] ?? '✨' }

function showToast(message, error = false) {
  toast.value = { show: true, message, error }
  setTimeout(() => { toast.value.show = false }, 2800)
}

// ── Load data ─────────────────────────────────────────────────────────────────
async function loadAll(profile = adminProfile.value) {
  loadingData.value = true
  const [attrRes, clothesRes, outfitsRes] = await Promise.all([
    fetch('/data/attributes.json'),
    fetch(`/api/clothes?owner=${encodeURIComponent(profile)}`),
    fetch(`/api/outfits?owner=${encodeURIComponent(profile)}`),
  ])
  attributes.value = (await attrRes.json()).attributes
  clothes.value    = await clothesRes.json()
  outfits.value    = await outfitsRes.json()
  loadingData.value = false
}
onMounted(() => loadAll('her'))

function switchAdminProfile(profile) {
  adminProfile.value = profile
  cancelClothesEdit()
  cancelOutfitEdit()
  loadAll(profile)
}

// ── Clothes CRUD ──────────────────────────────────────────────────────────────
function handleClothesImage(file) {
  clothesFile.value = file
  clothesForm.value.imagePreview = URL.createObjectURL(file)
}

function startEditClothes(item) {
  editingClothes.value = item
  clothesForm.value = {
    label: item.label, type: item.type,
    occasion: item.attributes.occasion,
    season:   item.attributes.season,
    vibe:     item.attributes.vibe,
    style:    item.style ?? '',
    owner:    item.owner ?? '',
    imagePreview: item.image,
  }
  clothesFile.value = null
  showClothesForm.value = true
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function cancelClothesEdit() {
  showClothesForm.value = false
  editingClothes.value  = null
  clothesForm.value = blankClothesForm()
  clothesFile.value = null
}

async function saveClothes() {
  const { label, type, occasion, season, vibe } = clothesForm.value
  if (!label || !occasion || !season || !vibe) { showToast('Please fill in all fields 🌸', true); return }

  saving.value = true
  const fd = new FormData()
  fd.append('label', label); fd.append('type', type)
  fd.append('occasion', occasion); fd.append('season', season); fd.append('vibe', vibe)
  if (clothesFile.value) fd.append('image', clothesFile.value)
  fd.append('owner', adminProfile.value)
  if (adminProfile.value === 'him') {
    fd.append('style', clothesForm.value.style ?? '')
  }

  try {
    const url    = editingClothes.value ? `/api/clothes/${editingClothes.value.id}` : '/api/clothes'
    const method = editingClothes.value ? 'PUT' : 'POST'
    const res    = await fetch(url, { method, body: fd })
    if (!res.ok) throw new Error()
    await loadAll()
    cancelClothesEdit()
    showToast(editingClothes.value ? 'Piece updated! 💖' : 'Piece added! 💖')
  } catch {
    showToast('Something went wrong 😢', true)
  } finally {
    saving.value = false
  }
}

async function deleteClothes(id) {
  const item = clothes.value.find(c => c.id === id)
  if (!item) return
  try {
    if (item.owner === 'both') {
      const profileLabel = adminProfile.value === 'her' ? 'Her' : 'Him'
      if (!confirm(`"${item.label}" is shared with both profiles.\nRemove from ${profileLabel}'s wardrobe only? (It stays in the other profile.)`)) return
      const res = await fetch(`/api/clothes/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callerProfile: adminProfile.value }),
      })
      if (!res.ok) throw new Error()
      await loadAll()
      showToast(`Removed from ${profileLabel}'s wardrobe.`)
    } else {
      if (!confirm('Delete this piece? This cannot be undone.')) return
      const res = await fetch(`/api/clothes/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      await loadAll()
      showToast('Piece deleted.')
    }
  } catch {
    showToast('Could not delete piece 😢', true)
  }
}

async function shareClothes(id) {
  try {
    const res = await fetch(`/api/clothes/${id}/share`, { method: 'PUT' })
    if (!res.ok) throw new Error()
    await loadAll()
    showToast('Shared with both profiles! 💗💙')
  } catch {
    showToast('Could not share piece 😢', true)
  }
}

// ── Outfits CRUD ─────────────────────────────────────────────────────────────
function openOutfitForm(mode) {
  if (showOutfitForm.value && outfitFormMode.value === mode && !editingOutfit.value) {
    showOutfitForm.value = false; return
  }
  outfitFormMode.value  = mode
  showOutfitForm.value  = true
  editingOutfit.value   = null
  outfitForm.value      = blankOutfitForm()
  outfitFile.value      = null
}

function handleOutfitImage(file) {
  outfitFile.value = file
  outfitForm.value.imagePreview = URL.createObjectURL(file)
}

function startEditOutfit(outfit) {
  editingOutfit.value   = outfit
  outfitFormMode.value  = outfit.mode
  showOutfitForm.value  = true
  const pieces = outfit.mode === 'pieces'
    ? { top: outfit.pieces?.[0] ?? '', bottom: outfit.pieces?.[1] ?? '', shoes: outfit.pieces?.[2] ?? '' }
    : { top: '', bottom: '', shoes: '' }
  outfitForm.value = {
    label:       outfit.label,
    occasion:    outfit.attributes?.occasion ?? '',
    season:      outfit.attributes?.season   ?? '',
    vibe:        outfit.attributes?.vibe     ?? '',
    description: outfit.description ?? '',
    feeling:     outfit.feeling     ?? '',
    style:       outfit.style ?? '',
    owner:       outfit.owner ?? '',
    imagePreview: outfit.image ?? null,
    pieces,
  }
  outfitFile.value = null
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function cancelOutfitEdit() {
  showOutfitForm.value = false
  editingOutfit.value  = null
  outfitForm.value     = blankOutfitForm()
  outfitFile.value     = null
}

async function saveOutfit() {
  const { label, occasion, season, vibe, description, feeling, pieces } = outfitForm.value
  if (!label || !occasion || !season || !vibe) { showToast('Please fill in all fields 🌸', true); return }

  saving.value = true
  const fd = new FormData()
  fd.append('label', label); fd.append('mode', outfitFormMode.value)
  fd.append('occasion', occasion); fd.append('season', season); fd.append('vibe', vibe)
  fd.append('description', description); fd.append('feeling', feeling)
  fd.append('owner', adminProfile.value)
  if (adminProfile.value === 'him') {
    fd.append('style', outfitForm.value.style ?? '')
  }

  if (outfitFormMode.value === 'pieces') {
    const pieceIds = [pieces.top, pieces.bottom, pieces.shoes].filter(Boolean)
    fd.append('pieces', JSON.stringify(pieceIds))
  } else if (outfitFile.value) {
    fd.append('image', outfitFile.value)
  }

  try {
    const url    = editingOutfit.value ? `/api/outfits/${editingOutfit.value.id}` : '/api/outfits'
    const method = editingOutfit.value ? 'PUT' : 'POST'
    const res    = await fetch(url, { method, body: fd })
    if (!res.ok) throw new Error()
    await loadAll()
    cancelOutfitEdit()
    showToast(editingOutfit.value ? 'Outfit updated! 💖' : 'Outfit added! 💖')
  } catch {
    showToast('Something went wrong 😢', true)
  } finally {
    saving.value = false
  }
}

async function deleteOutfit(id) {
  const outfit = outfits.value.find(o => o.id === id)
  if (!outfit) return
  try {
    if (outfit.owner === 'both') {
      const profileLabel = adminProfile.value === 'her' ? 'Her' : 'Him'
      if (!confirm(`"${outfit.label}" is shared with both profiles.\nRemove from ${profileLabel}'s wardrobe only? (It stays in the other profile.)`)) return
      const res = await fetch(`/api/outfits/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callerProfile: adminProfile.value }),
      })
      if (!res.ok) throw new Error()
      await loadAll()
      showToast(`Removed from ${profileLabel}'s wardrobe.`)
    } else {
      if (!confirm('Delete this outfit? This cannot be undone.')) return
      const res = await fetch(`/api/outfits/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
      await loadAll()
      showToast('Outfit deleted.')
    }
  } catch {
    showToast('Could not delete outfit 😢', true)
  }
}

async function shareOutfit(id) {
  try {
    const res = await fetch(`/api/outfits/${id}/share`, { method: 'PUT' })
    if (!res.ok) throw new Error()
    await loadAll()
    showToast('Shared with both profiles! 💗💙')
  } catch {
    showToast('Could not share outfit 😢', true)
  }
}
</script>

<style scoped>
/* ── Form elements ── */
.field-label {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--clr-light);
  margin-bottom: 4px;
}
.field-input {
  width: 100%;
  padding: 10px 14px;
  border-radius: 12px;
  border: 2px solid var(--clr-border);
  background: rgba(255,255,255,0.7);
  color: var(--clr-primary-deep);
  font-size: 0.9rem;
  font-family: 'Nunito', sans-serif;
  outline: none;
  transition: border-color 0.15s;
}
.field-input:focus { border-color: var(--clr-primary); background: white; }

.section-title {
  font-family: 'Dancing Script', cursive;
  font-size: 1.2rem;
  color: var(--clr-primary-dark);
}

/* ── Cards ── */
.glass-card {
  background: rgba(255,255,255,0.65);
  border: 1.5px solid var(--clr-border);
  border-radius: 16px;
  backdrop-filter: blur(6px);
  box-shadow: 0 2px 16px color-mix(in srgb, var(--clr-primary) 10%, transparent);
}

/* ── Buttons ── */
.add-toggle-btn {
  padding: 12px 20px;
  border-radius: 14px;
  border: 2px dashed var(--clr-border);
  background: rgba(255,255,255,0.5);
  color: var(--clr-primary-dark);
  font-family: 'Dancing Script', cursive;
  font-size: 1.1rem;
  cursor: pointer;
  transition: all 0.15s;
}
.add-toggle-btn:hover { border-color: var(--clr-primary); background: rgba(255,255,255,0.8); }

.save-btn {
  padding: 11px 20px;
  border-radius: 12px;
  border: none;
  background: var(--clr-gradient);
  color: white;
  font-family: 'Dancing Script', cursive;
  font-size: 1.05rem;
  cursor: pointer;
  box-shadow: 0 4px 14px color-mix(in srgb, var(--clr-primary-dark) 30%, transparent);
  transition: all 0.15s;
}
.save-btn:hover   { transform: translateY(-1px); box-shadow: 0 6px 18px color-mix(in srgb, var(--clr-primary-dark) 40%, transparent); }
.save-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

.cancel-btn {
  padding: 11px 16px;
  border-radius: 12px;
  border: 2px solid var(--clr-border);
  background: rgba(255,255,255,0.6);
  color: var(--clr-primary-dark);
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.15s;
}
.cancel-btn:hover { background: rgba(255,255,255,0.9); }

.action-btn {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1.5px solid var(--clr-border);
  background: rgba(255,255,255,0.6);
  color: var(--clr-primary-dark);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}
.action-btn:hover { background: rgba(255,255,255,0.9); border-color: var(--clr-primary); }

.delete-btn {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1.5px solid #fca5a5;
  background: rgba(255,255,255,0.6);
  color: #dc2626;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
}
.delete-btn:hover { background: #fee2e2; }

.type-badge {
  padding: 2px 8px;
  border-radius: 9999px;
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  background: color-mix(in srgb, var(--clr-primary) 85%, transparent);
  color: white;
}

/* ── Dropzone ── */
:global(.dropzone) {
  width: 100%;
  min-height: 160px;
  border-radius: 14px;
  border: 2.5px dashed var(--clr-border);
  background: rgba(255,255,255,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.15s, background 0.15s;
}
:global(.dropzone:hover), :global(.dropzone-active) {
  border-color: var(--clr-primary);
  background: rgba(255,255,255,0.8);
}
:global(.dropzone-img) {
  width: 100%; height: 100%; object-fit: cover; max-height: 200px;
}
:global(.dropzone-placeholder) {
  display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 24px;
}

/* ── Piece image picker ── */
.piece-scroll {
  scrollbar-width: thin;
  scrollbar-color: var(--clr-border) transparent;
}
.piece-scroll::-webkit-scrollbar { height: 4px; }
.piece-scroll::-webkit-scrollbar-thumb { background: var(--clr-border); border-radius: 4px; }

.piece-pick-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  background: rgba(255,255,255,0.6);
  border: 2.5px solid var(--clr-border);
  border-radius: 14px;
  padding: 6px 6px 8px;
  cursor: pointer;
  transition: all 0.15s ease;
  width: 100px;
}
.piece-pick-card:hover {
  border-color: var(--clr-primary);
  background: rgba(255,255,255,0.9);
  transform: translateY(-2px);
  box-shadow: 0 4px 14px color-mix(in srgb, var(--clr-primary) 20%, transparent);
}
.piece-pick-selected {
  border-color: var(--clr-primary) !important;
  background: color-mix(in srgb, var(--clr-primary) 12%, transparent) !important;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--clr-primary) 25%, transparent);
}

.piece-pick-img {
  position: relative;
  width: 88px;
  height: 110px;
  border-radius: 10px;
  overflow: hidden;
  background: var(--clr-surface);
}
.piece-pick-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.piece-pick-check {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
  color: white;
  font-weight: bold;
  background: color-mix(in srgb, var(--clr-primary) 55%, transparent);
}

.piece-pick-label {
  font-size: 0.68rem;
  color: var(--clr-primary-deep);
  font-weight: 600;
  text-align: center;
  line-height: 1.2;
  max-width: 88px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

/* ── Transitions ── */
.form-slide-enter-active, .form-slide-leave-active { transition: all 0.3s ease; }
.form-slide-enter-from, .form-slide-leave-to       { opacity: 0; transform: translateY(-10px); }

.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to       { opacity: 0; transform: translate(-50%, -16px); }
</style>
