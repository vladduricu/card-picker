# Dual Profile System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Her (dusty rose) and Him (sky blue) profiles to CardPicker, each with its own themed wardrobe, filter options, and admin management, with item sharing between profiles.

**Architecture:** A `profile` field in the Pinia session store drives everything. CSS custom properties on a root wrapper div swap the entire colour theme reactively. All data (clothes, outfits) gains an `owner` field; the server filters by it on every API call. A slim `ProfileBar` component renders above all views.

**Tech Stack:** Vue 3, Pinia, Express, flat JSON storage, Vite, Tailwind CSS v4

---

## File Map

| File | Action | What changes |
|------|--------|--------------|
| `public/data/clothes.json` | Modify | Add `"owner":"her"` to every item |
| `public/data/outfits.json` | Modify | Add `"owner":"her"` to every outfit |
| `public/data/attributes.json` | Modify | Append `style` attribute |
| `server.js` | Modify | Owner filtering on GET; accept owner on POST/PUT; share + unshare-delete endpoints; strip `style` on `owner:'both'` PUT |
| `src/stores/session.js` | Modify | Add `profile` state + `setProfile()` action |
| `src/App.vue` | Modify | `#app-theme` wrapper div; `themeVars` computed; `watchEffect`; ProfileBar; wave SVG fill vars |
| `src/components/ProfileBar.vue` | **Create** | Slim profile pill toggle |
| `src/style.css` | Modify | Add CSS variable definitions; update body background |
| `src/views/HomeView.vue` | Modify | Replace all hardcoded hex with CSS vars |
| `src/views/FilterView.vue` | Modify | Fetch from `/api/...?owner=` instead of static files; replace hex |
| `src/views/DrawView.vue` | Modify | Replace hex |
| `src/views/RevealView.vue` | Modify | Replace hex |
| `src/views/AdminView.vue` | Modify | Profile tabs; `loadAll(profile)`; share button; delete-shared flow; style field; replace hex |
| `src/components/FlipCard.vue` | Modify | Replace hex |
| `src/components/OutfitDisplay.vue` | Modify | Replace hex if any present |

---

## Task 1: Migrate JSON data files

**Files:**
- Modify: `public/data/clothes.json`
- Modify: `public/data/outfits.json`
- Modify: `public/data/attributes.json`

- [ ] **Step 1.1 — Add `owner` to every item in `clothes.json`**

  Open `public/data/clothes.json`. Add `"owner": "her"` to every object in the `"items"` array. Each item should look like:
  ```json
  {
    "id": "top_01",
    "type": "top",
    "label": "Silk Button Blouse",
    "image": "/images/placeholder.svg",
    "owner": "her",
    "attributes": { "occasion": "office", "season": "spring", "vibe": "chic" }
  }
  ```
  There are 39 items total (top_01–top_15, bottom_01–bottom_12, shoes_01–shoes_12). Add the `"owner": "her"` field to each one.

- [ ] **Step 1.2 — Add `owner` to every outfit in `outfits.json`**

  Open `public/data/outfits.json`. Add `"owner": "her"` to every object in the `"outfits"` array. There are 33 outfits. Example:
  ```json
  {
    "id": "outfit_pieces_01",
    "mode": "pieces",
    "owner": "her",
    "label": "Power Office Look",
    ...
  }
  ```

- [ ] **Step 1.3 — Add `style` attribute to `attributes.json`**

  Open `public/data/attributes.json`. Append to the `"attributes"` array:
  ```json
  {
    "key": "style",
    "label": "Style",
    "values": ["feminine", "masculine"],
    "labels": ["Feminine ✨", "Masculine 💫"]
  }
  ```

- [ ] **Step 1.4 — Verify**

  Open each file and confirm the structure looks right. No outfit/item should be missing `owner`.

- [ ] **Step 1.5 — Commit**
  ```bash
  git add public/data/clothes.json public/data/outfits.json public/data/attributes.json
  git commit -m "feat: add owner field to all items/outfits, add style attribute"
  ```

---

## Task 2: Server — owner filtering, share endpoints, unshare-delete

**Files:**
- Modify: `server.js`

- [ ] **Step 2.1 — Add owner filter helper near the top of the route section**

  After the JSON helpers (`readJSON`, `writeJSON`, `deleteImage`), add:
  ```js
  function filterByOwner(items, owner) {
    if (!owner) return items
    return items.filter(i => i.owner === owner || i.owner === 'both')
  }
  ```

