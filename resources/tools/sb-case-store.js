/**
 * v1.3 T2-7 · 方案案例存储 sb_scheme_case_v1
 *
 * 零依赖 IIFE，挂载 window.SbCaseStore / global.SbCaseStore。
 *
 * 案例结构：
 *   {
 *     id, createdAt, updatedAt,
 *     concern, budget, category, faId,
 *     effectCodes, core, pair, flow, script,   // 引擎原始输出
 *     edited: { codes, picks, extras, removed, flow, script }  // 人工可编辑位
 *   }
 *
 * 上限 50 条 / 总量 200KB，超限裁旧（按 createdAt 升序删最旧）。
 */
(function (global) {
  'use strict';

  var KEY = 'sb_scheme_case_v1';
  var MAX_CASES = 50;
  var MAX_BYTES = 200 * 1024; // 200KB

  function now() { return Date.now(); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return { v: 1, updatedAt: 0, cases: [] };
      var obj = JSON.parse(raw);
      if (!obj || !Array.isArray(obj.cases)) return { v: 1, updatedAt: 0, cases: [] };
      return obj;
    } catch (e) {
      return { v: 1, updatedAt: 0, cases: [] };
    }
  }

  function persist(obj) {
    obj.updatedAt = now();
    var json = JSON.stringify(obj);
    /* 总量超限则先裁旧再存 */
    while (json.length > MAX_BYTES && obj.cases.length > 1) {
      obj.cases.shift();
      json = JSON.stringify(obj);
    }
    try {
      localStorage.setItem(KEY, json);
    } catch (e) {
      /* 存储满（配额）：继续裁旧直到能存下 */
      while (obj.cases.length > 0) {
        obj.cases.shift();
        try {
          localStorage.setItem(KEY, JSON.stringify(obj));
          return;
        } catch (e2) { /* keep trimming */ }
      }
    }
  }

  function trimToMax(obj) {
    while (obj.cases.length > MAX_CASES) obj.cases.shift();
  }

  function genId() {
    return 'case-' + now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  var SbCaseStore = {
    /** 全部案例（按 createdAt 升序，最旧在前） */
    list: function () {
      return load().cases.slice();
    },
    /** 按 id 取单条 */
    get: function (id) {
      var cs = load().cases;
      for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i];
      return null;
    },
    /** 计数 */
    count: function () {
      return load().cases.length;
    },
    /**
     * 保存（新增或更新）。
     * data 不含 id 则新增；含 id 则覆盖该条。
     * 自动补 edited 空结构 + 时间戳 + 裁旧。
     */
    save: function (data) {
      var obj = load();
      data = data || {};
      var c;
      if (data.id) {
        for (var i = 0; i < obj.cases.length; i++) {
          if (obj.cases[i].id === data.id) { c = obj.cases[i]; break; }
        }
      }
      if (!c) {
        c = { id: data.id || genId(), createdAt: now() };
        obj.cases.push(c);
      }
      /* 引擎原始输出 */
      c.concern = data.concern || '';
      c.budget = data.budget || '';
      c.category = data.category || '';
      c.faId = data.faId || '';
      c.effectCodes = Array.isArray(data.effectCodes) ? data.effectCodes.slice() : [];
      c.core = Array.isArray(data.core) ? data.core.slice() : [];
      c.pair = Array.isArray(data.pair) ? data.pair.slice() : [];
      c.flow = data.flow ? JSON.parse(JSON.stringify(data.flow)) : { am: [], pm: [], boost: '' };
      c.script = Array.isArray(data.script) ? data.script.slice() : [];
      /* 人工可编辑位（合并，不丢已有） */
      var prevEdited = c.edited || {};
      var inEdited = data.edited || {};
      c.edited = {
        codes: Array.isArray(inEdited.codes) ? inEdited.codes.slice() : (prevEdited.codes || []),
        picks: Array.isArray(inEdited.picks) ? inEdited.picks.slice() : (prevEdited.picks || []),
        extras: Array.isArray(inEdited.extras) ? inEdited.extras.slice() : (prevEdited.extras || []),
        removed: Array.isArray(inEdited.removed) ? inEdited.removed.slice() : (prevEdited.removed || []),
        flow: inEdited.flow !== undefined ? inEdited.flow : prevEdited.flow,
        script: inEdited.script !== undefined ? inEdited.script : prevEdited.script
      };
      c.updatedAt = now();
      trimToMax(obj);
      persist(obj);
      return c;
    },
    /** 删除单条 */
    remove: function (id) {
      var obj = load();
      var before = obj.cases.length;
      obj.cases = obj.cases.filter(function (c) { return c.id !== id; });
      if (obj.cases.length !== before) persist(obj);
    },
    /** 清空 */
    clear: function () {
      persist({ v: 1, updatedAt: now(), cases: [] });
    }
  };

  global.SbCaseStore = SbCaseStore;
})(typeof window !== 'undefined' ? window : this);
