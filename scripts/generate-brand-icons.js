/**
 * Generate SkinBuddy Studio app icons.
 *
 * Usage: node scripts/generate-brand-icons.js
 *
 * 造型：从 Electron 官方默认图标（build/icon-source.png，1024）中提取
 * 浅白轨道线与电子点，置于深炭灰微渐变（#2B2F36 → #3A3F47）
 * squircle 底（圆角≈22%），图形居中占外框约 70%，不重绘图形。
 * 颜色与 src/shared/config/brand.ts 同步维护。
 *
 * .ico / .icns conversion is not available in this environment — see CHANGES.md.
 */
const path = require('path')
const fs = require('fs')
const sharp = require('sharp')

const REPO_ROOT = path.join(__dirname, '..')
const SOURCE = path.join(REPO_ROOT, 'build/icon-source.png')

// Keep in sync with src/shared/config/brand.ts
const ICON_BG_FROM = '#2B2F36'
const ICON_BG_TO = '#3A3F47'

const SIZE = 1024
const RADIUS = Math.round(SIZE * 0.22)
const GLYPH_RATIO = 0.7
const GLYPH_COLOR = [207, 247, 255]

const TARGETS = [
  { file: 'src/renderer/assets/images/logo.png', size: 512 },
  { file: 'build/icon.png', size: 1024 },
  { file: 'build/logo.png', size: 512 },
  ...[16, 24, 32, 48, 64, 128, 256, 512, 1024].map((size) => ({ file: `build/icons/${size}x${size}.png`, size }))
]

function bgSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${ICON_BG_FROM}"/><stop offset="1" stop-color="${ICON_BG_TO}"/>
  </linearGradient></defs>
  <rect width="${SIZE}" height="${SIZE}" rx="${RADIUS}" fill="url(#bg)"/>
</svg>`
}

/** 按亮度把浅色轨道线转成干净 alpha 遮罩，并裁到内容 bbox */
async function extractGlyph() {
  const { data, info } = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let left = info.width
  let top = info.height
  let right = -1
  let bottom = -1
  const alpha = Buffer.alloc(info.width * info.height)
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const a = data[i + 3] / 255
    const L = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
    // 只保留明显亮于深底的轨道线像素，避免原深色圆形底的细微渐变残留成浅色圆环
    const cov = Math.min(1, Math.max(0, (L - 100) / 140))
    const value = Math.round(cov * a * 255)
    alpha[p] = value
    const x = p % info.width
    const y = Math.floor(p / info.width)
    if (value > 2) {
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  const rgba = Buffer.alloc(alpha.length * 4)
  for (let p = 0; p < alpha.length; p++) {
    rgba[p * 4] = GLYPH_COLOR[0]
    rgba[p * 4 + 1] = GLYPH_COLOR[1]
    rgba[p * 4 + 2] = GLYPH_COLOR[2]
    rgba[p * 4 + 3] = alpha[p]
  }
  const bbox = { left, top, width: right - left + 1, height: bottom - top + 1 }
  const mask = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } })
    .extract(bbox)
    .png()
    .toBuffer()
  console.log(`glyph bbox ${bbox.width}x${bbox.height}`)
  return mask
}

async function main() {
  const glyph = await extractGlyph()
  const meta = await sharp(SOURCE).metadata()
  console.log(`source ${meta.width}x${meta.height}, glyph ${GLYPH_RATIO * 100}% of frame`)

  for (const { file, size } of TARGETS) {
    const dest = path.join(REPO_ROOT, file)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    const glyphSize = Math.round(size * GLYPH_RATIO)
    const scaled = await sharp(glyph)
      .resize({ width: glyphSize, height: glyphSize, fit: 'inside', kernel: 'lanczos3' })
      .png()
      .toBuffer()
    const gm = await sharp(scaled).metadata()
    const composed = await sharp(Buffer.from(bgSvg(size)))
      .composite([
        { input: scaled, left: Math.round((size - gm.width) / 2), top: Math.round((size - gm.height) / 2) }
      ])
      .png()
      .toBuffer()
    fs.writeFileSync(dest, composed)
    console.log(`wrote ${file} (${size}x${size})`)
  }
  console.log('\nDone. build/icon.ico and build/icon.icns are NOT regenerated — convert them from build/icon.png when an ico/icns tool is available (打包图标待转换).')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