- [ ] **Step 2.2 — Update `GET /api/clothes` to filter by owner**

  Replace the existing handler:
  ```js
  app.get('/api/clothes', (req, res) => {
    const items = readJSON('clothes.json').items
    res.json(filterByOwner(items, req.query.owner))
  })
  ```

- [ ] **Step 2.3 — Update `GET /api/outfits` to filter by owner**

  ```js
  app.get('/api/outfits', (_, res) => {   // ← change to (req, res)
  ```
  Replace:
  ```js
  app.get('/api/outfits', (req, res) => {
    const outfits = readJSON('outfits.json').outfits
    res.json(filterByOwner(outfits, req.query.owner))
  })
  ```

- [ ] **Step 2.4 — Update `POST /api/clothes` to persist owner**

  In the POST handler, extract `owner` from `req.body` and include it:
  ```js
  app.post('/api/clothes', upload.single('image'), (req, res) => {
    const db = readJSON('clothes.json')
    const { label, type, occasion, season, vibe, owner } = req.body
    const image = req.file ? `/images/${req.file.filename}` : '/images/placeholder.svg'
    const id = `${type}_${Date.now()}`
    const item = { id, type, label, image, owner: owner || 'her', attributes: { occasion, season, vibe } }
    db.items.push(item)
    writeJSON('clothes.json', db)
    res.json(item)
  })
  ```

- [ ] **Step 2.5 — Update `PUT /api/clothes/:id` to persist owner**

  In the PUT handler, add `owner` to the body destructure and persist it:
  ```js
  const { label, type, occasion, season, vibe, owner } = req.body
  // ...after existing field updates:
  if (owner) item.owner = owner
  ```

- [ ] **Step 2.6 — Update `POST /api/outfits` to persist owner**

  ```js
  const { label, mode, pieces, occasion, season, vibe, description, feeling, owner, style } = req.body
  const outfit = {
    id, mode, label,
    owner: owner || 'her',
    ...(mode === 'outfit' ? { image } : { pieces: JSON.parse(pieces || '[]') }),
    attributes: { occasion, season, vibe },
    description: description || '',
    feeling:     feeling     || '',
  }
  // Add style only for single-owner him items
  if (style && owner === 'him') outfit.style = style
  ```

- [ ] **Step 2.7 — Update `PUT /api/outfits/:id` to persist owner and strip style for 'both'**

  In the PUT handler:
  ```js
  const { label, mode, pieces, occasion, season, vibe, description, feeling, owner, style } = req.body
  // ...existing field updates, then add:
  if (owner) outfit.owner = owner
  // Strip style if shared
  if (owner === 'both') {
    delete outfit.style
  } else if (style && owner === 'him') {
    outfit.style = style
  }
  ```

- [ ] **Step 2.8 — Update `DELETE /api/clothes/:id` for shared-item unshare**

  Replace the existing delete handler:
  ```js
  app.delete('/api/clothes/:id', (req, res) => {
    const db = readJSON('clothes.json')
    const idx = db.items.findIndex(i => i.id === req.params.id)
    if (idx === -1) return res.status(404).json({ error: 'Not found' })
    const item = db.items[idx]
    const { callerProfile, force } = req.body || {}
    if (item.owner === 'both' && !force) {
      // Unshare: set owner to the other profile
      item.owner = callerProfile === 'her' ? 'him' : 'her'
      writeJSON('clothes.json', db)
      return res.json({ ok: true, unshared: true })
    }
    db.items.splice(idx, 1)
    deleteImage(item.image)
    writeJSON('clothes.json', db)
    res.json({ ok: true })
  })
  ```

- [ ] **Step 2.9 — Update `DELETE /api/outfits/:id` for shared-item unshare**

  Same pattern as clothes delete:
  ```js
  app.delete('/api/outfits/:id', (req, res) => {
    const db = readJSON('outfits.json')
    const idx = db.outfits.findIndex(o => o.id === req.params.id)
    if (idx === -1) return res.status(404).json({ error: 'Not found' })
    const outfit = db.outfits[idx]
    const { callerProfile, force } = req.body || {}
    if (outfit.owner === 'both' && !force) {
      outfit.owner = callerProfile === 'her' ? 'him' : 'her'
      writeJSON('outfits.json', db)
      return res.json({ ok: true, unshared: true })
    }
    db.outfits.splice(idx, 1)
    deleteImage(outfit.image)
    writeJSON('outfits.json', db)
    res.json({ ok: true })
  })
  ```

