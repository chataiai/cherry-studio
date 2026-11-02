/**
 * Convert build/icon.png (1024×1024, SkinBuddy Studio squircle) → build/icon.ico
 * Multi-resolution ICO (16/24/32/48/64/128/256) using png-to-ico.
 *
 * png-to-ico is ESM; this wrapper runs in CJS via dynamic import.
 * Usage: node scripts/convert-png-to-ico.cjs
 */
const path = require('path')
const fs = require('fs')

async function main() {
  const { default: pngToIco } = await import('png-to-ico')
  const pngPath = path.join(__dirname, '..', 'build', 'icon.png')
  const icoPath = path.join(__dirname, '..', 'build', 'icon.ico')
  if (!fs.existsSync(pngPath)) {
    console.error('source missing:', pngPath)
    process.exit(1)
  }
  const pngBuffer = fs.readFileSync(pngPath)
  console.log(`source png: ${pngBuffer.length} bytes`)
  const icoBuffer = await pngToIco(pngBuffer)
  fs.writeFileSync(icoPath, icoBuffer)
  const stat = fs.statSync(icoPath)
  console.log(`wrote ${icoPath} (${stat.size} bytes)`)
  // verify ICO magic: 0x00 0x00 0x01 0x00 (type=1 means ICO, vs 2 means CUR)
  const head = Buffer.alloc(6)
  const fd = fs.openSync(icoPath, 'r')
  fs.readSync(fd, head, 0, 6, 0)
  fs.closeSync(fd)
  const valid = head[0] === 0 && head[1] === 0 && head[2] === 1 && head[3] === 0
  const count = head.readUInt16LE(4)
  console.log(`ico magic: ${head.slice(0,4).toString('hex')} (${valid ? 'OK' : 'INVALID — abort packaging'}), entries: ${count}`)
  if (!valid) process.exit(2)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
