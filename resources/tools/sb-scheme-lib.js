/*!
 * SkinBuddy Studio · 花洲艾坊搭配方案库（出口 A · 方案引擎数据源）
 * 存储：sb_scheme_lib_v1 = { v, updatedAt, source:{file,sha256}, cases:[FACase] }
 * 零依赖：不请求网络、不读取外部文件；种子由调用方注入（load 时传入 source.sha256）。
 * 每条案例必须落到 ≥1 个在用功效码，否则 pending=true 进「待人工确认」。
 *
 * 说明：本文件内含的 CONCERN_RULES 为方案库入库校验的最小关键词映射，
 * T2-3 将抽出为 sb-concern-rules.js（SbConcern.match），届时本文件改为调用 SbConcern。
 */
(function (global) {
  'use strict';

  var LIB_KEY = 'sb_scheme_lib_v1';
  var mem = null;

  function lsGet(k) {
    try { return global.localStorage.getItem(k); } catch (e) { return Object.prototype.hasOwnProperty.call(mem || (mem = {}), k) ? mem[k] : null; }
  }
  function lsSet(k, v) {
    try { global.localStorage.setItem(k, v); } catch (e) { (mem = mem || {})[k] = v; }
  }

  /* §4.4 关键词 → 在用码：优先调用 SbConcern（T2-3 单一规则源），不可用时退化为内置最小映射。
     封存码 SO/NJ/JZ/KZ 任何情况下不出现。 */
  var SEALED = { SO: true, NJ: true, JZ: true, KZ: true };
  var FALLBACK_RULES = [
    { code: 'RP', words: ['泛红', '刺痛', '灼热', '敏感', '屏障', '激素脸', '术后'] },
    { code: 'HY', words: ['干燥', '紧绷', '起皮', '缺水', '卡粉'] },
    { code: 'OC', words: ['出油', '油腻', '毛孔粗', '脱妆'] },
    { code: 'AC', words: ['爆痘', '闭口', '粉刺', '红肿痘', '痘印'] },
    { code: 'DS', words: ['色斑', '黄褐斑', '晒斑', '色素沉着'] },
    { code: 'WH', words: ['暗黄', '提亮', '肤色不均', '熬夜脸'] },
    { code: 'EX', words: ['角质厚', '粗糙', '鸡皮肤', '搓泥'] },
    { code: 'CL', words: ['黑头', '油脂堵塞', '深层清洁'] },
    { code: 'SU', words: ['晒后', '防晒', '光老化'] },
    { code: 'FI', words: ['细纹', '松弛', '初老'] },
    { code: 'AW', words: ['皱纹', '表情纹', '抬头纹'] }
  ];
  var NETTOYANT = ['净颜', '净肤'];
  var MIXED = ['又油又红', '痘敏混合'];

  function joinText(c) {
    return [c.name, c.skinType, c.concernsText, c.direction].join(' ');
  }

  function deriveCodes(c) {
    var text = joinText(c);
    /* 优先 SbConcern（T2-3 单一数据源，含双码组合规则） */
    if (global.SbConcern && typeof global.SbConcern.match === 'function') {
      var r = global.SbConcern.match(text);
      return (r.all || r.hits || []).map(function (h) { return h.code; }).filter(function (code) { return !SEALED[code]; });
    }
    var found = {};
    FALLBACK_RULES.forEach(function (r) {
      r.words.forEach(function (w) { if (text.indexOf(w) >= 0) found[r.code] = true; });
    });
    NETTOYANT.forEach(function (w) { if (text.indexOf(w) >= 0) { found.CL = true; found.AC = true; } });
    MIXED.forEach(function (w) { if (text.indexOf(w) >= 0) { found.AC = true; found.RP = true; } });
    return Object.keys(found).filter(function (code) { return !SEALED[code]; });
  }

  function toArray(v) { return Array.isArray(v) ? v.slice() : []; }

  function normalizeCase(c) {
    var codes = deriveCodes(c);
    var hasCode = codes.length > 0;
    return {
      faId: String(c.faId || '').trim(),
      name: String(c.name || ''),
      skinType: String(c.skinType || ''),
      stages: String(c.stagesText || ''),
      amFlow: toArray(c.amFlow),
      pmFlow: toArray(c.pmFlow),
      boost: String(c.boostText || ''),
      direction: String(c.direction || ''),
      pairLogic: toArray(c.pairLogic),
      concerns: String(c.concernsText || ''),
      effectCodes: codes,
      pending: !hasCode,
      pendingReason: hasCode ? '' : '未匹配到在用功效码，待人工确认'
    };
  }

  function load(seed) {
    if (!seed || !Array.isArray(seed.cases)) {
      throw new Error('方案库种子格式错误：需包含 cases 数组');
    }
    var seen = {};
    var pending = 0;
    var out = seed.cases.map(function (c) {
      var nc = normalizeCase(c);
      if (!/^FA-\d{2}$/.test(nc.faId)) throw new Error('方案编号格式错误：' + (c.faId || ''));
      if (seen[nc.faId]) throw new Error('方案编号重复：' + nc.faId);
      seen[nc.faId] = true;
      if (nc.pending) pending++;
      return nc;
    });
    var lib = {
      v: 1,
      updatedAt: Date.now(),
      source: {
        file: (seed.source && seed.source.file) || 'scheme-lib.seed.json',
        sha256: (seed.source && seed.source.sha256) || ''
      },
      cases: out
    };
    lsSet(LIB_KEY, JSON.stringify(lib));
    return { total: out.length, pending: pending, ids: Object.keys(seen) };
  }

  function all() {
    var raw = lsGet(LIB_KEY);
    if (!raw) return { v: 1, updatedAt: 0, source: {}, cases: [] };
    try { return JSON.parse(raw); } catch (e) { return { v: 1, updatedAt: 0, source: {}, cases: [], error: String(e) }; }
  }

  function get(faId) {
    var id = String(faId || '').trim();
    var lib = all();
    for (var i = 0; i < lib.cases.length; i++) if (lib.cases[i].faId === id) return lib.cases[i];
    return null;
  }

  function pending() {
    return all().cases.filter(function (c) { return c.pending; });
  }

  function source() {
    return all().source || {};
  }

  function matchForCodes(codes) {
    var want = {};
    (codes || []).forEach(function (c) { want[String(c).toUpperCase()] = true; });
    return all().cases.filter(function (c) {
      return (c.effectCodes || []).some(function (ec) { return want[ec]; });
    });
  }

  global.SbScheme = {
    LIB_KEY: LIB_KEY,
    load: load,
    all: all,
    get: get,
    pending: pending,
    source: source,
    matchForCodes: matchForCodes,
    _deriveCodes: deriveCodes
  };
})(typeof window !== 'undefined' ? window : this);
