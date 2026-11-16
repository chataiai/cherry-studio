import crypto from 'node:crypto'
/**
 * v1.3 T3 · 产品目录静态构建器（不部署）
 *
 * 用法：
 *   node scripts/catalog/build-catalog.mjs [--archive <tsv>] [--schemes <json>]
 *        [--name-map <tsv>] [--out <dir>] [--check]
 *
 * 默认：
 *   --archive  data/product-archive/sample.tsv
 *   --schemes  data/product-archive/schemes/scheme-lib.seed.json
 *   --name-map data/product-archive/name-map.seed.tsv
 *   --out      build/catalog
 *
 * 零依赖：仅用 node:fs / node:path / node:crypto / node:vm。
 * 不复制 sb-* 逻辑——通过 node:vm 加载真实 lib 取码表、命名解析、方案匹配。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '../..')

/* ---------- CLI ---------- */
const args = process.argv.slice(2)
function getArg(name, def) {
  const i = args.indexOf(name)
  return i >= 0 && args[i + 1] ? args[i + 1] : def
}
const CHECK = args.includes('--check')
const ARCHIVE = path.resolve(ROOT, getArg('--archive', 'data/product-archive/sample.tsv'))
const SCHEMES = path.resolve(ROOT, getArg('--schemes', 'data/product-archive/schemes/scheme-lib.seed.json'))
const NAMEMAP = path.resolve(ROOT, getArg('--name-map', 'data/product-archive/name-map.seed.tsv'))
const OUT = path.resolve(ROOT, getArg('--out', 'build/catalog'))
const TPL_DIR = path.join(__dirname, 'templates')
/* 图片一期约定目录（白底图/海报图），构建时自动创建 */
const IMAGE_DIR = path.join(ROOT, 'data/product-archive/images')

/* ---------- 工具 ---------- */
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex')
}
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
function parseTsv(text) {
  /* 去 BOM、按行切、按 \t 切；不处理引号转义（模板无引号字段） */
  const lines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .split('\n')
  return lines.filter(Boolean).map(function (l) {
    return l.split('\t')
  })
}
function loadLib(relPath, sandboxKey) {
  const code = fs.readFileSync(path.join(ROOT, relPath), 'utf8')
  const ctx = {}
  vm.createContext(ctx)
  ctx.window = ctx
  vm.runInContext(code, ctx, { filename: relPath })
  return ctx[sandboxKey]
}

/* ---------- 加载 sb-* libs（不复制） ---------- */
const SbCode = loadLib('resources/tools/sb-code-registry.js', 'SbCode')
const SbName = loadLib('resources/tools/sb-name-map.js', 'SbName')
const SbScheme = loadLib('resources/tools/sb-scheme-lib.js', 'SbScheme')

if (!SbCode || !SbCode.get) fatal('sb-code-registry.js 加载失败：SbCode.get 不可用')
if (!SbName || !SbName.resolve) fatal('sb-name-map.js 加载失败：SbName.resolve 不可用')
if (!SbScheme || !SbScheme.matchForCodes) fatal('sb-scheme-lib.js 加载失败：SbScheme.matchForCodes 不可用')

/* ---------- 读取数据源 ---------- */
const archiveBuf = fs.readFileSync(ARCHIVE)
const schemesBuf = fs.readFileSync(SCHEMES)
const nameMapBuf = fs.readFileSync(NAMEMAP)
const fieldMap = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/product-archive/field-map.json'), 'utf8'))

const sourceSha256 = {
  archive: sha256(archiveBuf),
  schemes: sha256(schemesBuf)
}

/* 载入命名对照种子（SbName.load 接收 TSV 原文） */
SbName.load(nameMapBuf.toString('utf8'))

/* 载入方案库种子 */
const schemeSeed = JSON.parse(schemesBuf.toString('utf8'))
SbScheme.load(schemeSeed)

/* ---------- 解析产品档案 TSV ---------- */
const rows = parseTsv(archiveBuf.toString('utf8'))
if (rows.length < 2) fatal('产品档案 TSV 至少需表头 + 1 行数据')

const columns = fieldMap.columns
/* 校验表头与 field-map 一致 */
const header = rows[0]
columns.forEach(function (c) {
  if (header[c.index] !== c.header) {
    fatal('表头第 ' + (c.index + 1) + ' 列应为「' + c.header + '」，实际为「' + (header[c.index] || '') + '」')
  }
})

