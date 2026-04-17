import express from 'express'
import multer from 'multer'
import cors from 'cors'
import { readFileSync, writeFileSync, existsSync, unlinkSync, mkdirSync } from 'fs'
import { join, dirname, extname } from 'path'
import { fileURLToPath } from 'url'

// Resolve base directory:
//   - Packaged exe → folder containing the .exe
//   - Dev ESM mode → folder containing server.js
const SCRIPT_DIR = (function () {
  // pkg sets process.pkg when running inside a compiled exe
  if (typeof process !== 'undefined' && process.pkg) return dirname(process.execPath)
  try { return dirname(fileURLToPath(import.meta.url)) } catch { /* bundled CJS */ }
  return typeof __dirname !== 'undefined' ? __dirname : process.cwd()
})()

const PUBLIC  = join(SCRIPT_DIR, 'public')
const DATA    = join(PUBLIC, 'data')
const IMAGES  = join(PUBLIC, 'images')
const WORN    = join(IMAGES, 'worn')

// Ensure worn-photos directory exists
mkdirSync(WORN, { recursive: true })

const app = express()
app.use(cors())
app.use(express.json())

// ── Image upload storage ────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: IMAGES,
  filename: (_, file, cb) => {
    const ext = extname(file.originalname).toLowerCase()
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`)
  },
})
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } })

// Separate storage for worn photos (saved into /images/worn/)
const wornStorage = multer.diskStorage({
  destination: WORN,
  filename: (_, file, cb) => {
    const ext = extname(file.originalname).toLowerCase() || '.jpg'
    cb(null, `worn_${Date.now()}${ext}`)
  },
})
const uploadWorn = multer({ wornStorage, storage: wornStorage, limits: { fileSize: 20 * 1024 * 1024 } })

// ── JSON helpers ────────────────────────────────────────────────────────────
function readJSON(file)       { return JSON.parse(readFileSync(join(DATA, file), 'utf-8')) }
function writeJSON(file, obj) { writeFileSync(join(DATA, file), JSON.stringify(obj, null, 2), 'utf-8') }
function deleteImage(url) {
  if (!url || url.includes('placeholder')) return
  const p = join(PUBLIC, url)
  if (existsSync(p)) unlinkSync(p)
}

// ── Owner filter helper ──────────────────────────────────────────────────────
function filterByOwner(items, owner) {
  if (!owner) return items
  return items.filter(i => (i.owner || 'her') === owner || (i.owner || 'her') === 'both')
}

// ── CLOTHES ─────────────────────────────────────────────────────────────────
app.get('/api/clothes', (req, res) => {
  const items = readJSON('clothes.json').items
  res.json(filterByOwner(items, req.query.owner))
})

app.post('/api/clothes', upload.single('image'), (req, res) => {
  const db = readJSON('clothes.json')
  const { label, type, occasion, season, vibe, owner } = req.body
  const VALID_OWNERS = ['her', 'him', 'both']
  const safeOwner = VALID_OWNERS.includes(owner) ? owner : 'her'
  const image = req.file ? `/images/${req.file.filename}` : '/images/placeholder.svg'
  const id = `${type}_${Date.now()}`
  const item = { id, type, label, image, owner: safeOwner, attributes: { occasion, season, vibe } }
  db.items.push(item)
  writeJSON('clothes.json', db)
  res.json(item)
})

app.put('/api/clothes/:id', upload.single('image'), (req, res) => {
  const db = readJSON('clothes.json')
  const idx = db.items.findIndex(i => i.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Not found' })
  const { label, type, occasion, season, vibe, owner } = req.body
  const VALID_OWNERS = ['her', 'him', 'both']
  const safeOwner = VALID_OWNERS.includes(owner) ? owner : 'her'
  const item = db.items[idx]
  if (req.file) { deleteImage(item.image); item.image = `/images/${req.file.filename}` }
  item.label = label
  item.type  = type
  item.attributes = { occasion, season, vibe }
  if (owner) item.owner = safeOwner
  writeJSON('clothes.json', db)
  res.json(item)
})

app.delete('/api/clothes/:id', (req, res) => {
  const db = readJSON('clothes.json')
  const idx = db.items.findIndex(i => i.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Not found' })
  const item = db.items[idx]
  const { callerProfile, force } = req.body || {}
  if (item.owner === 'both' && !force) {
    // Unshare: set owner to the other profile
    const VALID = ['her', 'him']
    if (!VALID.includes(callerProfile)) {
      return res.status(400).json({ error: 'callerProfile required for shared items' })
    }
    item.owner = callerProfile === 'her' ? 'him' : 'her'
    writeJSON('clothes.json', db)
    return res.json({ ok: true, unshared: true })
  }
  db.items.splice(idx, 1)
  deleteImage(item.image)
  writeJSON('clothes.json', db)
  res.json({ ok: true })
})

// ── OUTFITS ──────────────────────────────────────────────────────────────────
app.get('/api/outfits', (req, res) => {
  const outfits = readJSON('outfits.json').outfits
  res.json(filterByOwner(outfits, req.query.owner))
})

app.post('/api/outfits', upload.single('image'), (req, res) => {
  const db = readJSON('outfits.json')
  const { label, mode, pieces, occasion, season, vibe, description, feeling, owner, style } = req.body
  const VALID_OWNERS = ['her', 'him', 'both']
  const safeOwner = VALID_OWNERS.includes(owner) ? owner : 'her'
  const image = req.file ? `/images/${req.file.filename}` : '/images/placeholder.svg'
  const id = `outfit_${mode}_${Date.now()}`
  const outfit = {
    id, mode, label,
    owner: safeOwner,
    ...(mode === 'outfit' ? { image } : { pieces: JSON.parse(pieces || '[]') }),
    attributes: { occasion, season, vibe },
    description: description || '',
    feeling:     feeling     || '',
  }
  // Add style only for single-owner him items
  if (style && safeOwner === 'him') outfit.style = style
  db.outfits.push(outfit)
  writeJSON('outfits.json', db)
  res.json(outfit)
})

app.put('/api/outfits/:id', upload.single('image'), (req, res) => {
  const db = readJSON('outfits.json')
  const idx = db.outfits.findIndex(o => o.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Not found' })
  const { label, mode, pieces, occasion, season, vibe, description, feeling, owner, style } = req.body
  const VALID_OWNERS = ['her', 'him', 'both']
  const safeOwner = VALID_OWNERS.includes(owner) ? owner : 'her'
  const outfit = db.outfits[idx]
  if (req.file) { deleteImage(outfit.image); outfit.image = `/images/${req.file.filename}` }
  outfit.label = label
  outfit.mode  = mode
  if (mode === 'pieces') { outfit.pieces = JSON.parse(pieces || '[]'); delete outfit.image }
  else if (req.file)     { outfit.image = `/images/${req.file.filename}` }
  outfit.attributes  = { occasion, season, vibe }
  outfit.description = description || ''
  outfit.feeling     = feeling     || ''
  if (owner) outfit.owner = safeOwner
  // Strip style if shared
  if (safeOwner === 'both') {
    delete outfit.style
  } else if (style && safeOwner === 'him') {
    outfit.style = style
  }
  writeJSON('outfits.json', db)
  res.json(outfit)
})

app.delete('/api/outfits/:id', (req, res) => {
  const db = readJSON('outfits.json')
  const idx = db.outfits.findIndex(o => o.id === req.params.id)
  if (idx === -1) return res.status(404).json({ error: 'Not found' })
  const outfit = db.outfits[idx]
  const { callerProfile, force } = req.body || {}
  if (outfit.owner === 'both' && !force) {
    const VALID = ['her', 'him']
    if (!VALID.includes(callerProfile)) {
      return res.status(400).json({ error: 'callerProfile required for shared items' })
    }
    outfit.owner = callerProfile === 'her' ? 'him' : 'her'
    writeJSON('outfits.json', db)
    return res.json({ ok: true, unshared: true })
  }
  db.outfits.splice(idx, 1)
  deleteImage(outfit.image)
  writeJSON('outfits.json', db)
  res.json({ ok: true })
})

// ── WORN PHOTOS ──────────────────────────────────────────────────────────────
app.get('/api/worn-photos', (_, res) => {
  res.json(readJSON('worn-photos.json').photos)
})

app.post('/api/worn-photos', uploadWorn.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No photo uploaded' })
  const { outfitId, outfitLabel, outfitMode } = req.body
  const db = readJSON('worn-photos.json')
  const entry = {
    id:          `worn_${Date.now()}`,
    outfitId:    outfitId    || null,
    outfitLabel: outfitLabel || null,
    outfitMode:  outfitMode  || null,
    image:       `/images/worn/${req.file.filename}`,
    date:        new Date().toISOString(),
  }
  db.photos.push(entry)
  writeJSON('worn-photos.json', db)
  res.json(entry)
})

// ── Share endpoints ──────────────────────────────────────────────────────────
app.put('/api/clothes/:id/share', (req, res) => {
  const db = readJSON('clothes.json')
  const item = db.items.find(i => i.id === req.params.id)
  if (!item) return res.status(404).json({ error: 'Not found' })
  item.owner = 'both'
  writeJSON('clothes.json', db)
  res.json(item)
})

app.put('/api/outfits/:id/share', (req, res) => {
  const db = readJSON('outfits.json')
  const outfit = db.outfits.find(o => o.id === req.params.id)
  if (!outfit) return res.status(404).json({ error: 'Not found' })
  outfit.owner = 'both'
  delete outfit.style   // strip style when sharing
  writeJSON('outfits.json', db)
  res.json(outfit)
})

// ── Static serving ───────────────────────────────────────────────────────────
// Always serve uploaded images
app.use('/images', express.static(IMAGES))
// Serve data files (read-only via static, writes go through API)
app.use('/data', express.static(DATA))

// In production (or packaged exe) also serve the built frontend
if (process.env.NODE_ENV === 'production' || process.pkg) {
  const DIST = join(SCRIPT_DIR, 'dist')
  app.use(express.static(DIST))
  app.get('*', (_, res) => res.sendFile(join(DIST, 'index.html')))
}

const PORT = process.env.PORT || 3001
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✨ CardPicker server running on http://0.0.0.0:${PORT}`)
})
