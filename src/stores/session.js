import { defineStore } from 'pinia'

export const useSessionStore = defineStore('session', {
  state: () => ({
    profile: 'her',
    mode: null,            // 'outfit' | 'pieces'
    selectedFilters: {},   // { color: ['blue', 'red'], length: ['short'] }
    drawnOutfits: [],      // array of 3 outfit objects shown face-down
    revealedOutfit: null,  // the outfit the user picked
    clothesMap: {},        // id -> clothing item, preloaded for pieces mode
  }),

  actions: {
    setMode(mode) {
      this.mode = mode
      this.selectedFilters = {}
      this.drawnOutfits = []
      this.revealedOutfit = null
    },

    setProfile(profile) {
      this.profile = profile
      this.mode = null
      this.selectedFilters = {}
      this.drawnOutfits = []
      this.revealedOutfit = null
    },

    // Set a single value for a key (used by step-by-step filter wizard)
    setFilter(key, value) {
      const next = { ...this.selectedFilters }
      next[key] = [value]
      this.selectedFilters = next
    },

    // Remove a key from filters (used when going back a step)
    clearFilter(key) {
      const next = { ...this.selectedFilters }
      delete next[key]
      this.selectedFilters = next
    },

    toggleFilter(key, value) {
      if (!this.selectedFilters[key]) {
        this.selectedFilters[key] = []
      }
      const idx = this.selectedFilters[key].indexOf(value)
      if (idx === -1) {
        this.selectedFilters[key] = [...this.selectedFilters[key], value]
      } else {
        this.selectedFilters[key] = this.selectedFilters[key].filter((_, i) => i !== idx)
      }
      if (this.selectedFilters[key].length === 0) {
        delete this.selectedFilters[key]
      }
    },

    isFilterSelected(key, value) {
      return this.selectedFilters[key]?.includes(value) ?? false
    },

    setDrawnOutfits(outfits) {
      this.drawnOutfits = outfits
    },

    revealOutfit(outfit) {
      this.revealedOutfit = outfit
    },

    setClothesMap(items) {
      this.clothesMap = Object.fromEntries(items.map(item => [item.id, item]))
    },

    reset() {
      this.selectedFilters = {}
      this.drawnOutfits = []
      this.revealedOutfit = null
    },
  },
})

// Utility: filter outfits by selected filters + mode, return 3 random
export function drawOutfits(allOutfits, mode, selectedFilters) {
  const filterKeys = Object.keys(selectedFilters)

  // Filter by mode first
  let pool = allOutfits.filter(o => o.mode === mode)

  // Apply attribute filters if any selected
  if (filterKeys.length > 0) {
    const matched = pool.filter(outfit =>
      filterKeys.every(key => {
        const allowed = selectedFilters[key]
        const val = outfit.attributes?.[key]
        // Compare loosely (handles boolean values from JSON)
        return allowed.some(a => String(a) === String(val))
      })
    )
    // Use matched set if we have enough; otherwise fall back to full pool
    pool = matched.length >= 1 ? matched : pool
  }

  // Shuffle and pick up to 3
  const shuffled = [...pool].sort(() => Math.random() - 0.5)

  return shuffled.slice(0, 3)
}
