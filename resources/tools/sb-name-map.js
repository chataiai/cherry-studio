/*!
 * SkinBuddy Studio · 产品命名解析器（确定性，禁止 AI 猜测）
 * 存储：sb_name_map_v1 = { v, updatedAt, tables:{hzaf4,kits,aliases,forms}, familyBottle }
 * 零依赖：不请求网络；种子 TSV 由调用方注入（load 时传入原始文本）。
 *
 * 解析顺序 R1→R5（命中即停，顺序不可换）：
 *   R1 套盒内单品（kits 表精确匹配）
 *   R2 标号 01~04号 → hzaf4 表（水光小瓶版 5ml×8瓶/盒）
 *   R3 别名精确匹配（aliases 表，含 direct 精确名；多 SKU 冲突 → unresolved）
 *   R4 无编号单瓶正装（forms 表精确匹配 / 四款水光品名族兜底，净肤 100ml 其余 30ml）
 *   R5 未命中/歧义 → unresolved，禁止模糊匹配、禁止 AI 推断
 */
(function (global) {
  'use strict';

  var MAP_KEY = 'sb_name_map_v1';
  var mem = null;

  function lsGet(k) {
    try { return global.localStorage.getItem(k); } catch (e) { return Object.prototype.hasOwnProperty.call(mem || (mem = {}), k) ? mem[k] : null; }
  }
  function lsSet(k, v) {
    try { global.localStorage.setItem(k, v); } catch (e) { (mem = mem || {})[k] = v; }
  }

  /* 四款水光品名族（spec §4.3）；04 净肤虽种子未含，仍按 spec 预留 */
  var FAMILY_BY_NUM = { '01': '御龄紧致', '02': '焕彩', '03': '舒缓', '04': '净肤' };
  var FAMILIES = ['御龄紧致', '焕彩', '舒缓', '净肤'];

  function normalizeText(s) {
    var t = String(s == null ? '' : s);
    t = t.replace(/^\uFEFF/, '');
    /* 全角→半角（ASCII 可打印区间） */
    t = t.replace(/[\uFF01-\uFF5E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); });
    /* 全角空格、不间断空格 */
    t = t.replace(/[\u3000\u00A0]/g, ' ');
    /* 引号 / 书名号 / 括号内空白剥离外围 */
    t = t.replace(/[「」『』《》""''']/g, '');
    /* 多空白折叠 */
    t = t.replace(/\s+/g, ' ').trim();
    return t;
  }

  function splitRows(tsv) {
    var text = String(tsv || '').replace(/^\uFEFF/, '');
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
    if (!lines.length) return [];
    /* 跳表头：首行若含「称呼」「SKU」则视为表头 */
    if (/称呼.*SKU/.test(lines[0]) || /表.*称呼/.test(lines[0])) lines.shift();
    return lines.map(function (l) { return l.split('\t'); });
  }

  function load(tsv) {
    var rows = splitRows(tsv);
    var hzaf4 = {};
    var kits = {};
    var aliases = {};   /* key=称呼 → [{sku, stdName}] */
    var forms = {};
    var byNum = {};

    rows.forEach(function (cols) {
      if (cols.length < 4) return;
      var call = normalizeText(cols[0]);
      var sku = String(cols[1] || '').trim();
      var stdName = String(cols[2] || '').trim();
      var rule = String(cols[3] || '').trim();
      if (!call || !sku) return;

      if (rule === 'hza4' || rule === 'hzaf4') {
        var m = call.match(/0([1-4])/);
        var num = m ? m[1] : '';
        if (num) {
          hzaf4[num] = { sku: sku, stdName: stdName, spec: '5ml×8瓶/盒', family: FAMILY_BY_NUM[num] };
          byNum[num] = sku;
        }
      } else if (rule === 'kits') {
        kits[call] = { sku: sku, stdName: stdName, kit: true };
      } else if (rule === 'forms') {
        forms[call] = { sku: sku, stdName: stdName, form: '瓶装正装' };
      } else {
        /* direct / alias 统一进 aliases；多 SKU 冲突在 resolve 时判 unresolved */
        if (!aliases[call]) aliases[call] = [];
        aliases[call].push({ sku: sku, stdName: stdName });
      }
    });

    /* 品名族 → 单瓶正装 SKU：从 forms 表的 stdName 推导。
       「御龄紧致」拆为「御龄」+「紧致」双关键词（实际 stdName 为「御龄赋活紧致精华液」），其余整词匹配。 */
    function familyMatch(stdName, fam) {
      if (stdName.indexOf(fam) >= 0) return true;
      if (fam.length === 4 && stdName.indexOf(fam.slice(0, 2)) >= 0 && stdName.indexOf(fam.slice(2)) >= 0) return true;
      return false;
    }
    var familyBottle = {};
    FAMILIES.forEach(function (fam) {
      Object.keys(forms).forEach(function (k) {
        if (familyBottle[fam]) return;
        if (familyMatch(forms[k].stdName, fam)) familyBottle[fam] = forms[k];
      });
    });

    var data = {
      v: 1,
      updatedAt: Date.now(),
      tables: { hzaf4: hzaf4, kits: kits, aliases: aliases, forms: forms },
      familyBottle: familyBottle
    };
    lsSet(MAP_KEY, JSON.stringify(data));
    return {
      rows: rows.length,
      hzaf4: Object.keys(hzaf4).length,
      kits: Object.keys(kits).length,
      aliases: Object.keys(aliases).length,
      forms: Object.keys(forms).length
    };
  }

  function tables() {
    var raw = lsGet(MAP_KEY);
    if (!raw) return { hzaf4: {}, kits: {}, aliases: {}, forms: {}, familyBottle: {} };
    try {
      var d = JSON.parse(raw);
      return {
        hzaf4: d.tables.hzaf4 || {},
        kits: d.tables.kits || {},
        aliases: d.tables.aliases || {},
        forms: d.tables.forms || {},
        familyBottle: d.familyBottle || {}
      };
    } catch (e) { return { hzaf4: {}, kits: {}, aliases: {}, forms: {}, familyBottle: {} }; }
  }

  function hasNumber(text) {
    return /\d/.test(text) || text.indexOf('号') >= 0;
  }

  function resolve(text) {
    var t = normalizeText(text);
    if (!t) return { unresolved: true, reason: '空输入' };
    var T = tables();

    /* R1 套盒内单品 */
    if (T.kits[t]) {
      var k = T.kits[t];
      return { sku: k.sku, form: '套盒内单品', spec: '', kit: true, confidence: 'high',
        reason: 'R1 kits 命中：' + t + ' → ' + k.sku };
    }

    /* R2 标号 01~04号 */
    var m2 = t.match(/0([1-4])号/);
    if (m2 && T.hzaf4[m2[1]]) {
      var h = T.hzaf4[m2[1]];
      return { sku: h.sku, form: '水光小瓶版', spec: h.spec, confidence: 'high',
        reason: 'R2 hzaf4 命中：' + t + ' → ' + h.sku + '（' + h.family + '）' };
    }

    /* R3 别名精确匹配 */
    if (T.aliases[t]) {
      var arr = T.aliases[t];
      var skus = {};
      arr.forEach(function (a) { skus[a.sku] = true; });
      var uniq = Object.keys(skus);
      if (uniq.length > 1) {
        return { unresolved: true, reason: 'R3 aliases 歧义：' + t + ' 命中多个 SKU ' + uniq.join(',') };
      }
      return { sku: uniq[0], form: '', spec: '', confidence: 'high',
        reason: 'R3 aliases 命中：' + t + ' → ' + uniq[0] };
    }

    /* R4 无编号单瓶正装：forms 表精确匹配优先 */
    if (T.forms[t]) {
      var f = T.forms[t];
      var fam = null;
      for (var i = 0; i < FAMILIES.length; i++) if (f.stdName.indexOf(FAMILIES[i]) >= 0) { fam = FAMILIES[i]; break; }
      var spec = fam === '净肤' ? '100ml' : '30ml';
      return { sku: f.sku, form: f.form, spec: spec, confidence: 'high',
        reason: 'R4 forms 命中：' + t + ' → ' + f.sku + '（' + spec + '）' };
    }

    /* R4 四款水光品名族兜底：含品名族关键词且无编号 → 单瓶正装 */
    if (!hasNumber(t)) {
      for (var j = 0; j < FAMILIES.length; j++) {
        var fam2 = FAMILIES[j];
        if (t.indexOf(fam2) >= 0 && T.familyBottle[fam2]) {
          var fb = T.familyBottle[fam2];
          var spec2 = fam2 === '净肤' ? '100ml' : '30ml';
          return { sku: fb.sku, form: fb.form, spec: spec2, confidence: 'medium',
            reason: 'R4 品名族兜底：' + t + ' 含「' + fam2 + '」 → ' + fb.sku + '（' + spec2 + '）' };
        }
      }
    }

    /* R5 未命中 */
    return { unresolved: true, reason: 'R5 未命中任何表：' + t };
  }

  global.SbName = {
    MAP_KEY: MAP_KEY,
    FAMILIES: FAMILIES,
    load: load,
    resolve: resolve,
    tables: tables,
    normalizeText: normalizeText
  };
})(typeof window !== 'undefined' ? window : this);