- [ ] **Step 2.10 — Add `PUT /api/clothes/:id/share` endpoint**

  Add before the static serving block at the bottom:
  ```js
  app.put('/api/clothes/:id/share', (req, res) => {
    const db = readJSON('clothes.json')
    const item = db.items.find(i => i.id === req.params.id)
    if (!item) return res.status(404).json({ error: 'Not found' })
    item.owner = 'both'
    writeJSON('clothes.json', db)
    res.json(item)
  })
  ```

- [ ] **Step 2.11 — Add `PUT /api/outfits/:id/share` endpoint**

  ```js
  app.put('/api/outfits/:id/share', (req, res) => {
    const db = readJSON('outfits.json')
    const outfit = db.outfits.find(o => o.id === req.params.id)
    if (!outfit) return res.status(404).json({ error: 'Not found' })
    outfit.owner = 'both'
    delete outfit.style   // strip style when sharing
    writeJSON('outfits.json', db)
    res.json(outfit)
  })
  ```

- [ ] **Step 2.12 — Verify server changes manually**

  Start the server (`node server.js`) and test with curl or browser:
  ```bash
  # Should return all 39 her items
  curl "http://localhost:3001/api/clothes?owner=her" | node -e "const d=require('fs').readFileSync('/dev/stdin','utf8'); console.log(JSON.parse(d).length)"

  # Should return 0 him items (none exist yet)
  curl "http://localhost:3001/api/clothes?owner=him"
  ```

- [ ] **Step 2.13 — Commit**
  ```bash
  git add server.js
  git commit -m "feat: server owner filtering, share endpoints, unshare-on-delete"
  ```

---

## Task 3: Profile state in session store

**Files:**
- Modify: `src/stores/session.js`

- [ ] **Step 3.1 — Add `profile` to state**

  In the `state()` function, add `profile: 'her'` as the first field:
  ```js
  state: () => ({
    profile: 'her',           // ← add this
    mode: null,
    selectedFilters: {},
    drawnOutfits: [],
    revealedOutfit: null,
    clothesMap: {},
  }),
  ```

- [ ] **Step 3.2 — Add `setProfile()` action**

  Add after `setMode()`:
  ```js
  setProfile(profile) {
    this.profile = profile
    this.mode = null
    this.selectedFilters = {}
    this.drawnOutfits = []
    this.revealedOutfit = null
  },
  ```

- [ ] **Step 3.3 — Commit**
  ```bash
  git add src/stores/session.js
  git commit -m "feat: add profile state and setProfile action to session store"
  ```

---

## Task 4: Theme system + App.vue restructure

**Files:**
- Modify: `src/style.css`
- Modify: `src/App.vue`

- [ ] **Step 4.1 — Add CSS variable declarations to `style.css`**

  After the existing `@theme` block, add a `:root` block. These are the fallback Her values (overridden at runtime by `#app-theme`):
  ```css
  :root {
    --clr-primary:      #e07098;
    --clr-primary-dark: #b84a74;
    --clr-primary-deep: #7c2d52;
    --clr-muted:        #c47a9a;
    --clr-light:        #a85070;
    --clr-surface:      #fce8f1;
    --clr-border:       #f4aec8;
    --clr-bg:           #fdf2f8;
    --clr-gradient:     linear-gradient(135deg, #e07098, #c4587a);
    --clr-bg-base:      #fdf0f5;
    --clr-bg-mid:       #fce8f1;
    --clr-bg-deep:      #f9d5e5;
    --clr-wave-1:       #f4aec8;
    --clr-wave-2:       #e07098;
  }
  ```

  Also update the body background:
  ```css
  body {
    font-family: "Nunito", sans-serif;
    background-color: var(--clr-bg-base);
  }
  ```

- [ ] **Step 4.2 — Rewrite `App.vue`**

  Replace the entire file contents with:
  ```vue
  <template>
    <div id="app-theme" :style="themeVars" style="min-height:100vh; position:relative; overflow-x:hidden;">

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

        <!-- Subtle hearts -->
        <span class="absolute top-[18%] left-[15%] text-xl opacity-10 select-none">🌸</span>
        <span class="absolute top-[42%] right-[14%] text-lg opacity-10 select-none">🌸</span>
        <span class="absolute top-[75%] left-[20%] text-2xl opacity-10 select-none">🌸</span>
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
  ```

