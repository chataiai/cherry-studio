/*!
 * SkinBuddy Studio · 产品编号 / 功效码注册表
 * 全系统单一数据源：产品看板 · 配方研发工作台 · 打样工单
 * 纯浏览器脚本：无第三方依赖、无网络请求、数据仅存本机 localStorage。
 */
(function (global) {
  'use strict';

  var REG_KEY = 'sb_eff_registry_v1';
  var MIGRATED_KEY = 'sb_eff_registry_v1_migrated';
  var LEGACY_KEY = 'sb_fw_effect_codes_v1';
  var DEFAULT_BRAND = 'CHR';

  /* 种子（用户拍板，一字不改）。legacy=true 为存量编码：永不复用、永不改指。
     v1.3：在用 12 码 / 封存 4 码。SO 由「在用」改判「封存」，舒缓由 SW 承接。 */
  var SEED = [
    { code: 'WH', cn: '美白', en: 'whitening', status: '在用', cls: '祛斑美白类', legacy: false, note: '' },
    { code: 'DS', cn: '祛斑', en: 'dark spot', status: '在用', cls: '祛斑美白类', legacy: false, note: '' },
    { code: 'AC', cn: '祛痘', en: 'acne', status: '在用', cls: '祛痘', legacy: false, note: '' },
    { code: 'RP', cn: '修护', en: 'repair', status: '在用', cls: '修护', legacy: false, note: '' },
    { code: 'HY', cn: '保湿', en: 'hydrating', status: '在用', cls: '保湿', legacy: false, note: '' },
    { code: 'OC', cn: '控油', en: 'oil control', status: '在用', cls: '控油', legacy: false, note: '' },
    { code: 'SU', cn: '防晒', en: 'sunscreen', status: '在用', cls: '防晒', legacy: false, note: '' },
    { code: 'CL', cn: '清洁', en: 'cleansing', status: '在用', cls: '清洁', legacy: false, note: '' },
    { code: 'EX', cn: '去角质', en: 'exfoliating', status: '在用', cls: '去角质', legacy: false, note: '' },
    { code: 'SW', cn: '舒缓', en: 'soothing', status: '在用', cls: '舒缓', legacy: false, note: 'v1.3 新增，承接原 SO' },
    { code: 'FI', cn: '紧致', en: 'firming', status: '在用', cls: '紧致', legacy: false, note: 'v1.3 新增' },
    { code: 'AW', cn: '抗皱', en: 'anti-wrinkle', status: '在用', cls: '抗皱', legacy: false, note: 'v1.3 新增' },
    { code: 'SO', cn: '舒缓', en: 'soothe', status: '封存', cls: '舒缓', legacy: true, note: '存量编码，新行禁用' },
    { code: 'NJ', cn: '净颜', en: '', status: '封存', cls: '', legacy: true, note: '存量编码，永不复用、永不改指；净颜由 CL+AC 覆盖' },
    { code: 'JZ', cn: '紧致', en: '', status: '封存', cls: '紧致', legacy: true, note: '存量编码，永不复用、永不改指' },
    { code: 'KZ', cn: '抗皱', en: '', status: '封存', cls: '抗皱', legacy: true, note: '存量编码，永不复用、永不改指' }
  ];

  /* ---------- 本机存储（不可用时退化为内存，避免工具白屏） ---------- */
  var mem = {};
  function lsGet(k) {
    try { return global.localStorage.getItem(k); } catch (e) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }
  }
  function lsSet(k, v) {
    try { global.localStorage.setItem(k, v); } catch (e) { mem[k] = v; }
  }

  function normalizeCode(s) { return String(s == null ? '' : s).trim().toUpperCase(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 注册表读取（种子 + 本机扩展；种子不可被覆盖） ---------- */
  var cache = null;

  function readExtras() {
    var raw = lsGet(REG_KEY);
    if (!raw) return [];
    var obj;
    try { obj = JSON.parse(raw); } catch (e) { return []; }
    var items = obj && Array.isArray(obj.items) ? obj.items : [];
    var seeds = {};
    SEED.forEach(function (s) { seeds[s.code] = true; });
    var out = [];
    var codes = {};
    var cns = {};
    /* 码值占用全部种子；中文名只由「在用」种子占用（口径：SW/FI/AW 可与封存 SO/JZ/KZ 同名） */
    SEED.forEach(function (s) { codes[s.code] = true; if (s.status === '在用') cns[s.cn] = true; });
    items.forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var code = normalizeCode(it.code);
      var cn = String(it.cn || '').trim();
      if (!/^[A-Z]{2}$/.test(code) || !cn) return;
      if (seeds[code] || codes[code] || cns[cn]) return; /* 种子优先，一码一功效 */
      codes[code] = true; cns[cn] = true;
      out.push({
        code: code, cn: cn, en: String(it.en || '').trim(), status: it.status === '封存' ? '封存' : '在用',
        cls: String(it.cls || '').trim(), legacy: false, note: String(it.note || '').trim()
      });
    });
    return out;
  }

  function migrateLegacy() {
    if (lsGet(MIGRATED_KEY) === '1') return;
    var raw = lsGet(LEGACY_KEY);
    lsSet(MIGRATED_KEY, '1');
    if (!raw) return;
    var obj;
    try { obj = JSON.parse(raw); } catch (e) { return; }
    var pairs = [];
    if (Array.isArray(obj)) {
      obj.forEach(function (it) {
        if (it && typeof it === 'object') pairs.push({ cn: it.cn || it.name || it.label, code: it.code || it.key });
      });
    } else if (obj && typeof obj === 'object') {
      Object.keys(obj).forEach(function (k) { pairs.push({ cn: k, code: obj[k] }); });
    }
    if (!pairs.length) return;
    var extras = readExtras();
    var codes = {}, cns = {};
    SEED.concat(extras).forEach(function (it) { codes[it.code] = true; cns[it.cn] = true; });
    var added = 0;
    pairs.forEach(function (p) {
      var code = normalizeCode(p.code);
      var cn = String(p.cn || '').trim();
      if (!/^[A-Z]{2}$/.test(code) || !cn || codes[code] || cns[cn]) return;
      codes[code] = true; cns[cn] = true;
      extras.push({ code: code, cn: cn, en: '', status: '在用', cls: '', legacy: false, note: '历史自定义' });
      added++;
    });
    if (added) {
      lsSet(REG_KEY, JSON.stringify({ v: 1, updatedAt: Date.now(), items: extras }));
      cache = null;
    }
  }

  function list() {
    if (!cache) {
      var out = SEED.map(function (s) { return Object.assign({}, s); });
      readExtras().forEach(function (it) { out.push(Object.assign({}, it)); });
      cache = out;
    }
    return cache.map(function (it) { return Object.assign({}, it); });
  }

  function get(code) {
    var c = normalizeCode(code);
    var all = list();
    for (var i = 0; i < all.length; i++) if (all[i].code === c) return all[i];
    return null;
  }

  /* 中文名 → 码。默认只返回「在用」码；封存码需显式 includeSealed:true。
     同名场景（舒缓/紧致/抗皱）必须默认落在 SW/FI/AW，不能落到 SO/JZ/KZ。 */
  function byCn(cn, opts) {
    var n = String(cn || '').trim();
    if (!n) return null;
    var includeSealed = !!(opts && opts.includeSealed);
    var all = list();
    for (var i = 0; i < all.length; i++) {
      if (all[i].cn !== n) continue;
      if (all[i].status === '封存' && !includeSealed) continue;
      return all[i];
    }
    return null;
  }

  /* 名称关键词匹配：仅「在用」功效参与自动落码；0 或多个都算模糊，必须由用户选。 */
  function matchEffects(name) {
    var n = String(name || '').trim();
    if (!n) return { hits: [], needPick: true };
    var hits = list().filter(function (it) {
      return it.status === '在用' && it.cn && n.indexOf(it.cn) >= 0;
    });
    return { hits: hits, needPick: hits.length !== 1 };
  }

  function brandPrefix(products) {
    var prefix = '';
    (products || []).forEach(function (p) {
      if (prefix) return;
      var c = String((p && p.code) || '').trim().toUpperCase();
      var m = c.match(/^([A-Z][A-Z0-9]{1,9})-[A-Z]{1,4}-\d{4,5}$/) || c.match(/^([A-Z][A-Z0-9]{1,9})-\d{4,5}$/);
      if (m) prefix = m[1];
    });
    return prefix || DEFAULT_BRAND;
  }

  /* 流水：全库最大流水 + 1（跨功效码全局），按当前年序。 */
  function nextSerial(products, yy) {
    var y = yy || String(new Date().getFullYear()).slice(-2);
    var max = 0;
    (products || []).forEach(function (p) {
      var c = String((p && p.code) || '').trim().toUpperCase();
      var m = c.match(/^[A-Z][A-Z0-9]{1,9}-[A-Z]{1,4}-(\d{2})(\d{2,3})$/);
      if (m && m[1] === y) {
        var n = Number(m[2]);
        if (n > max) max = n;
      }
    });
    return max + 1;
  }

  function planProductCode(name, products, effectCn) {
    var hit = matchEffects(name);
    var picked = null;
    if (effectCn) {
      /* 显式指定：中文名只解析在用码；显式码值允许存量封存码（如 SO）继续派生编号 */
      picked = byCn(effectCn) || get(effectCn);
    }
    if (!picked && hit.hits.length === 1) picked = hit.hits[0];
    var prefix = brandPrefix(products);
    var yy = String(new Date().getFullYear()).slice(-2);
    var serial = nextSerial(products, yy);
    var code = picked ? prefix + '-' + picked.code + '-' + yy + pad2(serial) : '';
    var hint = '';
    if (!picked) hint = hit.hits.length > 1 ? '名称匹配到多个功效，请选择功效码' : '名称匹配不到功效码，请选择功效码';
    return {
      effect: picked ? picked.cn : '', effCode: picked ? picked.code : '',
      code: code, serial: serial, yy: yy, prefix: prefix,
      needPick: !picked, hits: hit.hits, hint: hint
    };
  }

  function describe(code) {
    var it = get(code);
    if (!it) return '';
    if (it.status === '封存') return it.code + ' = ' + it.cn + '（封存）';
    return it.code + ' = ' + it.cn + (it.en ? ' ' + it.en : '');
  }

  function validateNewCode(code, cn) {
    var c = normalizeCode(code);
    var n = String(cn || '').trim();
    if (!/^[A-Z]{2}$/.test(c)) return { ok: false, reason: '功效码需为两位大写字母' };
    if (!n) return { ok: false, reason: '中文功效不能为空' };
    /* 码值必须全表唯一（在用 + 封存 + 历史自定义） */
    var byCode = get(c);
    if (byCode) return { ok: false, reason: '功效码 ' + c + ' 已被「' + byCode.cn + '」占用' };
    /* 中文名只与「在用」码互斥；与封存码同名允许（如 SW 舒缓 / SO 舒缓） */
    var byName = byCn(n);
    if (byName) return { ok: false, reason: '中文功效「' + n + '」已使用编码 ' + byName.code };
    return { ok: true, reason: '' };
  }

  function add(item) {
    item = item || {};
    var check = validateNewCode(item.code, item.cn);
    if (!check.ok) return check;
    var extras = readExtras();
    extras.push({
      code: normalizeCode(item.code), cn: String(item.cn).trim(), en: String(item.en || '').trim(),
      status: item.status === '封存' ? '封存' : '在用', cls: String(item.cls || '').trim(),
      legacy: false, note: String(item.note || '').trim()
    });
    lsSet(REG_KEY, JSON.stringify({ v: 1, updatedAt: Date.now(), items: extras }));
    cache = null;
    return { ok: true, reason: '' };
  }

  function ensureStyle() {
    if (typeof document === 'undefined' || !document.createElement) return;
    if (document.getElementById('sb-eff-style')) return;
    var st = document.createElement('style');
    st.id = 'sb-eff-style';
    st.textContent = [
      '.sb-eff-table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}',
      '.sb-eff-table th{text-align:left;font-weight:600;color:#8E8E96;padding:6px 8px;border-bottom:1px solid rgba(0,0,0,.08);white-space:nowrap}',
      '.sb-eff-table td{padding:6px 8px;border-bottom:1px solid rgba(0,0,0,.05);color:#1D1D1F;vertical-align:top}',
      '.sb-eff-table td.c{font-family:ui-monospace,"SF Mono",Consolas,monospace;font-weight:600;white-space:nowrap}',
      '.sb-eff-table tr.off td{color:#A1A1A6}',
      '.sb-eff-note{margin:8px 0 0;font-size:11.5px;color:#8E8E96;line-height:1.6}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  function tableHTML(opts) {
    opts = opts || {};
    ensureStyle();
    var rows = list().map(function (it) {
      return '<tr class="' + (it.status === '封存' ? 'off' : '') + '">' +
        '<td class="c">' + esc(it.code) + '</td>' +
        '<td>' + esc(it.cn) + '</td>' +
        '<td>' + esc(it.en || '—') + '</td>' +
        '<td>' + esc(it.cls || '—') + '</td>' +
        '<td>' + esc(it.status) + '</td></tr>';
    }).join('');
    var note = opts.note === false ? '' :
      '<p class="sb-eff-note">v1.3 起在用 12 码、封存 4 码；封存码 SO / NJ / JZ / KZ 永不复用、永不改指，新行禁用。新码入库前全表碰撞检查，码值唯一；中文名可与封存码同名。</p>';
    return '<table class="sb-eff-table"><thead><tr><th>码</th><th>中文功效</th><th>英文词源</th><th>法规分类</th><th>状态</th></tr></thead><tbody>' +
      rows + '</tbody></table>' + note;
  }

  migrateLegacy();

  global.SbCode = {
    REGISTRY_KEY: REG_KEY,
    SEED: SEED,
    list: list,
    get: get,
    byCn: byCn,
    matchEffects: matchEffects,
    brandPrefix: brandPrefix,
    nextSerial: nextSerial,
    planProductCode: planProductCode,
    describe: describe,
    validateNewCode: validateNewCode,
    add: add,
    tableHTML: tableHTML,
    normalizeCode: normalizeCode
  };
})(typeof window !== 'undefined' ? window : this);
