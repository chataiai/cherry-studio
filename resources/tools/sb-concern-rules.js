/*!
 * SkinBuddy Studio · 问题 → 功效码规则（spec §4.4 十三规则）
 * SbConcern.match(text) → { hits:[{code, cn, fragment, rule, weight}], needPick }
 * 封存码 SO/NJ/JZ/KZ 任何情况下 0 引用；同分按 SbCode.list() 顺序稳定；取前 3。
 * 零依赖：若 SbCode 已加载则复用其码表，否则退化为内置在用码清单。
 */
(function (global) {
  'use strict';

  /* §4.4 十三规则。type=single 单码；type=dual 双码组合。 */
  var RULES = [
    { code: 'RP', cn: '修护', type: 'single', words: ['泛红', '刺痛', '灼热', '敏感', '屏障', '激素脸', '术后'] },
    { code: 'HY', cn: '保湿', type: 'single', words: ['干燥', '紧绷', '起皮', '缺水', '卡粉'] },
    { code: 'OC', cn: '控油', type: 'single', words: ['出油', '油腻', '毛孔粗', '脱妆'] },
    { code: 'AC', cn: '祛痘', type: 'single', words: ['爆痘', '闭口', '粉刺', '红肿痘', '痘印'] },
    { code: 'DS', cn: '祛斑', type: 'single', words: ['色斑', '黄褐斑', '晒斑', '色素沉着'] },
    { code: 'WH', cn: '美白', type: 'single', words: ['暗黄', '提亮', '肤色不均', '熬夜脸'] },
    { code: 'EX', cn: '去角质', type: 'single', words: ['角质厚', '粗糙', '鸡皮肤', '搓泥'] },
    { code: 'CL', cn: '清洁', type: 'single', words: ['黑头', '油脂堵塞', '深层清洁'] },
    { code: 'SU', cn: '防晒', type: 'single', words: ['晒后', '防晒', '光老化'] },
    { code: 'CL+AC', cn: '清洁+祛痘', type: 'dual', words: ['净颜', '净肤'], dual: ['CL', 'AC'] },
    { code: 'FI', cn: '紧致', type: 'single', words: ['细纹', '松弛', '初老'] },
    { code: 'AW', cn: '抗皱', type: 'single', words: ['皱纹', '表情纹', '抬头纹'] },
    { code: 'AC+RP', cn: '祛痘+修护', type: 'dual', words: ['又油又红', '痘敏混合'], dual: ['AC', 'RP'] }
  ];

  var SEALED = { SO: true, NJ: true, JZ: true, KZ: true };
  var FALLBACK_INUSE = {
    WH: '美白', DS: '祛斑', AC: '祛痘', RP: '修护', HY: '保湿', OC: '控油',
    SU: '防晒', CL: '清洁', EX: '去角质', SW: '舒缓', FI: '紧致', AW: '抗皱'
  };

  function inUseCodes() {
    if (global.SbCode && typeof global.SbCode.list === 'function') {
      var m = {};
      global.SbCode.list().forEach(function (it) { if (it.status === '在用') m[it.code] = it.cn; });
      return m;
    }
    return FALLBACK_INUSE;
  }

  function codeOrder() {
    if (global.SbCode && typeof global.SbCode.list === 'function') {
      return global.SbCode.list().map(function (it) { return it.code; });
    }
    return Object.keys(FALLBACK_INUSE);
  }

  function match(text) {
    var t = String(text || '');
    if (!t) return { hits: [], needPick: true };

    var inUse = inUseCodes();
    var order = codeOrder();
    var orderIdx = {};
    order.forEach(function (c, i) { orderIdx[c] = i; });

    /* code → { weight, fragments[], rule } */
    var acc = {};
    RULES.forEach(function (rule) {
      rule.words.forEach(function (w) {
        var idx = t.indexOf(w);
        if (idx < 0) return;
        var codes = rule.type === 'dual' ? rule.dual : [rule.code];
        codes.forEach(function (code) {
          if (SEALED[code]) return; /* 封存码永不作为目标码 */
          if (!inUse[code]) return;
          if (!acc[code]) acc[code] = { weight: 0, fragments: [], rule: rule.cn };
          acc[code].weight += 1;
          if (acc[code].fragments.indexOf(w) < 0) acc[code].fragments.push(w);
        });
      });
    });

    var hits = Object.keys(acc).map(function (code) {
      return {
        code: code,
        cn: inUse[code] || '',
        fragment: acc[code].fragments.join('、'),
        rule: acc[code].rule,
        weight: acc[code].weight
      };
    });

    /* 排序：weight desc → SbCode.list() 顺序 asc */
    hits.sort(function (a, b) {
      if (b.weight !== a.weight) return b.weight - a.weight;
      return (orderIdx[a.code] ?? 999) - (orderIdx[b.code] ?? 999);
    });

    var top = hits.slice(0, 3);
    return { hits: top, needPick: top.length !== 1, all: hits };
  }

  global.SbConcern = {
    RULES: RULES,
    match: match
  };
})(typeof window !== 'undefined' ? window : this);