- [ ] **Step 4.3 — Verify theme vars in browser**

  Run `npm run dev`. Open the app. The background should still be the same rose/pink theme. Open DevTools → Elements, find `#app-theme` and confirm the CSS custom properties are present on it.

- [ ] **Step 4.4 — Commit**
  ```bash
  git add src/App.vue src/style.css
  git commit -m "feat: add CSS theme variables and restructure App.vue root"
  ```

---

## Task 5: ProfileBar component

**Files:**
- Create: `src/components/ProfileBar.vue`

- [ ] **Step 5.1 — Create `ProfileBar.vue`**

  ```vue
  <template>
    <div class="profile-bar">
      <span class="profile-bar__name">
        {{ session.profile === 'her' ? '💗 Her\'s wardrobe' : '💙 His wardrobe' }}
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
  ```

- [ ] **Step 5.2 — Verify in browser**

  Run `npm run dev`. The slim bar should appear at the very top of every screen. Clicking "Him 💙" should switch the entire background + bar colour to sky blue. Clicking "Her 💗" should restore the rose theme.

- [ ] **Step 5.3 — Commit**
  ```bash
  git add src/components/ProfileBar.vue
  git commit -m "feat: add ProfileBar component with profile switching"
  ```

---

## Task 6: FilterView — switch fetches from static to API

**Files:**
- Modify: `src/views/FilterView.vue`

- [ ] **Step 6.1 — Update `onMounted` fetches**

  Find the `onMounted` in `FilterView.vue` (around line 172). Replace the three fetch calls with:
  ```js
  onMounted(async () => {
    if (!session.mode) { router.replace('/'); return }
    session.reset()
    const owner = session.profile
    const [attrRes, outfitsRes, clothesRes] = await Promise.all([
      fetch('/data/attributes.json'),
      fetch(`/api/outfits?owner=${owner}`),
      fetch(`/api/clothes?owner=${owner}`),
    ])
    const [attrData, outfitsData, clothesData] = await Promise.all([
      attrRes.json(), outfitsRes.json(), clothesRes.json(),
    ])
    attributes.value = attrData.attributes
    allOutfits.value  = outfitsData          // API returns array directly (not wrapped)
    session.setClothesMap(clothesData)       // API returns array directly
    loading.value = false
    skipEmptySteps()
  })
  ```

  Note: the API returns a plain array (not `{ outfits: [...] }` or `{ items: [...] }`), unlike the static JSON files which are wrapped. Confirm this matches the server's response format (it does — `res.json(readJSON(...).outfits)` returns just the array).

- [ ] **Step 6.2 — Verify**

  In browser: select Her profile, go through Filter → confirm outfits load. Switch to Him profile, go through Filter → confirm 0 outfits (no Him outfits exist yet, so "0 outfits remaining" will show). This is correct behaviour.

- [ ] **Step 6.3 — Commit**
  ```bash
  git add src/views/FilterView.vue
  git commit -m "feat: FilterView fetches from API with owner filter"
  ```

---

## Task 7: AdminView — profile tabs, share, delete flow, style field

**Files:**
- Modify: `src/views/AdminView.vue`

This is the largest task. Work through it section by section.

- [ ] **Step 7.1 — Add `adminProfile` ref and update `loadAll()`**

  In the `<script setup>` section, add at the top of the state block:
  ```js
  const adminProfile = ref('her')  // admin tab is independent of session.profile
  ```

  Replace the existing `loadAll()` function:
  ```js
  async function loadAll(profile = adminProfile.value) {
    loadingData.value = true
    const [attrRes, clothesRes, outfitsRes] = await Promise.all([
      fetch('/data/attributes.json'),
      fetch(`/api/clothes?owner=${profile}`),
      fetch(`/api/outfits?owner=${profile}`),
    ])
    attributes.value = (await attrRes.json()).attributes
    clothes.value    = await clothesRes.json()
    outfits.value    = await outfitsRes.json()
    loadingData.value = false
  }
  ```

  Update `onMounted`:
  ```js
  onMounted(() => loadAll('her'))
  ```

