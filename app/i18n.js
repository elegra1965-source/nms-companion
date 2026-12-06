/* NMS Companion i18n: exact-sentence keys, {x} placeholders, DOM observer. UI text only; voice commands stay English. */
(function () {
  var CODES = ['en', 'es', 'de', 'nl', 'pl', 'fr', 'pt-BR', 'it', 'ru', 'uk', 'zh-CN', 'ja', 'ko'];
  var packs = window.NMSI_PACKS || {};
  function detect() {
    var s = null;
    try { s = localStorage.getItem('nmsc_lang'); } catch (e) {}
    if (s && CODES.indexOf(s) >= 0) return s;
    var n = (navigator.language || 'en').toLowerCase();
    if (n.indexOf('pt') === 0) return 'pt-BR';
    if (n.indexOf('zh') === 0) return 'zh-CN';
    var b = n.split('-')[0];
    return CODES.indexOf(b) >= 0 ? b : 'en';
  }
  var lang = detect();
  var dict = lang !== 'en' ? (packs[lang] || null) : null;
  var tpl = [];
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  if (dict) Object.keys(dict).forEach(function (k) {
    if (k.indexOf('{') < 0) return;
    var names = [];
    var re = '^' + esc(k).replace(/\\\{(\w+)\\\}/g, function (m, n) { names.push(n); return '([\\s\\S]*?)'; }) + '$';
    tpl.push({ re: new RegExp(re), names: names, out: dict[k] });
  });
  function fmt(s, v) {
    if (!v) return s;
    return s.replace(/\{(\w+)\}/g, function (m, n) { return v[n] != null ? v[n] : m; });
  }
  function T(s, v) {
    if (typeof s !== 'string' || !s) return s;
    if (!dict) return fmt(s, v);
    var o = dict[s];
    if (o != null) return fmt(o, v);
    if (v) return fmt(s, v);
    for (var i = 0; i < tpl.length; i++) {
      var m = tpl[i].re.exec(s);
      if (m) { var vv = {}; tpl[i].names.forEach(function (n, j) { vv[n] = m[j + 1]; }); return fmt(tpl[i].out, vv); }
    }
    return s;
  }
  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt', 'data-tip'];
  var orig = new WeakMap();
  function trText(node) {
    var t = node.nodeValue;
    if (!t || !t.trim()) return;
    var rec = orig.get(node);
    if (rec && rec.t === t) return;
    var lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0], core = t.trim();
    var o = T(core);
    var res = o === core ? t : lead + o + trail;
    orig.set(node, { t: res });
    if (res !== t) node.nodeValue = res;
  }
  var attrOrig = new WeakMap();
  function trAttrs(el) {
    if (!el.hasAttribute) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.hasAttribute(a)) continue;
      var v = el.getAttribute(a);
      var m = attrOrig.get(el) || {};
      if (m[a] === v) continue;
      var o = T(v.trim());
      var res = o === v.trim() ? v : o;
      m[a] = res;
      attrOrig.set(el, m);
      if (res !== v) el.setAttribute(a, res);
    }
  }
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1 };
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { trText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.tagName]) return;
    if (root.closest && root.closest('[data-notr]')) return;
    trAttrs(root);
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c);
  }
  var obs = null;
  var cfg = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  function start() {
    if (obs || !dict) return;
    walk(document.body);
    obs = new MutationObserver(function (ms) {
      obs.disconnect();
      try {
        ms.forEach(function (m) {
          if (m.type === 'characterData') trText(m.target);
          else if (m.type === 'attributes') trAttrs(m.target);
          else m.addedNodes.forEach(walk);
        });
      } catch (e) {}
      obs.observe(document.body, cfg);
    });
    obs.observe(document.body, cfg);
  }
  function setLang(c) {
    if (CODES.indexOf(c) < 0) return;
    try { localStorage.setItem('nmsc_lang', c); } catch (e) {}
    location.reload();
  }
  window.NMSI = { T: T, lang: function () { return lang; }, codes: CODES, set: setLang, walk: walk, start: start, active: function () { return !!dict; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
