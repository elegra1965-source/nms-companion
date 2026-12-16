/* ===== Crafting and refining answers from the game's own recipes (offline, no key) =====
   Data: recipes-data.js, built from No Man's Sky game files (Hello Games). Rebuild after each game update.
   answer(question) returns a short reply, or null so the wiki lookup can try instead. */
(function (root) {
  'use strict';
  var index = null, data = null, lang = 'en';

  /* ---------- the languages ----------
     S: sentences. Q: how each language asks (make, get, uses = "what" + refine, tame, feed, creature).
     The game has no Ukrainian, so item names stay English there. */
  var S = {
    en: { and: ' and ', or: ', or ', sep: ', ', craft: 'Craft {t} from {i}.', ref: 'Refine {i} into {n} {t}.', orRef: 'Or in a refiner: {r}.', into: '{i} makes {n}', more: 'More refiner recipes: {n}.', large: ' (Large Refiner)', med: ' (Medium or Large Refiner)', cook: 'Cook {t} in the Nutrient Processor from {i}.', ways: 'More ways to cook it: {n}.', uses: 'In a refiner {t} helps make {l}.', pet: 'For most creatures use {f}. Robot creatures take {r}, horror creatures take {h}.', robot: 'Robot creatures take {r}.', horror: 'Horror creatures take {h}.' },
    es: { and: ' y ', or: ', o ', craft: 'Fabrica {t} con {i}.', ref: 'Refina {i} para obtener {n} de {t}.', orRef: 'O en un refinador: {r}.', into: '{i} dan {n}', more: 'Más recetas de refinador: {n}.', large: ' (refinador grande)', med: ' (refinador mediano o grande)', cook: 'Cocina {t} en el procesador de nutrientes con {i}.', ways: 'Más formas de cocinarlo: {n}.', uses: 'En un refinador, {t} sirve para hacer {l}.', pet: 'Para casi todas las criaturas usa {f}. Las criaturas robóticas toman {r} y las de horror, {h}.', robot: 'Las criaturas robóticas toman {r}.', horror: 'Las criaturas de horror toman {h}.' },
    de: { and: ' und ', or: ', oder ', craft: '{t} herstellen aus {i}.', ref: '{i} im Raffinierer ergibt {n} {t}.', orRef: 'Oder im Raffinierer: {r}.', into: '{i} ergibt {n}', more: 'Weitere Raffinierer-Rezepte: {n}.', large: ' (großer Raffinierer)', med: ' (mittlerer oder großer Raffinierer)', cook: '{t} im Nährstoffprozessor kochen aus {i}.', ways: 'Weitere Kochrezepte: {n}.', uses: 'Im Raffinierer hilft {t} bei: {l}.', pet: 'Für die meisten Kreaturen nimm {f}. Roboterkreaturen nehmen {r}, Horrorkreaturen {h}.', robot: 'Roboterkreaturen nehmen {r}.', horror: 'Horrorkreaturen nehmen {h}.' },
    nl: { and: ' en ', or: ', of ', craft: 'Maak {t} van {i}.', ref: 'Raffineer {i} tot {n} {t}.', orRef: 'Of in een raffinaderij: {r}.', into: '{i} geeft {n}', more: 'Meer raffinagerecepten: {n}.', large: ' (grote raffinaderij)', med: ' (middelgrote of grote raffinaderij)', cook: 'Kook {t} in de voedingsprocessor van {i}.', ways: 'Meer manieren om het te koken: {n}.', uses: 'In een raffinaderij helpt {t} bij: {l}.', pet: 'Gebruik voor de meeste wezens {f}. Robotwezens nemen {r}, horrorwezens {h}.', robot: 'Robotwezens nemen {r}.', horror: 'Horrorwezens nemen {h}.' },
    pl: { and: ' i ', or: ', albo ', craft: 'Wytwórz {t} z: {i}.', ref: 'Przerób {i}, aby dostać {t}: {n}.', orRef: 'Albo w rafinerii: {r}.', into: '{i} daje {n}', more: 'Pozostałe przepisy rafinerii: {n}.', large: ' (duża rafineria)', med: ' (średnia lub duża rafineria)', cook: 'Ugotuj {t} w procesorze odżywczym z: {i}.', ways: 'Inne sposoby gotowania: {n}.', uses: 'W rafinerii {t} pomaga wytworzyć: {l}.', pet: 'Na większość stworzeń użyj: {f}. Stworzenia-roboty biorą: {r}, stworzenia z grozy: {h}.', robot: 'Stworzenia-roboty biorą {r}.', horror: 'Stworzenia z grozy biorą {h}.' },
    fr: { and: ' et ', or: ', ou ', craft: 'Fabriquez {t} avec {i}.', ref: 'Raffinez {i} pour obtenir {n} {t}.', orRef: 'Ou au raffineur : {r}.', into: '{i} donne {n}', more: 'Autres recettes de raffineur : {n}.', large: ' (grand raffineur)', med: ' (raffineur moyen ou grand)', cook: 'Cuisinez {t} au processeur de nutriments avec {i}.', ways: 'Autres façons de le cuisiner : {n}.', uses: 'Au raffineur, {t} sert à faire : {l}.', pet: 'Pour la plupart des créatures, utilisez {f}. Les créatures robotiques prennent {r}, les créatures d\'horreur {h}.', robot: 'Les créatures robotiques prennent {r}.', horror: 'Les créatures d\'horreur prennent {h}.' },
    'pt-BR': { and: ' e ', or: ', ou ', craft: 'Fabrique {t} com {i}.', ref: 'Refine {i} para obter {n} de {t}.', orRef: 'Ou no refinador: {r}.', into: '{i} rende {n}', more: 'Mais receitas de refinador: {n}.', large: ' (refinador grande)', med: ' (refinador médio ou grande)', cook: 'Cozinhe {t} no processador de nutrientes com {i}.', ways: 'Outras formas de cozinhar: {n}.', uses: 'No refinador, {t} ajuda a fazer: {l}.', pet: 'Para a maioria das criaturas, use {f}. Criaturas robóticas aceitam {r}, criaturas de horror {h}.', robot: 'Criaturas robóticas aceitam {r}.', horror: 'Criaturas de horror aceitam {h}.' },
    it: { and: ' e ', or: ', oppure ', craft: 'Crea {t} con {i}.', ref: 'Raffina {i} per ottenere {n} di {t}.', orRef: 'Oppure nel raffinatore: {r}.', into: '{i} dà {n}', more: 'Altre ricette del raffinatore: {n}.', large: ' (raffinatore grande)', med: ' (raffinatore medio o grande)', cook: 'Cucina {t} nel processore di nutrienti con {i}.', ways: 'Altri modi per cucinarlo: {n}.', uses: 'Nel raffinatore {t} serve a produrre: {l}.', pet: 'Per quasi tutte le creature usa {f}. Le creature robotiche vogliono {r}, quelle horror {h}.', robot: 'Le creature robotiche vogliono {r}.', horror: 'Le creature horror vogliono {h}.' },
    ru: { and: ' и ', or: ', или ', craft: '{t}: создаётся из {i}.', ref: 'Переработайте {i}, получится {t}: {n}.', orRef: 'Или в очистителе: {r}.', into: '{i} даёт {n}', more: 'Ещё рецептов очистителя: {n}.', large: ' (большой очиститель)', med: ' (средний или большой очиститель)', cook: '{t}: готовится в пищевом процессоре из {i}.', ways: 'Ещё способов приготовить: {n}.', uses: '{t} в очистителе помогает получить: {l}.', pet: 'Для большинства существ нужен предмет «{f}». Роботам нужен «{r}», существам из ужасов «{h}».', robot: 'Роботам нужен предмет «{r}».', horror: 'Существам из ужасов нужен предмет «{h}».' },
    uk: { and: ' і ', or: ', або ', craft: '{t}: створюється з {i}.', ref: 'Переробіть {i}, вийде {t}: {n}.', orRef: 'Або в очиснику: {r}.', into: '{i} дає {n}', more: 'Ще рецептів очисника: {n}.', large: ' (великий очисник)', med: ' (середній або великий очисник)', cook: '{t}: готується в харчовому процесорі з {i}.', ways: 'Ще способів приготувати: {n}.', uses: '{t} в очиснику допомагає отримати: {l}.', pet: 'Для більшості істот потрібен предмет «{f}». Роботам потрібен «{r}», істотам з жахів «{h}».', robot: 'Роботам потрібен предмет «{r}».', horror: 'Істотам з жахів потрібен предмет «{h}».' },
    'zh-CN': { and: '和', or: '，或', sep: '、', craft: '{t}：用{i}制作。', ref: '精炼{i}可得{t}×{n}。', orRef: '也可以精炼：{r}。', into: '{i}得×{n}', more: '其他精炼配方：{n}个。', large: '（大型精炼机）', med: '（中型或大型精炼机）', cook: '{t}：在营养处理器中用{i}烹饪。', ways: '其他烹饪方法：{n}种。', uses: '{t}在精炼机中可用于制作：{l}。', pet: '{f}适用于大多数生物。机械生物用{r}，恐怖生物用{h}。', robot: '机械生物用{r}。', horror: '恐怖生物用{h}。' },
    ja: { and: 'と', or: '、または', sep: '、', craft: '{t}は{i}で作れます。', ref: '{i}を精製すると{t}×{n}。', orRef: '精製なら：{r}。', into: '{i}で×{n}', more: 'ほかの精製レシピ：{n}件。', large: '（大型精製機）', med: '（中型または大型精製機）', cook: '{t}は栄養プロセッサーで{i}から調理します。', ways: 'ほかの調理法：{n}件。', uses: '{t}は精製機で次の材料になります：{l}。', pet: 'ほとんどの生物には{f}が使えます。ロボット生物には{r}、ホラー生物には{h}です。', robot: 'ロボット生物には{r}を使います。', horror: 'ホラー生物には{h}を使います。' },
    ko: { and: ', ', or: ' 또는 ', craft: '{t} 제작 재료: {i}.', ref: '정제: {i} → {t} ×{n}.', orRef: '정제기 사용: {r}.', into: '{i} → ×{n}', more: '다른 정제 레시피: {n}개.', large: ' (대형 정제기)', med: ' (중형 또는 대형 정제기)', cook: '{t} 요리 재료(영양 처리기): {i}.', ways: '다른 요리법: {n}개.', uses: '정제기에서 {t}(으)로 만드는 것: {l}.', pet: '대부분의 생물 먹이: {f}. 로봇 생물: {r}. 공포 생물: {h}.', robot: '로봇 생물 먹이: {r}.', horror: '공포 생물 먹이: {h}.' }
  };
  var Q = {
    en: { make: '', get: '', what: '', refine: '', tame: '\\btam(e|es|ed|ing)\\b', feed: '\\b(feed|feeds|feeding|food|bait|treat|eat|eats)\\b', creature: '\\b(pet|pets|creature|creatures|animal|animals|companion|companions|robot|robots|mechanical|horror|horrors)\\b' },
    es: { make: 'c[oó]mo (se )?(hago|hacer|hace|fabric|creo|crear|crea|cocin|craft)|receta|fabricar', get: 'c[oó]mo (se )?(consigo|conseguir|obtengo|obtener)', what: 'qu[eé]', refine: 'refin', tame: 'domestic|domar|domo|amansar', feed: 'alimenta|de comer|comida|cebo|\\bcomen?\\b', creature: 'criatura|mascota|animal|bicho|robot|horror' },
    de: { make: 'wie (mache|macht|stelle|stellt|baue|koche|crafte)|wie kann (ich|man).*(machen|herstellen|bauen|kochen)|rezept|herstell', get: 'wie (bekomme|bekommt|erhalte|erh[aä]lt)', what: '\\bwas\\b', refine: 'raffin', tame: 'z[aä]hm', feed: 'f[uü]tter|futter|k[oö]der|fressen|frisst', creature: 'kreatur|tier|haustier|begleiter|roboter|horror' },
    nl: { make: 'hoe (maak|maakt|fabriceer|kook)|hoe kan (ik|je).*(maken|koken)|recept', get: 'hoe (krijg|krijgt|kom ik aan)', what: '\\bwat\\b', refine: 'raffin|verfijn', tame: 'temmen|\\btem\\b', feed: 'voer|aas|eten|\\beet\\b', creature: 'wezen|dier|huisdier|robot|horror' },
    pl: { make: 'jak (zrobi|wytworzy|stworzy|ugotowa|wyprodukowa)|przepis|receptur', get: 'jak (zdoby|uzyska|dosta)', what: '\\bco\\b', refine: 'rafin|przerobi', tame: 'oswoi|oswaja', feed: 'karmi|karm|jedzeni|przyn[eę]t|\\bje\\b|jedz', creature: 'stworz|zwierz|pupil|robot|grozy|horror' },
    fr: { make: 'comment (faire|fabriqu|cr[eé]er|produire|cuisiner|je (fais|fabrique)|on fait)|recette', get: 'comment (obtenir|avoir|j.obtiens)', what: 'que|quoi', refine: 'raffin', tame: 'apprivois|dompt', feed: 'nourri|app[aâ]t|mange', creature: 'cr[eé]ature|animal|animaux|familier|compagnon|robot|horreur' },
    'pt-BR': { make: 'como (eu )?(fa[cç]o|fazer|faz|fabric|cri|cozinh|produz)|receita', get: 'como (eu )?(consigo|conseguir|obtenho|obter|pego)', what: '\\bque\\b', refine: 'refin', tame: 'domestic|domar|domo', feed: 'alimenta|de comer|comida|isca|\\bcomem?\\b', creature: 'criatura|animal|animais|bicho|mascote|companheiro|rob[oô]|horror' },
    it: { make: 'come (si )?(faccio|fare|fa|crea|creo|costruisc|produc|cucin|fabbric)|ricetta', get: 'come (si )?(ottengo|ottenere|ottiene|trovo)', what: 'cosa|\\bche\\b', refine: 'raffin', tame: 'addomestic|ammaestr', feed: 'nutri|da mangiare|cibo|esca|mangia', creature: 'creatur|animal|compagn|robot|horror' },
    ru: { make: 'как (мне )?(сделать|создать|скрафтить|изготовить|приготовить)|рецепт|крафт', get: 'как (мне )?получить', what: 'что', refine: 'переработ|очист', tame: 'приручи|приручать', feed: 'корм|еда|ест\\b|едят|приманк', creature: 'существ|животн|питомц|питомец|робот|ужас' },
    uk: { make: 'як (мені )?(зробити|створити|скрафтити|виготовити|приготувати)|рецепт|крафт', get: 'як (мені )?отримати', what: 'що', refine: 'перероб|очист', tame: 'приручи|приручати', feed: 'корм|їжа|їсть|їдять|принад', creature: 'істот|тварин|улюбленц|робот|жах' },
    'zh-CN': { make: '怎么(做|制作|制造|合成)|如何(做|制作|制造|合成)|怎样(做|制作|合成)|配方|合成', get: '怎么(得到|获得)|如何(得到|获得)', what: '什么|什麼', refine: '精炼|精煉', tame: '驯服|驯养', feed: '喂|吃|食物|诱饵', creature: '生物|宠物|动物|伙伴|机械|机器人|恐怖' },
    ja: { make: '作り方|作る|作れ|作り|レシピ|クラフト', get: '入手|手に入', what: '何|なに', refine: '精製', tame: '手懐け|手なず|なつかせ|テイム', feed: '餌|エサ|食べ', creature: '生物|生き物|ペット|動物|ロボ|機械|ホラー' },
    ko: { make: '만들|만드|제작|레시피|제조', get: '얻', what: '무엇|뭘|뭐|무슨', refine: '정제', tame: '길들', feed: '먹이|먹|미끼', creature: '생물|동물|펫|로봇|기계|공포' }
  };
  var ROBOT = 'robot|mechanical|rob[oô]|roboter|робот|机械|机器人|ロボ|機械|로봇|기계';
  var HORROR = 'horror|horreur|grozy|ужас|жах|恐怖|ホラー|공포';

  var WIDE = /[぀-ヿ㐀-鿿가-힯]/;
  function fold(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/[’]/g, "'"); }
  function rx(s) { return s ? new RegExp(fold(s)) : null; }
  function hit(src, t) { var r = rx(src); return !!r && r.test(t); }
  function appLang() { try { return (root.NMSI && root.NMSI.lang()) || 'en'; } catch (e) { return 'en'; } }
  function words(s) { return fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean); }
  function same(q, n, lang) {
    if (q === n || q === n + 's' || q === n + 'es' || q === n + 'n' || q === n + 'e') return true;
    if (lang !== 'ru' && lang !== 'uk' && lang !== 'pl') return false;
    var stem = n.length - 2; // case endings
    return n.length > 4 && Math.abs(q.length - n.length) <= 3 && q.slice(0, stem) === n.slice(0, stem);
  }
  var names = {};
  /* the longest item name (in this language, or English) found anywhere in the question */
  function mentioned(text, lang) {
    if (!names[lang]) names[lang] = Object.keys(data.items).map(function (id) {
      var it = data.items[id];
      return [it[lang], it.en].filter(Boolean).map(function (n) { return { id: id, whole: fold(n), words: words(n) }; });
    }).reduce(function (a, b) { return a.concat(b); }, []);
    var t = fold(text), qw = words(text), best = 0, ids = [];
    names[lang].forEach(function (n) {
      var found = false, len = n.whole.length;
      if (len < best || !n.words.length) return;
      if (WIDE.test(n.whole)) found = t.indexOf(n.whole) >= 0;
      else for (var i = 0; !found && i <= qw.length - n.words.length; i++) found = n.words.every(function (w, j) { return same(qw[i + j], w, lang); });
      if (!found) return;
      if (len > best) { best = len; ids = []; }
      if (ids.indexOf(n.id) < 0) ids.push(n.id);
    });
    return ids.length ? ids : null;
  }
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
  function say(k, v) { var str = S[lang][k] != null ? S[lang][k] : S.en[k]; return String(str).replace(/\{(\w+)\}/g, function (m, n) { return v && v[n] != null ? v[n] : m; }); }
  function join(out) { return out.join(lang === 'zh-CN' || lang === 'ja' ? '' : ' '); }
  function name(id) { var it = data.items[id] || {}; return it[lang] || it.en || id; }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(say('sep')) + say('and') + a[a.length - 1]; }
  function amount(x) { return lang === 'zh-CN' || lang === 'ja' || lang === 'ko' ? name(x[0]) + '×' + x[1] : x[1] + ' ' + name(x[0]); }
  function ings(needs) { return list(needs.map(amount)); }
  function total(r) { return r.needs.reduce(function (a, x) { return a + x[1]; }, 0) / (r.makes || 1); }
  // fewest ingredients first, then the cheapest (commonest) ones
  function price(r) { return Math.max.apply(null, r.needs.map(function (x) { return (data.value || {})[x[0]] || 0; })); }
  function simplest(a, b) { return a.needs.length - b.needs.length || price(a) - price(b) || total(a) - total(b); }
  function where(n) { return n > 2 ? say('large') : n === 2 ? say('med') : ''; }

  function make(ids) {
    var out = [], title = name(ids[0]);
    var craft = ids.map(function (i) { return data.craft[i]; }).filter(Boolean)[0];
    if (craft) out.push(say('craft', { t: (craft.makes > 1 ? craft.makes + ' ' : '') + title, i: ings(craft.needs) }));
    var all = data.refine.filter(function (r) { return ids.indexOf(r.out) >= 0; });
    var ref = all.filter(function (r) { return !r.cooking; }).sort(simplest), cook = all.filter(function (r) { return r.cooking; }).sort(simplest);
    var show = ref.slice(0, craft ? 1 : 2);
    if (show.length && craft) out.push(say('orRef', { r: show.map(function (r) { return say('into', { i: ings(r.needs), n: r.makes }) + where(r.needs.length); }).join(say('or')) }));
    else show.forEach(function (r) { out.push(say('ref', { i: ings(r.needs), n: r.makes, t: title }) + where(r.needs.length)); });
    if (ref.length > show.length) out.push(say('more', { n: ref.length - show.length }));
    if (!craft && !ref.length && cook.length) {
      out.push(say('cook', { t: title, i: ings(cook[0].needs) }));
      if (cook.length > 1) out.push(say('ways', { n: cook.length - 1 }));
    }
    return out.length ? join(out) : null; // gathered items: the wiki says where to find them
  }
  function uses(ids) {
    var made = [], seen = {};
    data.refine.filter(function (r) { return !r.cooking && r.needs.some(function (x) { return ids.indexOf(x[0]) >= 0; }); })
      .sort(simplest).forEach(function (r) { var n = name(r.out); if (!seen[n] && ids.indexOf(r.out) < 0) { seen[n] = 1; made.push(n); } });
    if (!made.length) return null;
    return say('uses', { t: name(ids[0]), l: list(made.slice(0, 6)) });
  }
  /* pet food: only what the game files name (pellets, ion battery, processed meat) */
  function tame(text, q) {
    var t = fold(text);
    if (!(hit(q.tame, t) || (hit(q.feed, t) && hit(q.creature, t)))) return null;
    var v = { f: name('BAIT_BASIC'), r: name('POWERCELL'), h: name('FOOD_R_MEAT') };
    return say(hit(ROBOT, t) ? 'robot' : hit(HORROR, t) ? 'horror' : 'pet', v);
  }
  function english(q) {
    if (!root.NMSCodex) return null;
    var i = root.NMSCodex.detect(q); if (!i || (i.kind !== 'make' && i.kind !== 'uses')) return null;
    if (i.kind === 'uses' && !/refin/i.test(q)) return null; // "what is it used for" also covers crafting: leave to the wiki
    var ids = find(i.subject.replace(/\s+(in|with|using) (a |the )?.*(refiner|processor)$/, ''));
    if (!ids) return null;
    // "how do I get gold": gathered things are better answered by where to find them
    if (/\b(get|obtain)\b/i.test(q) && !ids.some(function (x) { return data.craft[x]; })) return null;
    return i.kind === 'make' ? make(ids) : uses(ids);
  }
  function other(text) {
    var q = Q[lang], t = fold(text);
    var use = hit(q.what, t) && hit(q.refine, t), mk = hit(q.make, t), get = hit(q.get, t);
    if (!use && !mk && !get) return null;
    var ids = mentioned(text, lang); if (!ids) return null;
    if (use) return uses(ids);
    if (!mk && !ids.some(function (x) { return data.craft[x]; })) return null;
    return make(ids);
  }
  /* question in the app language first, then in English */
  function answer(text, want) {
    if (!load()) return null;
    var first = want || appLang(); if (!S[first] || !Q[first]) first = 'en';
    lang = first;
    var a = tame(text, Q[first]) || (first === 'en' ? english(text) : other(text));
    if (!a && first !== 'en') { lang = 'en'; a = tame(text, Q.en) || english(text); }
    return a;
  }
  root.NMSRecipes = { answer: answer };
  if (typeof module !== 'undefined') module.exports = root.NMSRecipes;
})(typeof window !== 'undefined' ? window : globalThis);