const products = []
const SEALED = { SO: true, NJ: true, JZ: true, KZ: true }
for (let i = 1; i < rows.length; i++) {
  const r = rows[i]
  const p = {}
  columns.forEach(function (c) {
    p[c.key] = (r[c.index] || '').trim()
  })
  if (!p.sku) fatal('第 ' + (i + 1) + ' 行 sku 为空')
  if (!p.name) fatal('第 ' + (i + 1) + ' 行 name 为空')
  /* effCode 校验：必须注册且非封存 */
  if (p.effCode) {
    const info = SbCode.get(p.effCode)
    if (!info) fatal('第 ' + (i + 1) + ' 行 effCode "' + p.effCode + '" 未注册')
    if (info.status === '封存' || SEALED[p.effCode])
      fatal('第 ' + (i + 1) + ' 行 effCode "' + p.effCode + '" 为封存码，禁用')
  }
  products.push(p)
}

/* ---------- 模板 ---------- */
const detailTpl = fs.readFileSync(path.join(TPL_DIR, 'detail.html'), 'utf8')
const indexTpl = fs.readFileSync(path.join(TPL_DIR, 'index.html'), 'utf8')

/* ---------- 方案模块渲染（0–2 个） ---------- */
function renderSchemeModule(product) {
  if (!product.effCode) return ''
  const matched = SbScheme.matchForCodes([product.effCode])
  if (!matched.length) return ''
  /* 取前 2 个（按 effectCodes 命中数降序，再按 faId） */
  const ranked = matched
    .slice()
    .sort(function (a, b) {
      const na = (a.effectCodes || []).filter(function (c) {
        return c === product.effCode
      }).length
      const nb = (b.effectCodes || []).filter(function (c) {
        return c === product.effCode
      }).length
      if (nb !== na) return nb - na
      return (a.faId || '').localeCompare(b.faId || '')
    })
    .slice(0, 2)

  let html = '<div class="scheme-block"><h2>搭配方案</h2>'
  ranked.forEach(function (s) {
    html += '<div class="scheme-card">'
    html += '<span class="fa-id">' + esc(s.faId) + '</span>'
    html += '<h3>' + esc(s.name) + '</h3>'
    html += '<div class="skin-type">适用：' + esc(s.skinType) + '</div>'

    /* 早晚流程 */
    const am = s.amFlow || [],
      pm = s.pmFlow || []
    html += '<h4>早晚流程</h4>'
    html += '<div style="display:flex;gap:16px;flex-wrap:wrap">'
    html += '<div style="flex:1;min-width:200px"><b>早间</b><ol>'
    am.forEach(function (t) {
      html += flowLi(t)
    })
    html += '</ol></div>'
    html += '<div style="flex:1;min-width:200px"><b>晚间</b><ol>'
    pm.forEach(function (t) {
      html += flowLi(t)
    })
    html += '</ol></div>'
    html += '</div>'
    if (s.boost) html += '<div style="margin-top:8px;font-size:13px"><b>周期加强：</b>' + esc(s.boost) + '</div>'

    /* 核心单品：本产品 */
    html += '<h4>核心单品</h4>'
    html += '<div class="core-item"><b>' + esc(product.sku) + '</b> · ' + esc(product.name) + '</div>'

    /* 配品逻辑 */
    if (s.pairLogic && s.pairLogic.length) {
      html += '<h4>配品逻辑</h4>'
      html += '<ul class="pair-logic">'
      s.pairLogic.forEach(function (l) {
        html += '<li>' + esc(l) + '</li>'
      })
      html += '</ul>'
    }
    html += '</div>'
  })
  html += '</div>'
  return html
}

function flowLi(text) {
  const r = SbName.resolve(text)
  const skuTag =
    r && !r.unresolved && r.sku
      ? ' <span class="sku-tag">→ ' + esc(r.sku) + '</span>'
      : ' <span class="sku-tag">（未匹配 SKU）</span>'
  return '<li>' + esc(text) + skuTag + '</li>'
}

/* ---------- 渲染单页 ---------- */
function renderDetail(p) {
  const schemeHtml = renderSchemeModule(p)
  let imageHtml
  if (p.image) {
    imageHtml = '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '">'
  } else {
    imageHtml = '<span>暂无图片</span>'
  }
  return detailTpl
    .replace('{{sku}}', esc(p.sku))
    .replace('{{name}}', esc(p.name))
    .replace('{{claims}}', esc(p.claims))
    .replace('{{incis}}', esc(p.incis))
    .replace('{{concerns}}', esc(p.concerns))
    .replace('{{category}}', esc(p.category))
    .replace('{{spec}}', esc(p.spec))
    .replace('{{image}}', imageHtml)
    .replace('{{scheme}}', schemeHtml)
}

