/**
 * Build script: bundles server.js into a single CJS file with esbuild,
 * then compiles it into a standalone .exe with pkg.
 *
 * Usage: node scripts/build-exe.mjs
 */

import { execSync } from 'child_process'
import { cpSync, mkdirSync, rmSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const RELEASE = join(ROOT, 'release')

console.log('🔨 Step 1/4 — Building Vue frontend...')
execSync('npm run build', { cwd: ROOT, stdio: 'inherit' })

console.log('📦 Step 2/4 — Bundling server with esbuild...')
execSync(
  [
    'npx esbuild server.js',
    '--bundle',
    '--platform=node',
    '--target=node18',
    '--format=cjs',
    '--outfile=build/server.cjs',
    // Mark nothing as external — bundle everything into the file
  ].join(' '),
  { cwd: ROOT, stdio: 'inherit' },
)

console.log('⚙️  Step 3/4 — Compiling .exe with pkg...')
execSync(
  [
    'npx pkg build/server.cjs',
    '--target node18-win-x64',
    '--output release/CardPicker.exe',
  ].join(' '),
  { cwd: ROOT, stdio: 'inherit' },
)

console.log('📂 Step 4/4 — Copying runtime assets...')

// Copy dist/ (built frontend)
const distSrc = join(ROOT, 'dist')
const distDst = join(RELEASE, 'dist')
if (existsSync(distDst)) rmSync(distDst, { recursive: true })
cpSync(distSrc, distDst, { recursive: true })

// Copy public/ (data + images)
const pubSrc = join(ROOT, 'public')
const pubDst = join(RELEASE, 'public')
if (existsSync(pubDst)) rmSync(pubDst, { recursive: true })
cpSync(pubSrc, pubDst, { recursive: true })

console.log('')
console.log('✅ Done! Your distributable package is in the release/ folder:')
console.log('   release/')
console.log('   ├── CardPicker.exe    ← double-click to start')
console.log('   ├── dist/             ← built frontend')
console.log('   └── public/           ← data & images')
console.log('')
console.log('To distribute: copy the entire release/ folder to any Windows PC.')
console.log('Run CardPicker.exe and open http://localhost:3001 in a browser.')
