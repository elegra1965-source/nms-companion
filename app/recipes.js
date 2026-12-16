/* ===== Crafting and refining answers from the game's own recipes (offline, no key) =====
   Data: recipes-data.js, built from No Man's Sky game files (Hello Games). Rebuild after each game update.
   answer(question) returns a short reply, or null so the wiki lookup can try instead. */
(function (root) {
  'use strict';
  var index = null, data = null;
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
  function load() {
    if (index) return true;
    data = root.NMS_RECIPES; if (!data) return false;
    index = {};
    Object.keys(data.items).forEach(function (id) { var k = norm(data.items[id].en); if (k) (index[k] = index[k] || []).push(id); });
    return true;
  }
  function find(subject) {
    var k = norm(subject); if (!k) return null;
    var tries = [k, k.replace(/ies$/, 'y'), k.replace(/es$/, ''), k.replace(/s$/, '')];
    for (var i = 0; i < tries.length; i++) if (index[tries[i]]) return index[tries[i]];
    return null;
  }
  function name(id) { return (data.items[id] || {}).en || id; }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function ings(needs) { return list(needs.map(function (x) { return x[1] + ' ' + name(x[0]); })); }
  function total(r) { return r.needs.reduce(function (a, x) { return a + x[1]; }, 0) / (r.makes || 1); }
  // fewest ingredients first, then the cheapest (commonest) ones
  function price(r) { return Math.max.apply(null, r.needs.map(function (x) { return (data.value || {})[x[0]] || 0; })); }
  function simplest(a, b) { return a.needs.length - b.needs.length || price(a) - price(b) || total(a) - total(b); }
  function where(n) { return n > 2 ? ' (Large Refiner)' : n === 2 ? ' (Medium or Large Refiner)' : ''; }

  function make(ids) {
    var out = [], title = name(ids[0]);
    var craft = ids.map(function (i) { return data.craft[i]; }).filter(Boolean)[0];
    if (craft) out.push('Craft ' + (craft.makes > 1 ? craft.makes + ' ' : '') + title + ' from ' + ings(craft.needs) + '.');
    var all = data.refine.filter(function (r) { return ids.indexOf(r.out) >= 0; });
    var ref = all.filter(function (r) { return !r.cooking; }).sort(simplest), cook = all.filter(function (r) { return r.cooking; }).sort(simplest);
    var show = ref.slice(0, craft ? 1 : 2);
    if (show.length) out.push((craft ? 'Or refine ' : 'Refine ') + show.map(function (r) { return ings(r.needs) + ' into ' + r.makes + where(r.needs.length); }).join(', or ') + (craft ? '.' : ' ' + title + '.'));
    if (ref.length > show.length) out.push((ref.length - show.length === 1 ? '1 more refiner recipe.' : (ref.length - show.length) + ' more refiner recipes.'));
    if (!craft && !ref.length && cook.length) out.push('Cook ' + title + ' in the Nutrient Processor from ' + ings(cook[0].needs) + '.' + (cook.length > 1 ? (cook.length === 2 ? ' 1 more way.' : ' ' + (cook.length - 1) + ' more ways.') : ''));
    return out.length ? out.join(' ') : null; // gathered items: the wiki says where to find them
  }
  function uses(ids) {
    var made = [], seen = {};
    data.refine.filter(function (r) { return !r.cooking && r.needs.some(function (x) { return ids.indexOf(x[0]) >= 0; }); })
      .sort(simplest).forEach(function (r) { var n = name(r.out); if (!seen[n] && ids.indexOf(r.out) < 0) { seen[n] = 1; made.push(n); } });
    if (!made.length) return null;
    return 'In a refiner ' + name(ids[0]) + ' helps make ' + list(made.slice(0, 6)) + (made.length > 6 ? ', ' + made.length + ' things in all' : '') + '.';
  }
  function answer(q) {
    if (!root.NMSCodex || !load()) return null;
    var i = root.NMSCodex.detect(q); if (!i || (i.kind !== 'make' && i.kind !== 'uses')) return null;
    if (i.kind === 'uses' && !/refin/i.test(q)) return null; // "what is it used for" also covers crafting: leave to the wiki
    var ids = find(i.subject.replace(/\s+(in|with|using) (a |the )?.*(refiner|processor)$/, ''));
    if (!ids) return null;
    // "how do I get gold": gathered things are better answered by where to find them
    if (/\b(get|obtain)\b/i.test(q) && !ids.some(function (x) { return data.craft[x]; })) return null;
    return i.kind === 'make' ? make(ids) : uses(ids);
  }
  root.NMSRecipes = { answer: answer };
  if (typeof module !== 'undefined') module.exports = root.NMSRecipes;
})(typeof window !== 'undefined' ? window : globalThis);
