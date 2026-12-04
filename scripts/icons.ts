import sharp from 'sharp'

const OUT = 'public'
const GOLD = '#e8b04b'
const BG = '#0d0f14'

function svg(size: number, maskable: boolean): string {
  const pad = maskable ? size * 0.22 : size * 0.1
  const inner = size - pad * 2
  const r = inner / 2
  const cx = size / 2
  const cy = size / 2
  const ringOuter = r * 0.96
  const ringInner = r * 0.74
  const bars = [0.52, 0.82, 1, 0.7, 0.45]
  const barW = inner * 0.062
  const gap = barW * 2
  const total = (bars.length - 1) * gap
  const startX = cx - total / 2
  const maxH = r * 0.42
  const barEls = bars
    .map((h, i) => {
      const bh = maxH * h
      const x = startX + i * gap - barW / 2
      const y = cy - bh / 2
      return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${barW.toFixed(2)}" height="${bh.toFixed(2)}" rx="${(barW / 2).toFixed(2)}" fill="${GOLD}"/>`
    })
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${BG}"/>
  <circle cx="${cx}" cy="${cy}" r="${ringOuter.toFixed(2)}" fill="${GOLD}"/>
  <circle cx="${cx}" cy="${cy}" r="${ringInner.toFixed(2)}" fill="${BG}"/>
  ${barEls}
</svg>`
}

const targets: Array<[string, number, boolean]> = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, true],
]

for (const [name, size, maskable] of targets) {
  await sharp(Buffer.from(svg(size, maskable))).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}`)
  console.log(`wrote ${OUT}/${name}`)
}

await sharp(Buffer.from(svg(64, false))).png().toFile('public/favicon.png')
console.log('wrote public/favicon.png')
