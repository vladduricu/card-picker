# Dual Profile System — Design Spec

**Date:** 2026-04-15
**Status:** Approved (rev 2)

---

## Overview

Add two profiles — **Her** (dusty rose) and **Him** (sky blue) — to the CardPicker outfit app. Each profile has its own colour theme, its own wardrobe of clothes and outfits, and its own filter options. Items can be shared between profiles. The admin wardrobe manager gains profile tabs to manage each wardrobe independently, with a "Share" button to make any item visible to both profiles.

---

## 1. Profile State

- Add a `profile` field to the existing Pinia session store, defaulting to `'her'`.
- Valid values: `'her'` | `'him'`.
- Switching profile calls `session.setProfile(p)`, which also resets mode, filters, drawn outfits, and revealed outfit (full session reset).
- No localStorage persistence — always opens on `'her'`.

---

## 2. Profile Bar Component (`ProfileBar.vue`)

A new slim component rendered once inside `App.vue`, above `<router-view>`.

**Visual:**
- Full-width strip, ~32px tall.
- Background: soft gradient in the active profile's surface colour.
- Left side: profile name + emoji (`💗 Her's wardrobe` / `💙 Him's wardrobe`).
- Right side: pill toggle with two segments — `Her 💗` and `Him 💙`. Active segment is filled, inactive is white.
- Colour of the bar shifts instantly when profile changes (CSS variable transition).

**Behaviour:**
- Clicking the inactive segment calls `session.setProfile(...)`.
- If a session is in progress (mode is set), switching profile navigates back to `/` automatically.

---

## 3. Theme System

CSS custom properties are set on a **wrapper `<div id="app-theme">`** added as the root element in `App.vue`, replacing the existing root div. `ProfileBar` and `<router-view>` are children of this div. Properties are updated reactively via a `watchEffect` on `session.profile`.

**App.vue root structure change:**
```html
<div id="app-theme" :style="themeVars">
  <ProfileBar />
  <router-view />
  <!-- existing wave background SVG divs move INSIDE this wrapper so CSS vars apply to them -->
</div>
```

**Her theme (dusty rose):**
```
--clr-primary:     #e07098
--clr-primary-dark:#b84a74
--clr-primary-deep:#7c2d52
--clr-muted:       #c47a9a
--clr-light:       #a85070
--clr-surface:     #fce8f1
--clr-border:      #f4aec8
--clr-bg:          #fdf2f8
--clr-gradient:    linear-gradient(135deg, #e07098, #c4587a)
```

**Him theme (sky / powder blue):**
```
--clr-primary:     #4ab4e0
--clr-primary-dark:#1a6a8a
--clr-primary-deep:#0d4a62
--clr-muted:       #5a9ab8
--clr-light:       #3a7a98
--clr-surface:     #e6f4fb
--clr-border:      #9ecfec
--clr-bg:          #f0f8ff
--clr-gradient:    linear-gradient(135deg, #4ab4e0, #2896c8)
```

**Replacement scope:**
- All hardcoded hex values in `style="..."` inline strings and `<style scoped>` blocks across all `.vue` files are replaced with the corresponding CSS variable.
- SVG `fill` attributes use `fill="var(--clr-border)"` syntax which is valid in all modern browsers.
- Wave background `fill` values in `App.vue`'s SVG path elements are updated the same way.
- `style.css` global styles are also updated.

---

## 4. Him's "Style" Attribute

A new attribute added to `public/data/attributes.json`:

```json
{
  "key": "style",
  "label": "Style",
  "values": ["feminine", "masculine"],
  "labels": ["Feminine ✨", "Masculine 💫"]
}
```

- **Him** outfits and clothes get a `style` field (`"feminine"` or `"masculine"`).
- **Her** items do not carry a `style` field.
- **Shared (`owner: 'both'`) outfits must NOT carry a `style` field**, so they are always visible to both profiles without polluting Her's filter pool. The server's `PUT /api/outfits/:id` handler must explicitly delete the `style` field from the record whenever `owner` is `'both'`, guarding against direct API calls that might otherwise set it.
- `FilterView.vue` auto-skips filter steps where `availableValues.length <= 1` (existing behaviour). Her sessions see zero style-bearing outfits, so count = 0 and the step is skipped. Note: if only one style value has matching outfits in a given filter combination for Him, that step is also auto-skipped (no choice to make) — this is correct behaviour.
- The Admin form shows the Style field only when the active admin profile tab is **Him**, and only for single-owner Him items (hidden for `owner: 'both'` items).

---

## 5. Data Model — `owner` Field

Every item in `public/data/clothes.json` and `public/data/outfits.json` gains an `owner` field.

**Values:** `"her"` | `"him"` | `"both"`

**Migration:**
- All existing items and outfits in `clothes.json` and `outfits.json` receive `"owner": "her"`.
- `worn-photos.json` — no migration needed. Photo records reference `outfitId` which does not change.

**Filtering rule:** An item/outfit is visible to a profile if `owner === profile || owner === 'both'`.

---

## 6. Server API Changes

### Existing endpoints — add owner filtering

| Method | Path | Change |
|--------|------|--------|
| `GET` | `/api/clothes?owner=her` | Filter: return items where `owner === param \|\| owner === 'both'` |
| `GET` | `/api/outfits?owner=her` | Same filter |
| `POST` | `/api/clothes` | Accept `owner` in body; default to `'her'` if missing |
| `PUT` | `/api/clothes/:id` | Accept and persist `owner` field |
| `POST` | `/api/outfits` | Accept `owner` in body; default to `'her'` if missing |
| `PUT` | `/api/outfits/:id` | Accept and persist `owner` field |

If no `owner` query param is provided on GET, all items are returned (admin list-all use case).