- [ ] **Step 7.2 — Add profile tabs to the template**

  In the `<template>`, find the existing `<!-- Tabs -->` section (the Pieces / Outfits tabs). Add a new profile tab bar **above** it:
  ```html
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
  ```

  Add the `switchAdminProfile` function in `<script setup>`:
  ```js
  function switchAdminProfile(profile) {
    adminProfile.value = profile
    cancelClothesEdit()
    cancelOutfitEdit()
    loadAll(profile)
  }
  ```

- [ ] **Step 7.3 — Pass owner when saving clothes**

  In `saveClothes()`, add `owner` to the FormData:
  ```js
  fd.append('owner', adminProfile.value)
  ```

  In `saveOutfit()`, add `owner` to the FormData:
  ```js
  fd.append('owner', adminProfile.value)
  ```

- [ ] **Step 7.4 — Add style field to clothes form (Him-only)**

  In `blankClothesForm()`:
  ```js
  function blankClothesForm() {
    return { label: '', type: 'top', occasion: '', season: '', vibe: '', style: '', imagePreview: null }
  }
  ```

  In `startEditClothes()`, add:
  ```js
  style: item.style ?? '',
  ```

  In the clothes form template, after the Vibe field, add:
  ```html
  <!-- Show only when editing/adding a Him-only item (not shared) -->
  <div v-if="adminProfile === 'him' && clothesForm.owner !== 'both'" class="col-span-2">
    <label class="field-label">Style</label>
    <select v-model="clothesForm.style" class="field-input">
      <option value="feminine">Feminine ✨</option>
      <option value="masculine">Masculine 💫</option>
    </select>
  </div>
  ```

  Also add `owner` to `blankClothesForm()` and populate it in `startEditClothes()` so the `v-if` has access to it:
  ```js
  function blankClothesForm() {
    return { label: '', type: 'top', occasion: '', season: '', vibe: '', style: '', owner: '', imagePreview: null }
  }
  // In startEditClothes():
  owner: item.owner ?? '',
  ```

  In `saveClothes()`, append style when present:
  ```js
  if (adminProfile.value === 'him' && clothesForm.value.style) {
    fd.append('style', clothesForm.value.style)
  }
  ```

- [ ] **Step 7.5 — Add style field to outfit form (Him single-owner only)**

  In `blankOutfitForm()`, add `style: ''` to the returned object.

  In `startEditOutfit()`, add `style: outfit.style ?? ''` to the form values.

  In the outfit form template, after the Vibe field, add:
  ```html
  <!-- Show only when editing/adding a Him-only outfit (not shared) -->
  <div v-if="adminProfile === 'him' && outfitForm.owner !== 'both'" class="col-span-2">
    <label class="field-label">Style</label>
    <select v-model="outfitForm.style" class="field-input">
      <option value="feminine">Feminine ✨</option>
      <option value="masculine">Masculine 💫</option>
    </select>
  </div>
  ```

  Also add `owner` to `blankOutfitForm()` and set it in `startEditOutfit()`:
  ```js
  // In blankOutfitForm(), add: owner: ''
  // In startEditOutfit(), add: owner: outfit.owner ?? ''
  ```

  In `saveOutfit()`, append style:
  ```js
  if (adminProfile.value === 'him' && outfitForm.value.style) {
    fd.append('style', outfitForm.value.style)
  }
  ```

- [ ] **Step 7.6 — Add Share button to each clothes card**

  In the clothes card template, find the `<div class="flex gap-2 pt-1">` containing Edit/Delete buttons. Add a share button:
  ```html
  <button
    v-if="item.owner !== 'both'"
    @click="shareClothes(item.id)"
    class="action-btn flex-1"
    style="border-color:var(--clr-border); color:var(--clr-muted);"
  >
    Share 💗💙
  </button>
  <span v-else class="text-xs text-center" style="color:var(--clr-muted); padding:6px 0;">Shared 💗💙</span>
  ```

  Add the function:
  ```js
  async function shareClothes(id) {
    await fetch(`/api/clothes/${id}/share`, { method: 'PUT' })
    await loadAll()
    showToast('Shared with both profiles! 💗💙')
  }
  ```

- [ ] **Step 7.7 — Add Share button to each outfit card**

  In the outfit card template, find the Edit/Delete buttons. Add:
  ```html
  <button
    v-if="outfit.owner !== 'both'"
    @click="shareOutfit(outfit.id)"
    class="action-btn flex-1"
    style="border-color:var(--clr-border); color:var(--clr-muted);"
  >
    Share 💗💙
  </button>
  <span v-else class="text-xs text-center" style="color:var(--clr-muted); padding:6px 0;">Shared 💗💙</span>
  ```

  Add the function:
  ```js
  async function shareOutfit(id) {
    await fetch(`/api/outfits/${id}/share`, { method: 'PUT' })
    await loadAll()
    showToast('Shared with both profiles! 💗💙')
  }
  ```