function renderIndex(list) {
  const items = list
    .map(function (p) {
      return (
        '<a class="card" href="' +
        esc(p.sku) +
        '.html">' +
        '<div class="sku">' +
        esc(p.sku) +
        '</div>' +
        '<div class="name">' +
        esc(p.name) +
        '</div>' +
        '<div class="cat">' +
        esc(p.category) +
        '</div>' +
        '</a>'
      )
    })
    .join('')
  return indexTpl.replace('{{count}}', list.length).replace('{{items}}', items)
}

/* ---------- 禁出字段校验 ---------- */
const FORBIDDEN = ['priceSupply', 'factory', 'recordNo', 'remark']
function checkForbidden(html, sku) {
  FORBIDDEN.forEach(function (f) {
    if (html.indexOf(f) >= 0) fatal('页面 ' + sku + ' 含禁出字段：' + f)
  })
  if (html.indexOf('供货价') >= 0) fatal('页面 ' + sku + ' 含「供货价」字样')
  if (html.indexOf('备案编号') >= 0) fatal('页面 ' + sku + ' 含「备案编号」字样')
}

/* ---------- check 模式 ---------- */
if (CHECK) {
  const manifestPath = path.join(OUT, 'build-manifest.json')
  if (!fs.existsSync(manifestPath)) fatal('check 失败：build-manifest.json 不存在，请先构建')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  let failed = false
  if (manifest.sourceSha256.archive !== sourceSha256.archive) {
    console.error('check 失败：archive 源 sha256 不一致（源已变更）')
    failed = true
  }
  if (manifest.sourceSha256.schemes !== sourceSha256.schemes) {
    console.error('check 失败：schemes 源 sha256 不一致（源已变更）')
    failed = true
  }
  const pages = manifest.pages || []
  pages.forEach(function (pg) {
    const pagePath = path.join(OUT, pg.sku + '.html')
    if (!fs.existsSync(pagePath)) {
      console.error('check 失败：页面 ' + pg.sku + '.html 不存在（产物缺失，需重建）')
      failed = true
      return
    }
    const onDisk = sha256(fs.readFileSync(pagePath))
    if (onDisk !== pg.sha256) {
      console.error('check 失败：页面 ' + pg.sku + ' sha256 不一致（产物被改或源码已改未重建）')
      failed = true
    }
  })
  if (failed) process.exit(1)
  console.log('check 通过：' + pages.length + ' 页 + 2 份源 sha256 全部一致')
  process.exit(0)
}

/* ---------- 构建 ---------- */
fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
/* 首次构建自动创建图片目录，避免手工建目录后图片无处放 */
fs.mkdirSync(IMAGE_DIR, { recursive: true })

const pageEntries = []
products.forEach(function (p) {
  const html = renderDetail(p)
  if (html.indexOf('noindex,nofollow') < 0) fatal('页面 ' + p.sku + ' 缺少 noindex,nofollow')
  checkForbidden(html, p.sku)
  fs.writeFileSync(path.join(OUT, p.sku + '.html'), html, 'utf8')
  pageEntries.push({ sku: p.sku, sha256: sha256(Buffer.from(html, 'utf8')) })
})

const indexHtml = renderIndex(products)
if (indexHtml.indexOf('noindex,nofollow') < 0) fatal('index.html 缺少 noindex,nofollow')
fs.writeFileSync(path.join(OUT, 'index.html'), indexHtml, 'utf8')

const manifest = {
  v: 1,
  builtAt: new Date().toISOString(),
  sourceSha256: sourceSha256,
  sources: {
    archive: path.relative(ROOT, ARCHIVE),
    schemes: path.relative(ROOT, SCHEMES)
  },
  pageCount: products.length,
  pages: pageEntries
}
fs.writeFileSync(path.join(OUT, 'build-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8')

console.log('构建完成：' + products.length + ' 页 + index.html + build-manifest.json → ' + path.relative(ROOT, OUT))
console.log('  源 sha256 archive: ' + sourceSha256.archive.slice(0, 16) + '…')
console.log('  源 sha256 schemes: ' + sourceSha256.schemes.slice(0, 16) + '…')
console.log('  noindex 100% · 禁出字段 0 命中')
console.log('  图片目录已确保存在：' + path.relative(ROOT, IMAGE_DIR) + path.sep)

function fatal(msg) {
  console.error('FATAL: ' + msg)
  process.exit(1)
}
