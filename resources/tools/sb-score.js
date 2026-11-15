/*!
 * SkinBuddy Studio · 检索排序打分纯函数（spec §4.5）
 * SbScore.product(product, codes, opts) → { score, hits, sealedBlocked, excluded }
 * SbScore.rank(products, codes, opts) → 排序后数组
 * 规则：L1 功效 +100/码 cap200 ｜ L2 成分 +10/条 cap30 ｜ L3 机理 +5/条 cap15 ｜ 剂型 +8 ｜ 预算 +3
 * 硬过滤：非在售排除；封存码产品禁核心单品；priceSupply 永不参与计算。
 */
(function (global) {
  'use strict';

  var SEALED = { SO: true, NJ: true, JZ: true, KZ: true };
  var SEP = /[,，、\s]+/;

  function splitCodes(s) {
    return String(s || '').split(SEP).map(function (c) { return c.trim().toUpperCase(); }).filter(Boolean);
  }
  function splitList(s) {
    return String(s || '').split(SEP).map(function (c) { return c.trim(); }).filter(Boolean);
  }
  function hasSealed(codes) {
    return codes.some(function (c) { return SEALED[c]; });
  }

  /* 分层封顶：超出部分从该层最后一条命中起逐条扣减，使 hits 权重和 == 实际计入分 */
  function applyCap(hits, layer, raw, cap) {
    if (raw <= cap) return raw;
    var excess = raw - cap;
    for (var i = hits.length - 1; i >= 0 && excess > 0; i--) {
      if (hits[i].layer !== layer) continue;
      var reduce = Math.min(hits[i].weight, excess);
      hits[i].weight -= reduce;
      excess -= reduce;
    }
    return cap;
  }

  function product(p, codes, opts) {
    opts = opts || {};
    codes = (codes || []).map(function (c) { return String(c).toUpperCase(); });
    var hits = [];
    var score = 0;

    /* 硬过滤：非在售 */
    if (p && p.status && p.status !== '在售') {
      return { score: 0, hits: hits, sealedBlocked: false, excluded: true, reason: '非在售：' + p.status };
    }

    var effCodes = splitCodes(p.effCode);
    /* 封存码产品不得成为核心单品 */
    var sealedBlocked = hasSealed(effCodes);

    /* L1 功效：product.effCode ∈ 目标码 */
    var l1 = 0;
    effCodes.forEach(function (ec) {
      if (codes.indexOf(ec) >= 0 && !SEALED[ec]) {
        l1 += 100;
        hits.push({ layer: 'L1', field: 'effCode', matched: ec, weight: 100 });
      }
    });
    l1 = applyCap(hits, 'L1', l1, 200);
    score += l1;

    /* L2 成分：incis 与问题→成分词表交集 */
    var incis = splitList(p.incis);
    var compWords = opts.componentWords || [];
    var l2 = 0;
    compWords.forEach(function (w) {
      if (incis.indexOf(w) >= 0) {
        l2 += 10;
        hits.push({ layer: 'L2', field: 'incis', matched: w, weight: 10 });
      }
    });
    l2 = applyCap(hits, 'L2', l2, 30);
    score += l2;

    /* L3 机理：mechanism 命中主诉机理词 */
    var mechs = splitList(p.mechanism);
    var mechWords = opts.mechanismWords || [];
    var l3 = 0;
    mechWords.forEach(function (w) {
      if (mechs.indexOf(w) >= 0) {
        l3 += 5;
        hits.push({ layer: 'L3', field: 'mechanism', matched: w, weight: 5 });
      }
    });
    l3 = applyCap(hits, 'L3', l3, 15);
    score += l3;

    /* 剂型：category 与主诉适配置型一致 */
    if (opts.category && String(p.category).trim() === String(opts.category).trim()) {
      score += 8;
      hits.push({ layer: '剂型', field: 'category', matched: p.category, weight: 8 });
    }

    /* 预算档：按零售价分档（opts.budgetTier = [min, max]） */
    if (opts.budgetTier && Array.isArray(opts.budgetTier) && opts.budgetTier.length === 2) {
      var price = Number(p.priceRetail);
      if (!isNaN(price) && price >= opts.budgetTier[0] && price <= opts.budgetTier[1]) {
        score += 3;
        hits.push({ layer: '预算', field: 'priceRetail', matched: String(price), weight: 3 });
      }
    }

    return { score: score, hits: hits, sealedBlocked: sealedBlocked, excluded: false };
  }

  function rank(products, codes, opts) {
    opts = opts || {};
    var scored = (products || []).map(function (p) {
      var r = product(p, codes, opts);
      return { product: p, score: r.score, hits: r.hits, sealedBlocked: r.sealedBlocked, excluded: r.excluded };
    });
    scored = scored.filter(function (s) { return !s.excluded; });
    /* 封存码产品不进核心单品：排到非封存之后，但保留可见 */
    scored.sort(function (a, b) {
      if (a.sealedBlocked !== b.sealedBlocked) return a.sealedBlocked ? 1 : -1;
      if (b.score !== a.score) return b.score - a.score;
      var ka = (a.product.sku || a.product.code || '').toUpperCase();
      var kb = (b.product.sku || b.product.code || '').toUpperCase();
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
    return scored;
  }

  global.SbScore = { product: product, rank: rank, SEALED: SEALED };
})(typeof window !== 'undefined' ? window : this);
