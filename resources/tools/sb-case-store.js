/**
 * v1.3 T2-7 · 方案案例存储（补九 P1：从 localStorage 迁移至 userData JSON）
 *
 * 零依赖 IIFE，挂载 window.SbCaseStore / global.SbCaseStore。
 *
 * 存储优先级：
 *   1. 若运行在 SkinBuddy 工作台内（window.sbBridge.caseStore 存在），
 *      所有读写走主进程 userData/sb_case_store/case-store.json，无条数上限；
 *      首次 init 会把旧 localStorage 数据一次性迁移过去，校验条数一致后清旧键。
 *   2. 否则（直接 file:// 打开 / CDP 验收 / 无桥环境），回退到 localStorage，
 *      行为与旧版一致，保证工具页在脱离工作台时仍可独立运行。
 *
 * 案例结构（title 为补九新增可空字段，向后兼容）：
 *   {
 *     id, createdAt, updatedAt, title?,
 *     concern, budget, category, faId,
 *     effectCodes, core, pair, flow, script,
 *     edited: { codes, picks, extras, removed, flow, script }
 *   }
 */
(function (global) {
  'use strict';

  var LEGACY_KEY = 'sb_scheme_case_v1';
  /** localStorage 兜底模式下的上限（仅桥不可用时生效）。 */
  var LEGACY_MAX_CASES = 50;
  var LEGACY_MAX_BYTES = 200 * 1024;

  var bridge = global.sbBridge && global.sbBridge.caseStore ? global.sbBridge.caseStore : null;

  function now() { return Date.now(); }

  function genId() {
    return 'case-' + now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /* ===================== 桥模式 ===================== */
  var initialized = false;
  function ensureInit() {
    if (initialized || !bridge) return Promise.resolve();
    initialized = true;
    var legacyRaw = null;
    try { legacyRaw = global.localStorage.getItem(LEGACY_KEY); } catch (e) { legacyRaw = null; }
    return bridge.init(legacyRaw).then(function (res) {
      if (res && res.migrated) {
        try { global.localStorage.removeItem(LEGACY_KEY); } catch (e) {}
        console.log('[SbCaseStore] migrated ' + res.count + ' cases from localStorage to userData');
      }
    }).catch(function (err) {
      console.error('[SbCaseStore] init failed, keeping legacy localStorage', err);
      initialized = false;
      bridge = null;
    });
  }

  /* ===================== localStorage 兜底 ===================== */
  function legacyLoad() {
    try {
      var raw = global.localStorage.getItem(LEGACY_KEY);
      if (!raw) return { v: 1, updatedAt: 0, cases: [] };
      var obj = JSON.parse(raw);
      if (!obj || !Array.isArray(obj.cases)) return { v: 1, updatedAt: 0, cases: [] };
      return obj;
    } catch (e) {
      return { v: 1, updatedAt: 0, cases: [] };
    }
  }

  function legacyPersist(obj) {
    obj.updatedAt = now();
    var json = JSON.stringify(obj);
    while (json.length > LEGACY_MAX_BYTES && obj.cases.length > 1) {
      obj.cases.shift();
      json = JSON.stringify(obj);
    }
    try {
      global.localStorage.setItem(LEGACY_KEY, json);
    } catch (e) {
      while (obj.cases.length > 0) {
        obj.cases.shift();
        try { global.localStorage.setItem(LEGACY_KEY, JSON.stringify(obj)); return; } catch (e2) {}
      }
    }
  }

  function legacyTrim(obj) {
    while (obj.cases.length > LEGACY_MAX_CASES) obj.cases.shift();
  }

  function legacySave(data) {
    var obj = legacyLoad();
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
    fillCase(c, data);
    c.updatedAt = now();
    legacyTrim(obj);
    legacyPersist(obj);
    return c;
  }

  function fillCase(c, data) {
    c.concern = data.concern || '';
    c.budget = data.budget || '';
    c.category = data.category || '';
    c.faId = data.faId || '';
    c.effectCodes = Array.isArray(data.effectCodes) ? data.effectCodes.slice() : [];
    c.core = Array.isArray(data.core) ? data.core.slice() : [];
    c.pair = Array.isArray(data.pair) ? data.pair.slice() : [];
    c.flow = data.flow ? JSON.parse(JSON.stringify(data.flow)) : { am: [], pm: [], boost: '' };
    c.script = Array.isArray(data.script) ? data.script.slice() : [];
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
    if (typeof data.title === 'string') c.title = data.title;
  }

  var SbCaseStore = {
    /** 初始化（迁移）。工作台内嵌时必须先调用一次。无桥时为空操作。 */
    init: function () { return ensureInit(); },
    /** 全部案例（按 createdAt 升序，最旧在前）。Promise<Case[]> */
    list: function () {
      return ensureInit().then(function () {
        if (bridge) return bridge.list().then(function (r) { return (r && r.cases) || []; });
        return legacyLoad().cases.slice();
      });
    },
    /** 按 id 取单条。Promise<Case|null> */
    get: function (id) {
      return this.list().then(function (list) {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
        return null;
      });
    },
    /** 计数。Promise<number> */
    count: function () {
      return this.list().then(function (list) { return list.length; });
    },
    /**
     * 保存（新增或更新）。
     * data 不含 id 则新增；含 id 则覆盖该条。自动补 edited 空结构 + 时间戳。
     * 桥模式无上限；兜底模式仍受 50 条限制。
     */
    save: function (data) {
      return ensureInit().then(function () {
        if (bridge) return bridge.save(data).then(function (r) { return r && r.saved; });
        return legacySave(data);
      });
    },
    /** 删除单条。Promise<void> */
    remove: function (id) {
      return ensureInit().then(function () {
        if (bridge) return bridge.remove(id).then(function () {});
        var obj = legacyLoad();
        var before = obj.cases.length;
        obj.cases = obj.cases.filter(function (c) { return c.id !== id; });
        if (obj.cases.length !== before) legacyPersist(obj);
      });
    },
    /** 清空。Promise<void> */
    clear: function () {
      return ensureInit().then(function () {
        if (bridge) return bridge.clear().then(function () {});
        legacyPersist({ v: 1, updatedAt: now(), cases: [] });
      });
    },
    /** 导出备份（仅桥模式；兜底模式返回空路径）。Promise<string> */
    exportBackup: function () {
      return ensureInit().then(function () {
        if (bridge) return bridge.export().then(function (r) { return (r && r.savedPath) || ''; });
        return '';
      });
    }
  };

  global.SbCaseStore = SbCaseStore;
})(typeof window !== 'undefined' ? window : this);