- [ ] **Step 7.8 — Update deleteClothes for shared-item flow**

  Shared items are always *unshared* (removed from one profile) on first delete. If the admin then deletes the item from the other profile's tab, it will be single-owner at that point and deleted normally. This is safe and avoids any accidental full-delete.

  Replace `deleteClothes`:
  ```js
  async function deleteClothes(id) {
    const item = clothes.value.find(c => c.id === id)
    if (!item) return
    if (item.owner === 'both') {
      const profileLabel = adminProfile.value === 'her' ? 'Her' : 'Him'
      if (!confirm(`"${item.label}" is shared with both profiles.\nRemove from ${profileLabel}'s wardrobe only? (It stays in the other profile.)`)) return
      await fetch(`/api/clothes/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callerProfile: adminProfile.value }),
      })
      showToast(`Removed from ${profileLabel}'s wardrobe.`)
    } else {
      if (!confirm('Delete this piece? This cannot be undone.')) return
      await fetch(`/api/clothes/${id}`, { method: 'DELETE' })
      showToast('Piece deleted.')
    }
    await loadAll()
  }
  ```

- [ ] **Step 7.9 — Update deleteOutfit for shared-item flow**

  Same pattern as deleteClothes:
  ```js
  async function deleteOutfit(id) {
    const outfit = outfits.value.find(o => o.id === id)
    if (!outfit) return
    if (outfit.owner === 'both') {
      const profileLabel = adminProfile.value === 'her' ? 'Her' : 'Him'
      if (!confirm(`"${outfit.label}" is shared with both profiles.\nRemove from ${profileLabel}'s wardrobe only? (It stays in the other profile.)`)) return
      await fetch(`/api/outfits/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callerProfile: adminProfile.value }),
      })
      showToast(`Removed from ${profileLabel}'s wardrobe.`)
    } else {
      if (!confirm('Delete this outfit? This cannot be undone.')) return
      await fetch(`/api/outfits/${id}`, { method: 'DELETE' })
      showToast('Outfit deleted.')
    }
    await loadAll()
  }
  ```

- [ ] **Step 7.10 — Verify admin profile tabs in browser**

  Open Admin view. Two tabs should appear at the top: "💗 Her" and "💙 Him". Her tab should show all existing items. Him tab should show empty lists. Try adding a Him item with a Style field, confirm it saves. Try the Share button on a Her item — confirm it shows "Shared 💗💙" and appears in both tabs.

- [ ] **Step 7.11 — Commit**
  ```bash
  git add src/views/AdminView.vue
  git commit -m "feat: admin profile tabs, share buttons, style field, delete-shared flow"
  ```

---

## Task 8: Theme pass — replace hardcoded hex in all remaining views

**Files:**
- Modify: `src/views/HomeView.vue`
- Modify: `src/views/DrawView.vue`
- Modify: `src/views/RevealView.vue`
- Modify: `src/components/FlipCard.vue`
- Modify: `src/components/OutfitDisplay.vue`

The substitution map (apply everywhere — inline styles and scoped CSS):

| Hardcoded hex | CSS variable |
|---------------|-------------|
| `#e07098` | `var(--clr-primary)` |
| `#b84a74` | `var(--clr-primary-dark)` |
| `#7c2d52` | `var(--clr-primary-deep)` |
| `#c47a9a` | `var(--clr-muted)` |
| `#a85070` | `var(--clr-light)` |
| `#fce8f1` | `var(--clr-surface)` |
| `#f4aec8` | `var(--clr-border)` |
| `#fdf2f8` | `var(--clr-bg)` |
| `linear-gradient(135deg, #e07098, #c4587a)` | `var(--clr-gradient)` |
| `rgba(224,112,152,...)` | Replace with `color-mix(in srgb, var(--clr-primary) N%, transparent)` or keep as literal for gradients |

For `rgba(224,112,152,0.XX)` values (used in shadows, hovers), use `color-mix`:
- `rgba(224,112,152,0.10)` → `color-mix(in srgb, var(--clr-primary) 10%, transparent)`
- `rgba(224,112,152,0.12)` → `color-mix(in srgb, var(--clr-primary) 12%, transparent)`
- `rgba(224,112,152,0.25)` → `color-mix(in srgb, var(--clr-primary) 25%, transparent)`
- `rgba(224,112,152,0.35)` → `color-mix(in srgb, var(--clr-primary) 35%, transparent)`
- `rgba(224,112,152,0.40)` → `color-mix(in srgb, var(--clr-primary) 40%, transparent)`
- `rgba(224,112,152,0.45)` → `color-mix(in srgb, var(--clr-primary) 45%, transparent)`
- `rgba(184,74,116,0.10)` → `color-mix(in srgb, var(--clr-primary-dark) 10%, transparent)` (note: #b84a74)
- `rgba(184,74,116,0.25)` → `color-mix(in srgb, var(--clr-primary-dark) 25%, transparent)`
- `rgba(184,74,116,0.30)` → `color-mix(in srgb, var(--clr-primary-dark) 30%, transparent)`
- `rgba(184,74,116,0.35)` → `color-mix(in srgb, var(--clr-primary-dark) 35%, transparent)`
- `rgba(184,74,116,0.40)` → `color-mix(in srgb, var(--clr-primary-dark) 40%, transparent)`
- `rgba(184,74,116,0.45)` → `color-mix(in srgb, var(--clr-primary-dark) 45%, transparent)`
- `rgba(255,255,255,0.XX)` → leave as-is (white is not themed)

- [ ] **Step 8.1 — Update `HomeView.vue`**

  Apply the substitution map to all inline `style="..."` attributes and the `<style scoped>` block. The mode card border, hover colours, title colour, subtitle colour, and card hover shadows all use the pink palette — replace them all.

- [ ] **Step 8.2 — Update `DrawView.vue`**

  Replace hex in the header border colour, the hint text colour, the CTA button gradient, and the `@keyframes bounce-once` shadow values.

- [ ] **Step 8.3 — Update `RevealView.vue`**

  This is the most hex-dense view. Replace all border colours, badge styles, button gradients (cta-btn, outline-btn, save-photo-btn, retake-btn), camera-prompt border, spinner border, and transition shadow colours.

- [ ] **Step 8.4 — Update `FlipCard.vue`**

  The front face uses `linear-gradient(145deg, #f9d5e5, #f4aec8, #e07098)` — replace with `linear-gradient(145deg, var(--clr-bg-deep), var(--clr-border), var(--clr-primary))`. The back face background `linear-gradient(145deg, #fce8f1, #f9d5e5)` → `linear-gradient(145deg, var(--clr-surface), var(--clr-bg-deep))`. The piece label overlay gradient in `RevealView` also uses the pink — update there too.

- [ ] **Step 8.5 — Update `OutfitDisplay.vue`** (if it exists and has hex values)

  Check for any hardcoded hex and apply the substitution map.

- [ ] **Step 8.6 — Verify theme switching end-to-end**

  Open the app. Default should be Her (rose). Switch to Him via the profile bar — the entire app should shift to sky blue: background waves, headers, badges, buttons, card fronts, everything. Switch back — rose returns. Test on HomeView, FilterView, DrawView, AdminView.

- [ ] **Step 8.7 — Commit**
  ```bash
  git add src/views/HomeView.vue src/views/DrawView.vue src/views/RevealView.vue
  git add src/components/FlipCard.vue src/components/OutfitDisplay.vue
  git commit -m "feat: replace all hardcoded hex colours with CSS theme variables"
  ```

---

## Final Verification Checklist

- [ ] Her profile: full outfit picker flow works end-to-end (Home → Filter → Draw → Reveal)
- [ ] Him profile: shows 0 outfits until Him items are added via Admin
- [ ] Admin — Her tab shows all existing items; Him tab shows empty
- [ ] Admin — Add a Him outfit with Style: "Feminine ✨"; confirm it saves and appears in Him tab
- [ ] Admin — Share a Her item; confirm it appears in both tabs
- [ ] Admin — Delete a shared item from Her tab: single confirm fires, item removed from Her only and stays in Him's wardrobe. Switch to Him tab and delete again — item is now single-owner so it deletes entirely.
- [ ] Profile bar switches theme live on every page
- [ ] Switching profile during Filter flow navigates back to Home
- [ ] `worn-photos.json` unchanged and existing photos still display on RevealView