### New endpoints — share

| Method | Path | Behaviour |
|--------|------|-----------|
| `PUT` | `/api/clothes/:id/share` | Set `owner` to `'both'`; save; return updated item |
| `PUT` | `/api/outfits/:id/share` | Set `owner` to `'both'`; save; return updated outfit |

### Delete behaviour for shared items

When `DELETE /api/clothes/:id` or `DELETE /api/outfits/:id` is called for an item with `owner: 'both'`:
- If the request body includes `{ "callerProfile": "her" | "him" }` (no `force` key, or `force: false`), the item is **not deleted** — instead `owner` is set to the other profile (unshare). Returns `{ ok: true, unshared: true }`.
- If the request body includes `{ "force": true }`, the item is deleted entirely regardless of owner.
- If the item is single-owner, it is always deleted (body is ignored).

The Admin UI sends `{ callerProfile: activeTab }` for the "Remove from [profile]" action, and `{ force: true }` for "Delete entirely". The `force` key is the authoritative signal for full deletion; `callerProfile` is informational only when `force` is absent. This avoids null-vs-absent ambiguity in JSON serialisation.

---

## 7. Admin View Changes

### Profile tabs
Two tabs added at the very top of `AdminView.vue`, above the existing Pieces/Outfits tabs:
- `💗 Her` | `💙 Him`
- A new `adminProfile` ref defaults to `'her'` on mount (always opens on Her, independent of `session.profile`).
- The active admin profile tab (`adminProfile`) controls:
  - Which items are loaded and displayed — `loadAll()` is refactored to accept `adminProfile.value` and passes it as `?owner=adminProfile` to the API calls. `onMounted` calls `loadAll('her')`.
  - Switching the tab sets `adminProfile` to the new value and immediately calls `loadAll(newProfile)` to reload filtered data.
  - The `owner` value sent when saving new items/outfits.
  - Whether the Style field appears in forms.

### Share button
Each clothing piece card and outfit card gains a **"Share with Him"** / **"Share with Her"** button (label depends on active tab). Clicking it calls the `/share` endpoint and reloads the list. If the item is already `owner: 'both'`, the button shows **"Shared 💗💙"** (disabled).

### Delete shared items
When deleting an item with `owner: 'both'`, the confirmation reads: *"This item is shared — remove it from [active tab]'s wardrobe only, or delete entirely?"* with two buttons: **Remove from [profile]** (unshares) and **Delete entirely**.

### Style field (Him tab only)
When the active admin tab is **Him** and the item being added/edited has `owner: 'him'` (not `'both'`), the clothing piece form and outfit form show a **Style** dropdown:
- `Feminine ✨`
- `Masculine 💫`

This field is hidden when the Her tab is active or when editing a shared (`owner: 'both'`) item.

### Outfit thumbnails — cross-owner pieces
AdminView loads clothes for thumbnail rendering. When the Him tab is active, `fetch('/api/clothes?owner=him')` returns Him's clothes plus shared clothes. This is sufficient for piece-based outfit thumbnails — a Him outfit will only ever reference pieces that belong to Him or are shared.

---

## 8. FilterView & DrawView Changes

**Critical:** `FilterView.vue` currently fetches static files (`/data/outfits.json`, `/data/clothes.json`). This must change to API calls:
- `fetch('/api/outfits?owner=' + session.profile)` → `allOutfits`
- `fetch('/api/clothes?owner=' + session.profile)` → `clothesData`

This ensures `allOutfits` is already profile-filtered before it is passed to `drawOutfits(allOutfits.value, ...)` and before `session.setClothesMap(...)` is called.

Because `session.setProfile()` resets the session and the profile bar navigates to `/`, `FilterView` always unmounts and remounts on a profile switch. Fetching in `onMounted` is therefore sufficient — no `watch` on `session.profile` is needed inside `FilterView`.

`DrawView.vue` — no changes needed (receives already-filtered data through the store).

The Style filter step appears automatically for Him (outfits have `style` values with count > 0) and is skipped for Her (count = 0, or count = 1 if only one style present).

---

## 9. HomeView Changes

- No structural changes.
- All colour styling switches via CSS variables.
- Profile bar renders above it from `App.vue`.

---

## 10. Files Changed

| File | Change |
|------|--------|
| `src/stores/session.js` | Add `profile` state + `setProfile()` action |
| `src/App.vue` | Add `#app-theme` wrapper div; mount `ProfileBar`; set CSS vars via `watchEffect`; update SVG fill values |
| `src/components/ProfileBar.vue` | **New component** |
| `src/style.css` | Replace hardcoded hex with CSS vars |
| `src/views/HomeView.vue` | Replace hex with CSS vars |
| `src/views/FilterView.vue` | Change fetches from static files to `/api/...?owner=profile`; replace hex |
| `src/views/DrawView.vue` | Replace hex |
| `src/views/RevealView.vue` | Replace hex |
| `src/views/AdminView.vue` | Profile tabs; `loadAll(profile)` refactor; share button; delete shared logic; style field |
| `src/components/FlipCard.vue` | Replace hex |
| `src/components/OutfitDisplay.vue` | Replace hex (if any) |
| `server.js` | Owner filtering on GET; accept owner on POST/PUT; share endpoints; unshare-on-delete logic |
| `public/data/clothes.json` | Add `"owner": "her"` to all existing items |
| `public/data/outfits.json` | Add `"owner": "her"` to all existing outfits |
| `public/data/attributes.json` | Add `style` attribute |

---

## Out of Scope

- No user authentication or password protection on profiles.
- No per-profile worn-photos filtering (all photos remain shared).
- No profile-specific occasion lists — both profiles share the same occasion/season/vibe attributes.
