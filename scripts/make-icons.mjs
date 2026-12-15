// Renders the app icon set from one design (a lime dumbbell on near-black).
// Run: node scripts/make-icons.mjs   then   npx capacitor-assets generate --android
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

const BG = '#0d0e11'
const LIME = '#c6f432'

// 64-unit dumbbell centred on (32,32); `scale` shrinks or grows it around the centre.
const bell = (scale, stroke = 6) => `
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)" fill="none" stroke="${LIME}" stroke-width="${stroke}" stroke-linecap="round">
    <path d="M14 26v12M20 21v22M44 21v22M50 26v12M20 32h24"/>
  </g>`

const svg = (inner, bg = BG, size = 64) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : ''}${inner}</svg>`)

async function png(buf, size, out) {
  await sharp(buf, { density: 384 }).resize(size, size).png().toFile(out)
  console.log('wrote', out)
}

await mkdir('assets', { recursive: true })
await mkdir('public/icons', { recursive: true })

// Android adaptive icon: foreground must sit inside the central 66% safe zone.
await png(svg(bell(0.85, 7), null), 1024, 'assets/icon-foreground.png')
await png(svg('', BG), 1024, 'assets/icon-background.png')
await png(svg(bell(1.1, 6)), 1024, 'assets/icon-only.png')

// Splash: icon centred on the dark background.
const splash = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2732 2732"><rect width="2732" height="2732" fill="${BG}"/><g transform="translate(1086 1086) scale(9.5)">${bell(1, 6)}</g></svg>`)
await png(splash, 2732, 'assets/splash.png')
await png(splash, 2732, 'assets/splash-dark.png')

// PWA icons. The maskable one keeps the artwork inside the safe zone.
await png(svg(bell(1.1, 6)), 192, 'public/icons/icon-192.png')
await png(svg(bell(1.1, 6)), 512, 'public/icons/icon-512.png')
await png(svg(bell(0.85, 7)), 512, 'public/icons/icon-maskable-512.png')
