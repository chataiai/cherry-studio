/**
 * Generate SkinBuddy Studio brand icons.
 *
 * Usage: node scripts/generate-brand-icons.js
 *
 * 方案：明亮蓝渐变 squircle 底（#1677FF → #4096FF，圆角≈22%）
 * + 中央白色「轨道线条」图形（三圈交叉椭圆，角度 30° / 90° / 150°，
 * 整体略呈竖向以贴近参照图比例），最大外接尺寸占外框 65%，
 * 线宽按「48px 下 2.5px」换算（2.5 × 1024 / 48 ≈ 53.33）。
 * 所有尺寸均由矢量按目标分辨率原生栅格化（不拉伸低分辨率位图），
 * 保证 48 / 64px 线条锐利。
 * 颜色与 src/shared/config/brand.ts 同步维护。
 *
 * .ico / .icns conversion is not available in this environment — see CHANGES.md.
 */
const path = require('path')
const fs = require('fs')
const sharp = require('sharp')

const REPO_ROOT = path.join(__dirname, '..')

// Keep in sync with src/shared/config/brand.ts
const ICON_BG_FROM = '#1677FF'
const ICON_BG_TO = '#4096FF'

const SIZE = 1024
const RADIUS = Math.round(SIZE * 0.22) // squircle corner radius ≈ 22% of side
const GLYPH_RATIO = 0.65 // 中央图形最大外接尺寸占外框约 65%

// 轨道椭圆参数（参照图比例：三圈交叉轨道，长宽比约 2.2:1，整体略高于宽）
const ORBIT_RX = 306
const ORBIT_RY = 141
// 线宽：48px 下 2.5px → 1024 画布下 2.5 × 1024 / 48 ≈ 53.33
const ORBIT_STROKE = (2.5 * SIZE) / 48
const ORBIT_ROTATIONS = [30, 90, 150]
// 中心圆点半径（约外框 2.5%，对应参照图中的原子核）
const CORE_RADIUS = 26

/** 生成指定像素尺寸的 SVG（宽高即目标尺寸，由 librsvg 原生栅格化，避免重采样） */
function iconSvg(size) {
  const orbits = ORBIT_ROTATIONS.map(
    (angle) =>
      `<ellipse cx="${SIZE / 2}" cy="${SIZE / 2}" rx="${ORBIT_RX}" ry="${ORBIT_RY}"` +
      ` transform="rotate(${angle} ${SIZE / 2} ${SIZE / 2})"/>`
  ).join('\n    ')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${SIZE} ${SIZE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${ICON_BG_FROM}"/>
      <stop offset="1" stop-color="${ICON_BG_TO}"/>
    </linearGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" rx="${RADIUS}" fill="url(#bg)"/>
  <g fill="none" stroke="#FFFFFF" stroke-width="${ORBIT_STROKE}">
    ${orbits}
  </g>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${CORE_RADIUS}" fill="#FFFFFF"/>
</svg>`
}

const TARGETS = [
  // Renderer logo (welcome page / about page / migration window)
  { file: 'src/renderer/assets/images/logo.png', size: 512 },
  // Dev window / packaging source icons
  { file: 'build/icon.png', size: 1024 },
  { file: 'build/logo.png', size: 512 },
  ...[16, 24, 32, 48, 64, 128, 256, 512, 1024].map((size) => ({ file: `build/icons/${size}x${size}.png`, size }))
]

/** 校验中央图形最大外接尺寸（含描边）是否约为外框的 65% */
function glyphMaxExtent() {
  return ORBIT_RX * 2 + ORBIT_STROKE
}

async function main() {
  const ratio = glyphMaxExtent() / SIZE
  console.log(
    `glyph max extent ${glyphMaxExtent().toFixed(1)}px ≈ ${(ratio * 100).toFixed(1)}% (target 65%), ` +
      `stroke ${ORBIT_STROKE.toFixed(2)}px @1024 = ${((ORBIT_STROKE * 48) / SIZE).toFixed(2)}px @48`
  )

  for (const { file, size } of TARGETS) {
    const dest = path.join(REPO_ROOT, file)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    // 每个尺寸都从矢量原生渲染到目标分辨率，不做位图缩放
    await sharp(Buffer.from(iconSvg(size)), { density: 72 }).png().toFile(dest)
    console.log(`wrote ${file} (${size}x${size})`)
  }
  console.log('\nDone. build/icon.ico and build/icon.icns are NOT regenerated — convert them from build/icon.png when an ico/icns tool is available (打包图标待转换).')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
