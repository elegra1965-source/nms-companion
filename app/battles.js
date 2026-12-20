/* ===== Creature battle types: which type beats which (offline) =====
   Matchups and type names come from the No Man's Sky game files (Hello Games). Not yet checked in a battle.
   A user can change any matchup; the change is kept on this computer only (localStorage). */
(function (root) {
  'use strict';
  var TYPES = ["Tropical","Frost","Fire","Toxic","Desert","Radioactive","Anomalous","Mechanical"], BASE = {"Tropical":["Anomalous","Mechanical"],"Frost":["Mechanical","Radioactive"],"Fire":["Frost","Desert"],"Toxic":["Tropical","Frost"],"Desert":["Toxic","Tropical"],"Radioactive":["Fire","Toxic"],"Anomalous":["Radioactive","Fire"],"Mechanical":["Desert","Anomalous"]}, NAMES = {"en":["Tropical","Frost","Fire","Toxic","Desert","Radioactive","Anomalous","Mechanical"],"de":["Tropisch","Frost","Feuer","Toxisch","Wüste","Radioaktiv","Anormal","Mechanisch"],"es":["Tropical","Hielo","Fuego","Toxicidad","Desértico","Radiactivo","Anómalo","Mecánico"],"fr":["Tropical","Gel","Feu","Toxique","Désertique","Radioactif","Anormal","Mécanique"],"it":["Tropicale","Gelo","Fuoco","Tossico","Desertico","Radioattivo","Anomalo","Meccanico"],"nl":["Tropisch","Ijzig","Vurig","Giftig","Aride","Ioniserend","Atypisch","Mechanisch"],"pl":["Tropikalne","Mróz","Ogień","Toksyny","Pustynne","Radioaktywne","Anomalne","Mechaniczne"],"pt-BR":["Tropical","Gélido","Flamejante","Tóxico","Desértico","Radioativo","Anômalo","Cibernético"],"ru":["Тропический","Морозный","Огненный","Токсины","Пустынный","Радиоактивный","Аномальный","Механический"],"zh-CN":["热带","冰霜","火焰","毒性","荒漠","放射性","异常","机械"],"ja":["トロピカル","フロスト","炎","熱","砂漠","放射性","異常気象","機械"],"ko":["열대","서리","화염","독성","사막","방사성","변칙","기계"],"uk":["Tropical","Frost","Fire","Toxic","Desert","Radioactive","Anomalous","Mechanical"]}, KEY = 'nmsc_battle';
  /* each row: title, strong, weak, not tested, changed by you, reset, report, copied, nothing changed, ask heading */
  var L = {
    en: ['Creature battle types', 'Strong against', 'Weak against', 'Not battle tested yet.', 'Changed by you.', 'Reset', 'Send my changes to elegra1965', 'Copied. Paste it into the message box.', 'Change a type first.', 'Matchup wrong in the game? Change it above, then send your changes to elegra1965.', 'Which creature type wins? Pick two below, or ask Laylaps or the Atlas, for example "what beats Fire?". Matchups come from the game files. Correct any of them in the list.', '{a} has the advantage over {b}.', 'Neither type has the advantage. An even match.', 'Pick two different types.', 'Who wins?'],
    es: ['Tipos de combate de criaturas', 'Fuerte contra', 'Débil contra', 'Aún sin probar en combate.', 'Cambiado por ti.', 'Restablecer', 'Enviar mis cambios a elegra1965', 'Copiado. Pégalo en el cuadro de mensaje.', 'Primero cambia un tipo.', '¿Hay un combate mal en el juego? Cámbialo arriba y envía tus cambios a elegra1965.', '¿Qué tipo de criatura gana? Elige dos abajo o pregunta a Laylaps o al Atlas, por ejemplo "¿qué gana a Fuego?". Los enfrentamientos salen de los archivos del juego. Corrige cualquiera en la lista.', '{a} tiene ventaja sobre {b}.', 'Ninguno tiene ventaja. Combate igualado.', 'Elige dos tipos distintos.', '¿Quién gana?'],
    de: ['Kampftypen der Kreaturen', 'Stark gegen', 'Schwach gegen', 'Noch nicht im Kampf getestet.', 'Von dir geändert.', 'Zurücksetzen', 'Meine Änderungen an elegra1965 senden', 'Kopiert. Füge es in das Nachrichtenfeld ein.', 'Ändere zuerst einen Typ.', 'Stimmt ein Duell im Spiel nicht? Ändere es oben und sende deine Änderungen an elegra1965.', 'Welcher Kreaturentyp gewinnt? Wähle unten zwei aus oder frag Laylaps oder den Atlas, zum Beispiel „Was schlägt Feuer?“. Die Duelle stammen aus den Spieldateien. Korrigiere jedes in der Liste.', '{a} hat einen Vorteil gegenüber {b}.', 'Keiner der beiden Typen hat einen Vorteil. Ein ausgeglichener Kampf.', 'Wähle zwei verschiedene Typen.', 'Wer gewinnt?'],
    nl: ['Gevechtstypen van wezens', 'Sterk tegen', 'Zwak tegen', 'Nog niet in een gevecht getest.', 'Door jou gewijzigd.', 'Herstellen', 'Stuur mijn wijzigingen naar elegra1965', 'Gekopieerd. Plak het in het berichtvak.', 'Wijzig eerst een type.', 'Klopt een match-up niet in het spel? Wijzig die hierboven en stuur je wijzigingen naar elegra1965.', 'Welk wezentype wint? Kies hieronder twee, of vraag het aan Laylaps of de Atlas, bijvoorbeeld "wat verslaat Vuur?". De matchups komen uit de spelbestanden. Verbeter ze in de lijst.', '{a} heeft de overhand op {b}.', 'Geen van beide typen heeft de overhand. Een gelijk gevecht.', 'Kies twee verschillende typen.', 'Wie wint?'],
    pl: ['Typy walki stworzeń', 'Silny przeciw', 'Słaby przeciw', 'Jeszcze nie sprawdzone w walce.', 'Zmienione przez ciebie.', 'Przywróć', 'Wyślij moje zmiany do elegra1965', 'Skopiowano. Wklej do pola wiadomości.', 'Najpierw zmień typ.', 'Coś się nie zgadza w grze? Zmień to powyżej i wyślij swoje zmiany do elegra1965.', 'Który typ stworzenia wygrywa? Wybierz dwa poniżej albo zapytaj Laylapsa lub Atlas, na przykład „co pokonuje Ogień?”. Zestawienia pochodzą z plików gry. Popraw każde na liście.', '{a} ma przewagę nad {b}.', 'Żaden typ nie ma przewagi. Wyrównana walka.', 'Wybierz dwa różne typy.', 'Kto wygra?'],
    fr: ['Types de combat des créatures', 'Fort contre', 'Faible contre', 'Pas encore testé en combat.', 'Modifié par vous.', 'Réinitialiser', 'Envoyer mes changements à elegra1965', 'Copié. Collez-le dans la zone de message.', 'Modifiez d\'abord un type.', 'Un duel est faux dans le jeu ? Modifiez-le ci-dessus, puis envoyez vos changements à elegra1965.', 'Quel type de créature gagne ? Choisissez-en deux ci-dessous, ou demandez à Laylaps ou à l\'Atlas, par exemple « qu\'est-ce qui bat Feu ? ». Les confrontations viennent des fichiers du jeu. Corrigez-les dans la liste.', '{a} a l\'avantage sur {b}.', 'Aucun des deux types n\'a l\'avantage. Un combat équilibré.', 'Choisissez deux types différents.', 'Qui gagne ?'],
    'pt-BR': ['Tipos de batalha das criaturas', 'Forte contra', 'Fraco contra', 'Ainda não testado em batalha.', 'Alterado por você.', 'Redefinir', 'Enviar minhas mudanças para elegra1965', 'Copiado. Cole na caixa de mensagem.', 'Altere um tipo primeiro.', 'Algum confronto está errado no jogo? Altere acima e envie suas mudanças para elegra1965.', 'Qual tipo de criatura vence? Escolha dois abaixo ou pergunte ao Laylaps ou ao Atlas, por exemplo "o que vence Fogo?". Os confrontos vêm dos arquivos do jogo. Corrija qualquer um na lista.', '{a} tem vantagem sobre {b}.', 'Nenhum dos tipos tem vantagem. Uma luta equilibrada.', 'Escolha dois tipos diferentes.', 'Quem vence?'],
    it: ['Tipi di lotta delle creature', 'Forte contro', 'Debole contro', 'Non ancora provato in lotta.', 'Modificato da te.', 'Ripristina', 'Invia le mie modifiche a elegra1965', 'Copiato. Incollalo nella casella del messaggio.', 'Prima cambia un tipo.', 'Uno scontro è sbagliato nel gioco? Cambialo qui sopra, poi invia le modifiche a elegra1965.', 'Quale tipo di creatura vince? Scegline due qui sotto, oppure chiedi a Laylaps o all\'Atlas, per esempio "cosa batte Fuoco?". Gli scontri vengono dai file del gioco. Correggili nell\'elenco.', '{a} ha il vantaggio su {b}.', 'Nessuno dei due tipi ha il vantaggio. Uno scontro alla pari.', 'Scegli due tipi diversi.', 'Chi vince?'],
    ru: ['Боевые типы существ', 'Силён против', 'Слаб против', 'Ещё не проверено в бою.', 'Изменено вами.', 'Сбросить', 'Отправить мои изменения elegra1965', 'Скопировано. Вставьте в поле сообщения.', 'Сначала измените тип.', 'В игре всё иначе? Исправьте выше и отправьте изменения elegra1965.', 'Какой тип существа побеждает? Выберите два ниже или спросите Laylaps или Атласа, например «кто побеждает Огонь?». Противостояния взяты из файлов игры. Исправьте любое в списке.', '{a} имеет преимущество над {b}.', 'Ни у одного из типов нет преимущества. Равный бой.', 'Выберите два разных типа.', 'Кто победит?'],
    uk: ['Бойові типи істот', 'Сильний проти', 'Слабкий проти', 'Ще не перевірено в бою.', 'Змінено вами.', 'Скинути', 'Надіслати мої зміни elegra1965', 'Скопійовано. Вставте в поле повідомлення.', 'Спочатку змініть тип.', 'У грі все інакше? Виправте вище та надішліть зміни elegra1965.', 'Який тип істоти перемагає? Виберіть два нижче або запитайте Laylaps чи Атласа, наприклад «хто перемагає Вогонь?». Протистояння взято з файлів гри. Виправте будь-яке в списку.', '{a} має перевагу над {b}.', 'Жоден тип не має переваги. Рівний бій.', 'Виберіть два різні типи.', 'Хто переможе?'],
    'zh-CN': ['生物战斗类型', '克制', '被抵抗', '尚未在战斗中验证。', '已由你修改。', '重置', '把我的修改发给 elegra1965', '已复制。请粘贴到留言框。', '请先修改一个类型。', '和游戏里不一致？请在上方修改，然后把修改发给 elegra1965。', '哪种生物类型更强？在下方选择两种，或问问 Laylaps 或 Atlas，例如“什么克制火？”。克制关系来自游戏文件，可在列表中修改。', '{a} 对 {b} 有优势。', '双方都没有优势，势均力敌。', '请选择两种不同的类型。', '谁会赢？'],
    ja: ['生物バトルのタイプ', '有利', '不利', 'まだバトルで未検証です。', 'あなたが変更しました。', '元に戻す', '変更内容をelegra1965に送る', 'コピーしました。メッセージ欄に貼り付けてください。', '先にタイプを変更してください。', 'ゲームと違う相性がありますか？上で直してから、elegra1965に送ってください。', 'どの生物タイプが勝つ？ 下で2つ選ぶか、Laylaps やアトラスに「火に強いのは？」のように聞いてみてください。相性はゲームファイルのものです。一覧で修正できます。', '{a}は{b}に対して有利です。', 'どちらも有利ではありません。互角です。', '異なる2つのタイプを選んでください。', 'どっちが勝つ？'],
    ko: ['생물 전투 타입', '강함', '약함', '아직 전투에서 확인되지 않았습니다.', '직접 수정한 내용입니다.', '초기화', '변경 내용을 elegra1965에게 보내기', '복사했습니다. 메시지 칸에 붙여넣으세요.', '먼저 타입을 바꾸세요.', '게임과 다른 상성이 있나요? 위에서 고친 뒤 elegra1965에게 보내 주세요.', '어떤 생물 타입이 이길까요? 아래에서 두 개를 고르거나 Laylaps 또는 아틀라스에게 "불에 강한 건?"처럼 물어보세요. 상성은 게임 파일에서 가져왔고 목록에서 수정할 수 있습니다.', '{a}이(가) {b}에 대해 유리합니다.', '어느 쪽도 유리하지 않습니다. 팽팽한 대결입니다.', '서로 다른 두 타입을 고르세요.', '누가 이길까요?']
  };
  /* words that make a question about battles, and ones that rule it out */
  var ASK = {
    en: 'beat|strong|weak|counter|\\bvs\\b|versus|against|battle|fight|effective', es: 'gana|vence|fuerte|debil|contra|combate|batalla|pelea|eficaz',
    de: 'besieg|schlag|stark|schwach|gegen|kampf|effektiv', nl: 'versla|sterk|zwak|tegen|gevecht|effectief', pl: 'pokon|siln|slab|przeciw|walk|skutecz',
    fr: '\\bbat\\b|battre|fort|faible|contre|combat|efficace', 'pt-BR': 'vence|ganha|forte|fraco|contra|batalha|luta|eficaz', it: 'batt|vince|forte|debole|contro|lotta|combatt|efficace',
    ru: 'побежда|побед|бьет|силен|сильн|слаб|против|\\bбой|битв|сражен', uk: 'перемага|перемог|б\'є|сильн|слаб|проти|бій|битв',
    'zh-CN': '克制|打败|战胜|对战|战斗|弱点|强', ja: '強い|弱い|勝て|勝つ|有利|不利|相性|バトル|戦', ko: '이기|이겨|강|약|상성|전투|배틀|상대'
  };
  var NOT = 'sentinel|planet|weather|storm|hazard|shield|weapon';
  var CHART = { en: 'creature|pet|type', es: 'criatura|mascota|tipo', de: 'kreatur|tier|typ', nl: 'wezen|dier|type', pl: 'stworz|zwierz|typ', fr: 'creature|animal|type', 'pt-BR': 'criatura|animal|tipo', it: 'creatur|animal|tipo', ru: 'существ|питом|тип', uk: 'істот|улюблен|тип', 'zh-CN': '生物|宠物|属性|类型', ja: '生物|ペット|タイプ', ko: '생물|펫|타입' };
  /* extra spellings, one entry per type in TYPES order */
  var ALSO = {
    pl: ['tropik', 'mroz', 'ogni|ogien', 'toks', 'pustyn', 'radioaktyw', 'anomal', 'mechanic'],
    ru: ['тропич', 'мороз|лед', 'огнен|огня|огонь', 'токс|ядовит', 'пустын', 'радиоактив', 'аномал', 'механич'],
    uk: ['тропіч', 'мороз|крижан', 'вогн', 'токс|отруй', 'пустел|пустин', 'радіоактив', 'аномал', 'механіч'],
    de: ['tropen', 'eis|frost', 'feuer', 'toxisch|gift', 'wuste', 'radioaktiv', 'anomal|anormal', 'mech|roboter'],
    es: ['tropical', 'hielo', 'fuego', 'toxic', 'desert|desierto', 'radiactiv', 'anomal', 'mecanic'],
    nl: ['tropisch', 'ijzig|ijs', 'vurig|vuur', 'giftig|gif', 'aride|woestijn', 'ioniser|radioactie', 'atypisch', 'mechanisch'],
    ja: ['', '氷', '火', '毒', '', '', '異常', 'メカ'], en: ['', 'ice', '', '', '', '', 'weird', 'mech|robot']
  };
  function fold(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/’/g, "'"); }
  var WIDE = /[぀-ヿ㐀-鿿가-힯]/;
  function words(s) { return fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean); }
  function found(text, lang) {
    var t = fold(text), w = words(text), out = [];
    TYPES.forEach(function (type, i) {
      var list = [NAMES[lang][i], NAMES.en[i]].concat(((ALSO[lang] || [])[i] || '').split('|'), ((ALSO.en || [])[i] || '').split('|'));
      var at = -1;
      list.forEach(function (n) {
        n = fold(n).replace(/^de /, ''); if (!n) return;
        var p = -1;
        if (WIDE.test(n)) p = t.indexOf(n);
        else w.some(function (x) { if (x === n || (n.length > 3 && x.indexOf(n) === 0 && x.length - n.length <= 4) || (x === n + 's')) { p = t.indexOf(x); return true; } return false; });
        if (p >= 0 && (at < 0 || p < at)) at = p;
      });
      if (at >= 0) out.push([at, type]);
    });
    return out.sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  }
  function mine() { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(m) { try { root.localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }
  function row(t) { var m = mine()[t]; return [m && TYPES.indexOf(m[0]) >= 0 ? m[0] : BASE[t][0], m && TYPES.indexOf(m[1]) >= 0 ? m[1] : BASE[t][1]]; }
  function changed(t) { var r = row(t); return r[0] !== BASE[t][0] || r[1] !== BASE[t][1]; }
  function nm(t, lang) { return NAMES[lang][TYPES.indexOf(t)]; }
  function cjk(lang) { return lang === 'zh-CN' || lang === 'ja'; }
  function one(t, lang) {
    var s = L[lang], r = row(t), c = cjk(lang) ? '：' : ': ', sep = cjk(lang) ? '、' : ', ', end = cjk(lang) ? '。' : '. ';
    var by = TYPES.filter(function (x) { return row(x)[0] === t; }).map(function (x) { return nm(x, lang); });
    var low = function (x) { return x.charAt(0).toLowerCase() + x.slice(1); };
    return nm(t, lang) + c + low(s[1]) + ' ' + nm(r[0], lang) + sep + low(s[2]) + ' ' + nm(r[1], lang) + end +
      (by.length ? s[1] + ' ' + nm(t, lang) + c + by.join(sep) + end : '');
  }
  /* who has the advantage when two types meet (strong against / weak against, both directions) */
  function verdict(a, b, lang) {
    var s = L[lang], fill = function (x, y) { return s[11].replace('{a}', nm(x, lang)).replace('{b}', nm(y, lang)); };
    if (a === b) return s[13];
    var advA = row(a)[0] === b || row(b)[1] === a, advB = row(b)[0] === a || row(a)[1] === b;
    return advA && !advB ? fill(a, b) : advB && !advA ? fill(b, a) : s[12];
  }
  function reply(text, lang) {
    var t = fold(text), has = function (src) { return new RegExp(fold(src)).test(t); };
    if (has(NOT) || !has(ASK[lang])) return null;
    var types = found(text, lang), shown = types.slice(0, 2), body;
    if (shown.length) body = shown.map(function (x) { return one(x, lang); }).join('');
    else if (has(CHART[lang]) && /battle|fight|beat|strong|weak|combat|batalla|batalha|kampf|gevecht|walk|lotta|бой|битв|бій|克制|对战|战斗|相性|バトル|상성|전투|배틀/.test(t))
      body = L[lang][1] + (cjk(lang) ? '：' : ': ') + TYPES.map(function (x) { return nm(x, lang) + ' > ' + nm(row(x)[0], lang); }).join(cjk(lang) ? '、' : ', ') + (cjk(lang) ? '。' : '. ');
    else return null;
    if (shown.length === 2 && shown[0] !== shown[1]) body = verdict(shown[0], shown[1], lang) + (cjk(lang) ? '' : ' ') + body;
    var edited = (shown.length ? shown : TYPES).some(changed);
    return body + L[lang][edited ? 4 : 3];
  }
  function appLang() { try { return (root.NMSI && root.NMSI.lang()) || 'en'; } catch (e) { return 'en'; } }
  function answer(text, want) {
    var first = want || appLang(); if (!L[first]) first = 'en';
    return reply(text, first) || (first !== 'en' ? reply(text, 'en') : null);
  }
  root.NMSBattles = { answer: answer, types: TYPES };
  /* battle questions go first wherever recipe answers are already used (Atlas desk and Laylaps) */
  if (root.NMSRecipes) { var recipes = root.NMSRecipes.answer; root.NMSRecipes.answer = function (q, l) { return answer(q, l) || recipes(q, l); }; }

  /* ---------- the folded list on the Atlas tab ---------- */
  function panel() {
    var d = root.document, host = d && d.querySelector('#t-atlas .panel'); if (!host) return;
    var lang = appLang(); if (!L[lang]) lang = 'en';
    var s = L[lang], make = function (tag, cls, text) { var e = d.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    var st = make('style', '', '.bgrid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1fr);gap:4px 6px;align-items:center;overflow-wrap:anywhere}@media(max-width:520px){.bgrid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.bgrid>:first-child{display:none}.bgrid>span{grid-column:1/-1;margin-top:6px}}'); document.head.appendChild(st);
    var box = make('details'); box.id = 'battleBox'; box.style.marginTop = '12px';
    var head = make('summary', '', s[0]); head.style.cssText = 'cursor:pointer;color:#f2a33a;font:700 12px Orbitron,sans-serif;letter-spacing:.14em;text-transform:uppercase'; box.appendChild(head);
    var note = make('div', 'src', s[3]), list = make('div'), msg = make('div', 'src');
    var intro = make('div', 'src', s[10]), who = make('div', 'src', s[14]), vs = make('div'), res = make('div', 'src'), pick = function (v, k) { var e = make('select', 'inp'); e.style.cssText = 'letter-spacing:0;padding:4px 2px;font:500 14px Rajdhani,sans-serif;text-transform:none;min-width:0'; e.setAttribute('aria-label', s[14] + ' ' + k); TYPES.forEach(function (x) { var o = make('option', '', nm(x, lang)); o.value = x; e.appendChild(o); }); e.value = v; return e; };
    var selA = pick('Fire', 1), selB = pick('Frost', 2);
    who.style.cssText = 'margin-top:10px;color:#f2a33a;font-weight:700'; vs.style.cssText = 'display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:6px;align-items:center;margin:4px 0';
    vs.appendChild(selA); vs.appendChild(make('b', '', 'VS')); vs.appendChild(selB); res.setAttribute('role', 'status'); res.style.fontWeight = '700';
    function show() { res.textContent = verdict(selA.value, selB.value, lang); }
    selA.onchange = selB.onchange = show;
    msg.setAttribute('role', 'status');
    function draw() {
      list.textContent = '';
      var grid = make('div'); grid.className = 'bgrid';
      ['', s[1], s[2]].forEach(function (h) { grid.appendChild(make('small', 'src', h)); });
      TYPES.forEach(function (t) {
        grid.appendChild(make('span', '', nm(t, lang) + (changed(t) ? ' *' : '')));
        [0, 1].forEach(function (k) {
          var sel = make('select', 'inp'); sel.style.cssText = 'letter-spacing:0;padding:4px 2px;font:500 14px Rajdhani,sans-serif;text-transform:none;min-width:0';
          sel.setAttribute('aria-label', nm(t, lang) + ' · ' + s[k + 1]);
          TYPES.forEach(function (x) { var o = make('option', '', nm(x, lang)); o.value = x; sel.appendChild(o); });
          sel.value = row(t)[k];
          sel.onchange = function () { var m = mine(), r = row(t); r[k] = sel.value; m[t] = r; if (r[0] === BASE[t][0] && r[1] === BASE[t][1]) delete m[t]; save(m); msg.textContent = ''; draw(); };
          grid.appendChild(sel);
        });
      });
      list.appendChild(grid);
      note.textContent = TYPES.some(changed) ? s[4] : s[3]; show();
    }
    var btns = make('div', 'btns'), reset = make('button', 'btn', s[5]), tell = make('button', 'btn', s[6]);
    reset.id = 'battleReset'; tell.id = 'battleTell';
    reset.onclick = function () { save({}); msg.textContent = ''; draw(); };
    tell.onclick = function () {
      var diff = TYPES.filter(changed).map(function (t) { var r = row(t); return t + ': strong against ' + r[0] + ', weak against ' + r[1] + ' (app says ' + BASE[t][0] + ' / ' + BASE[t][1] + ')'; });
      if (!diff.length) { msg.textContent = s[8]; return; }
      var text = 'Battle type correction (NMS Companion)\n' + diff.join('\n');
      Promise.resolve(root.navigator.clipboard.writeText(text)).then(function () {
        msg.textContent = s[7];
        root.open('https://companion.nomansskyhub.app/?feedback=1', '_blank');
      }, function () { msg.textContent = text; });
    };
    btns.appendChild(reset); btns.appendChild(tell);
    [intro, who, vs, res, note, list, make('div', 'src', s[9]), btns, msg].forEach(function (e) { box.appendChild(e); });
    host.appendChild(box); draw();
  }
  if (root.document) { if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', panel); else panel(); }
  if (typeof module !== 'undefined') module.exports = root.NMSBattles;
})(typeof window !== 'undefined' ? window : globalThis);
