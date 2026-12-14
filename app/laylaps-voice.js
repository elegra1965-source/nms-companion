/* Laylaps voice: offline voice commands (Vosk, plus Whisper for what is said after the button, runs on this computer, audio never leaves the device).
   Push-to-talk (Alt+Shift+L / menu) and an optional always-listening "Hey Laylaps" mode (off by default). */
(function(){
'use strict';
var B=window.nmscBridge;
if(!B||!B.voiceModelUrl)return;
var PHRASES={
  sleep:['go to sleep','sleep','good night','goodnight','time to sleep'],
  wake:['wake up','wake','good morning'],
  exp:['expedition','the expedition','what is the expedition','when does the expedition end','how long is left','how long left'],
  dial:['open the portal','open the dialer','open dialer','portal dialer','the dialer','dialer','open the dialler','the dialler','dialler','open portal','the portal'],
  atlas:['open atlas','open the atlas','ask the atlas','atlas'],
  note:['open the catalogue','open catalogue','the catalogue','catalogue','open the catalog','catalog'],
  tip:['tell me a tip','give me a tip','a tip','tip'],
  lore:['tell me something','tell me a story','tell me lore','say something','talk to me'],
  hi:['hello','hi','hey','hello there','are you there'],
  thx:['thank you','thanks'],
  stop:['stop listening','stop','cancel','never mind'],
  help:['what can i say','what can you do','help','help me']
};
var PH_EN=PHRASES;
var LANGP={'pt-BR':{
  phrases:{
    sleep:['vai dormir','dormir','boa noite','hora de dormir'],
    wake:['acorda','acordar','bom dia'],
    exp:['expedição','a expedição','qual é a expedição','quando termina a expedição','quanto tempo falta'],
    dial:['abrir o discador','abrir discador','discador de portal','o discador','discador'],
    atlas:['abrir o atlas','abrir atlas','perguntar ao atlas','atlas'],
    note:['abrir o catálogo','abrir catálogo','o catálogo','catálogo'],
    tip:['me dá uma dica','dá uma dica','uma dica','dica'],
    lore:['me conta algo','conta uma história','me conta uma história','fala comigo','diz alguma coisa'],
    hi:['olá','oi','ei','olá você','tem alguém aí'],
    thx:['obrigado','obrigada','valeu'],
    stop:['parar de ouvir','parar','cancelar','esquece'],
    help:['o que posso dizer','o que você faz','ajuda','me ajuda']
  },
  wake:['ei','ok','okay','oi']
},
'es':{phrases:{
    sleep:['a dormir','ve a dormir','buenas noches','hora de dormir'],
    wake:['despierta','despertar','buenos días'],
    exp:['expedición','la expedición','cuál es la expedición','cuándo termina la expedición','cuánto tiempo queda'],
    dial:['abrir el marcador','abre el marcador','marcador de portal','el marcador','marcador'],
    atlas:['abrir atlas','abre el atlas','preguntar al atlas','atlas'],
    note:['abrir el catálogo','abre el catálogo','el catálogo','catálogo'],
    tip:['dame un consejo','un consejo','consejo'],
    lore:['cuéntame algo','cuéntame una historia','háblame','di algo'],
    hi:['hola','hola ahí','estás ahí'],
    thx:['gracias','muchas gracias'],
    stop:['deja de escuchar','parar','cancelar','olvídalo'],
    help:['qué puedo decir','qué puedes hacer','ayuda','ayúdame']},
  wake:['oye','hola','ey','okay']},
'de':{phrases:{
    sleep:['geh schlafen','schlafen','gute nacht','zeit zum schlafen'],
    wake:['wach auf','aufwachen','guten morgen'],
    exp:['expedition','die expedition','wie ist die expedition','wann endet die expedition','wie lange noch'],
    dial:['öffne den wähler','wähler öffnen','portal wähler','der wähler','wähler'],
    atlas:['öffne den atlas','atlas öffnen','frag den atlas','atlas'],
    note:['öffne den katalog','katalog öffnen','der katalog','katalog'],
    tip:['gib mir einen tipp','einen tipp','tipp'],
    lore:['erzähl mir was','erzähl mir eine geschichte','sprich mit mir','sag etwas'],
    hi:['hallo','hi','hallo du','bist du da'],
    thx:['danke','vielen dank'],
    stop:['hör auf zuzuhören','stopp','abbrechen','vergiss es'],
    help:['was kann ich sagen','was kannst du','hilfe','hilf mir']},
  wake:['hey','hallo','okay']},
'nl':{phrases:{
    sleep:['ga slapen','slapen','goedenacht','tijd om te slapen'],
    wake:['word wakker','wakker worden','goedemorgen'],
    exp:['expeditie','de expeditie','wat is de expeditie','wanneer eindigt de expeditie','hoe lang nog'],
    dial:['open de kiezer','kiezer openen','portaal kiezer','de kiezer','kiezer'],
    atlas:['open de atlas','atlas openen','vraag het de atlas','atlas'],
    note:['open de catalogus','catalogus openen','de catalogus','catalogus'],
    tip:['geef me een tip','een tip','tip'],
    lore:['vertel me iets','vertel me een verhaal','praat met me','zeg iets'],
    hi:['hallo','hoi','hallo daar','ben je daar'],
    thx:['dank je','bedankt','dankjewel'],
    stop:['stop met luisteren','stop','annuleren','laat maar'],
    help:['wat kan ik zeggen','wat kun je','help','help me']},
  wake:['hé','hallo','oké']},
'pl':{phrases:{
    sleep:['idź spać','spać','dobranoc','czas spać'],
    wake:['obudź się','obudzić','dzień dobry'],
    exp:['ekspedycja','ekspedycję','jaka jest ekspedycja','kiedy kończy się ekspedycja','ile jeszcze zostało'],
    dial:['otwórz wybieracz','wybieracz','wybieracz portali','otwórz wybieracz portali'],
    atlas:['otwórz atlas','zapytaj atlas','atlas'],
    note:['otwórz katalog','katalog','ten katalog'],
    tip:['daj mi wskazówkę','wskazówka','wskazówkę'],
    lore:['opowiedz mi coś','opowiedz historię','porozmawiaj ze mną','powiedz coś'],
    hi:['cześć','witaj','halo','jesteś tam'],
    thx:['dziękuję','dzięki'],
    stop:['przestań słuchać','stop','anuluj','zapomnij'],
    help:['co mogę powiedzieć','co potrafisz','pomoc','pomóż mi']},
  wake:['hej','cześć','okej']},
'fr':{phrases:{
    sleep:['va dormir','dormir','bonne nuit','heure de dormir'],
    wake:['réveille toi','se réveiller','bonjour'],
    exp:['expédition','quelle expédition','quand finit expédition','combien de temps reste'],
    dial:['ouvre le composeur','ouvrir le composeur','composeur de portail','le composeur','composeur'],
    atlas:['ouvre atlas','demande à atlas','atlas'],
    note:['ouvre le catalogue','ouvrir le catalogue','le catalogue','catalogue'],
    tip:['donne moi un conseil','un conseil','conseil'],
    lore:['raconte moi quelque chose','raconte moi une histoire','parle moi','dis quelque chose'],
    hi:['salut','allô','es tu là'],
    thx:['merci','merci beaucoup'],
    stop:['arrête','stop','annuler','laisse tomber'],
    help:['que puis je dire','que sais tu faire','aide','aide moi']},
  wake:['salut','ok','okay','hé']},
'it':{phrases:{
    sleep:['vai a dormire','dormire','buonanotte','ora di dormire'],
    wake:['svegliati','svegliarsi','buongiorno'],
    exp:['spedizione','la spedizione','qual è la spedizione','quando finisce la spedizione','quanto tempo manca'],
    dial:['apri il compositore','apri compositore','compositore di portali','il compositore','compositore'],
    atlas:['apri atlas','chiedi ad atlas','atlas'],
    note:['apri il catalogo','apri catalogo','il catalogo','catalogo'],
    tip:['dammi un consiglio','un consiglio','consiglio'],
    lore:['dimmi qualcosa','raccontami una storia','parlami','di qualcosa'],
    hi:['ciao','salve','ehi','ci sei'],
    thx:['grazie','grazie mille'],
    stop:['smetti di ascoltare','basta','annulla','lascia stare'],
    help:['cosa posso dire','cosa sai fare','aiuto','aiutami']},
  wake:['ehi','ciao','ok','okay']},
'ru':{phrases:{
    sleep:['иди спать','спать','спокойной ночи','пора спать'],
    wake:['проснись','просыпайся','доброе утро'],
    exp:['экспедиция','что за экспедиция','какая экспедиция','когда закончится экспедиция','сколько осталось'],
    dial:['открой набор порталов','открой набор','набор порталов','набор'],
    atlas:['открой атлас','спроси атлас','атлас'],
    note:['открой каталог','каталог'],
    tip:['дай совет','совет'],
    lore:['расскажи что нибудь','расскажи историю','поговори со мной'],
    hi:['привет','здравствуй','ты здесь'],
    thx:['спасибо','большое спасибо'],
    stop:['хватит слушать','стоп','отмена','не важно'],
    help:['что я могу сказать','что ты умеешь','помощь','помоги мне']},
  wake:['эй','привет','окей']},
'uk':{phrases:{
    sleep:['іди спати','спати','на добраніч','час спати'],
    wake:['прокинься','прокидайся','доброго ранку'],
    exp:['експедиція','що за експедиція','яка експедиція','коли закінчиться експедиція','скільки залишилось'],
    dial:['відкрий набір порталів','відкрий набір','набір порталів','набір'],
    atlas:['відкрий атлас','запитай атлас','атлас'],
    note:['відкрий каталог','каталог'],
    tip:['дай пораду','пораду','порада'],
    lore:['розкажи щось','розкажи історію','поговори зі мною'],
    hi:['привіт','вітаю','ти тут'],
    thx:['дякую','щиро дякую'],
    stop:['досить слухати','стоп','скасувати','неважливо'],
    help:['що я можу сказати','що ти вмієш','допомога','допоможи мені']},
  wake:['гей','привіт','окей']},
'zh-CN':{phrases:{
    sleep:['去 睡觉','睡觉','晚安','该 睡觉 了'],
    wake:['醒醒','醒来','早上 好'],
    exp:['远征','当前 远征','远征 什么 时候 结束','还 剩 多久'],
    dial:['打开 拨号器','拨号器','传送门 拨号器'],
    atlas:['打开 阿特拉斯','问 阿特拉斯','阿特拉斯'],
    note:['打开 目录','目录'],
    tip:['给 我 一个 提示','提示'],
    lore:['告诉 我 点 什么','讲 个 故事','跟 我 说话'],
    hi:['你好','嗨','你 在 吗'],
    thx:['谢谢','多谢'],
    stop:['停止 聆听','停止','取消','算了'],
    help:['我 能 说 什么','你 会 什么','帮助','帮 我']},
  wake:['嘿','你好']},
'ja':{phrases:{
    sleep:['寝て','おやすみ','寝る 時間 です'],
    wake:['起きて','おはよう'],
    exp:['遠征','遠征 は','遠征 は いつ 終わる','あと どれ くらい'],
    dial:['ダイヤラー を 開いて','ダイヤラー'],
    atlas:['アトラス を 開いて','アトラス に 聞いて','アトラス'],
    note:['カタログ を 開いて','カタログ'],
    tip:['ヒント を 教えて','ヒント'],
    lore:['何 か 話して','物語 を 聞かせて','話しかけて'],
    hi:['こんにちは','やあ','いる'],
    thx:['ありがとう','どうも'],
    stop:['聞く の を やめて','ストップ','キャンセル','もう いい'],
    help:['何 が 言える','何 が できる','ヘルプ','助けて']},
  wake:['ねえ','ちょっと']},
'ko':{phrases:{
    sleep:['자러 가','잘 자','잠 자'],
    wake:['일어나','깨어나','좋은 아침'],
    exp:['원정','원정이 뭐야','원정 언제 끝나','얼마나 남았어'],
    dial:['다이얼러 열어','다이얼러'],
    atlas:['아틀라스 열어','아틀라스에게 물어봐','아틀라스'],
    note:['카탈로그 열어','카탈로그'],
    tip:['팁 알려줘','팁'],
    lore:['뭐라도 말해줘','이야기 해줘','나한테 말해'],
    hi:['안녕','안녕하세요','거기 있어'],
    thx:['고마워','감사합니다'],
    stop:['그만 들어','멈춰','취소','신경 쓰지 마'],
    help:['뭐라고 말할 수 있어','뭘 할 수 있어','도움말','도와줘']},
  wake:['야','저기','오케이']}};
var CMDS,GRAM_PTT,GRAM_ALW,WAKE_RE,VL='en';
function vlang(){try{var c=window.NMSI&&NMSI.lang();if(c&&LANGP[c])return c;}catch(e){}return 'en';}
function applyLang(l){
  VL=LANGP[l]?l:'en';
  PHRASES=VL==='en'?PH_EN:LANGP[VL].phrases;
  var ww=VL==='en'?['hey','okay']:LANGP[VL].wake;
  CMDS=[];Object.keys(PHRASES).forEach(function(k){PHRASES[k].forEach(function(p){CMDS.push(p);});});
  GRAM_PTT=['[unk]'].concat(CMDS);
  /* wake: a greeting then the name (heard as lay laps, or as an unknown word) */
  var WAKE=[];ww.forEach(function(w){WAKE.push(w+' [unk]',w+' lay laps',w+' lay lap');});
  GRAM_ALW=['[unk]'].concat(CMDS,WAKE);WAKE.forEach(function(w){CMDS.forEach(function(c){GRAM_ALW.push(w+' '+c);});});
  WAKE_RE=new RegExp('^('+ww.join('|')+')\\s+(\\[unk\\]|lay laps?|lay lap)(\\s|$)');
  if(window.LAYVOICE)window.LAYVOICE.grammar=GRAM_PTT;
}
applyLang('en');
function tr(t,v){try{if(window.NMSI)return NMSI.T(t,v);}catch(e){}return v?t.replace(/\{(\w+)\}/g,function(m,k){return v[k];}):t;}
var LISTEN_MS=8000,IDLE_FREE_MS=120000,HANG_MS=1200,THR=0.012;
var KEY='nmsc_voice_always';
var model=null,modelLang='',loading=null,sess=null,starting=false,armed=false,armT=0,armT2=0,freeT=0;
function lsGet(){try{return JSON.parse(localStorage.getItem(KEY)||'false')===true;}catch(e){return false;}}
function lsSet(v){try{localStorage.setItem(KEY,JSON.stringify(!!v));}catch(e){}}
function nm(){try{var s=JSON.parse(localStorage.getItem('nmsc_lay')||'{}');return (s.name||'').trim()||'Traveller';}catch(e){return 'Traveller';}}
function rnd(a){return a[Math.random()*a.length|0];}
function comp(){return document.body.classList.contains('comp');}
function say(t,v){try{window.__stick=false;var x=tr(t,Object.assign({n:nm()},v||{}));sentBubble('',x);if(window.LAYSPEAK)LAYSPEAK(x);}catch(e){}}
function clean(t){return String(t||'').replace(/\[unk\]/g,' ').replace(/\s+/g,' ').trim();}
function css(){if(document.getElementById('lvCss'))return;var s=document.createElement('style');s.id='lvCss';
  s.textContent='@keyframes lvPulse{0%,100%{filter:drop-shadow(0 0 4px rgba(89,227,255,.35));}50%{filter:drop-shadow(0 0 16px rgba(89,227,255,.95));}}'+
  '@keyframes lvIdle{0%,100%{filter:drop-shadow(0 0 2px rgba(89,227,255,.15));}50%{filter:drop-shadow(0 0 7px rgba(89,227,255,.5));}}'+
  'body.lvalways:not(.lvoice) #sent{animation:lvIdle 3.4s ease-in-out infinite;}'+
  'body.lvoice #sent{animation:lvPulse 1s ease-in-out infinite;}'+
  '@keyframes lvDots{0%{content:"";}25%{content:".";}50%{content:"..";}75%{content:"...";}}'+
  'body.lvoice #bub .al2.lvl::after{content:"";animation:lvDots 1.2s steps(1) infinite;}';
  document.head.appendChild(s);}
function bubbleLive(t){t=tr(t);try{window.__stick=true;sentBubble('',t,true);var b=document.querySelector('#bub .al2');if(b){try{clearInterval(typT);}catch(e){}b.textContent=t;b.classList.add('lvl');}}catch(e){}}
function bubbleHeard(t){try{var b=document.querySelector('#bub .al2');if(b){try{clearInterval(typT);}catch(e){}b.classList.remove('lvl');b.textContent='“'+t+'”';}}catch(e){}}
async function ensureModel(){
  var want=vlang();
  if(model&&modelLang===want)return model;
  if(model){try{model.terminate();}catch(e){}model=null;}
  if(loading)return loading;
  loading=(async function(){
    if(want!=='en'&&B.on&&!ensureModel.dlOn){ensureModel.dlOn=1;B.on('voice-dl',function(d){if(comp()&&d&&d.pct!=null)bubbleLive(tr('Downloading my ears ({p}%)',{p:d.pct}));});}
    var url=await B.voiceModelUrl(want);
    if(!url&&want!=='en'){throw new Error('nodl');}
    if(!url)throw new Error('nomodel');
    if(!window.Vosk)throw new Error('novosk');
    var m=await window.Vosk.createModel(url);
    model=m;modelLang=want;applyLang(want);return m;
  })();
  try{return await loading;}finally{loading=null;}
}
function freeSoon(){clearTimeout(freeT);if(sess)return;freeT=setTimeout(function(){if(!sess&&model){try{model.terminate();}catch(e){}model=null;}},IDLE_FREE_MS);}
function endSession(s){
  if(!s||s.dead)return;s.dead=true;
  try{if(s.proc){s.proc.onaudioprocess=null;s.proc.disconnect();}}catch(e){}
  try{if(s.src)s.src.disconnect();}catch(e){}
  try{if(s.stream)s.stream.getTracks().forEach(function(t){t.stop();});}catch(e){}
  try{if(s.ctx)s.ctx.close();}catch(e){}
  try{if(s.rec)s.rec.remove();}catch(e){}
  if(sess===s)sess=null;
  disarm();freeSoon();
}
function disarm(){armed=false;clearTimeout(armT);clearTimeout(armT2);document.body.classList.remove('lvoice');window.__stick=false;}
function arm(ms){
  armed=true;document.body.classList.add('lvoice');bubbleLive('Listening');
  clearTimeout(armT);clearTimeout(armT2);
  armT=setTimeout(function(){
    if(!armed)return;
    if(sess&&!sess.always&&ears){var s0=sess;if(s0.wait)return;whenQuiet(s0,function(){decide(s0,'');});return;}
    try{if(sess&&sess.rec)sess.rec.retrieveFinalResult();}catch(e){}
    armT2=setTimeout(function(){
      if(!armed)return;
      var s=sess;if(s&&s.wait)return;disarm();say('I heard nothing, {n}.');
      if(s&&!s.always)endSession(s);
    },900);
  },ms);
}
/* A command is only a command when it is the whole of what was said (plus polite little words).
   "How do I stop sentinels" is a question, not "stop". */
var FILL={en:'please laylaps lay laps hey ok okay now then can could would will you just me for so um uh mate the a an my to',
'pt-BR':'por favor agora pode poderia você me o a os as um uma então aí laylaps',es:'por favor ahora puedes podrías me el la los las un una pues laylaps',
de:'bitte jetzt mal kannst könntest du mir mich doch der die das den ein eine einen laylaps',nl:'alsjeblieft alstublieft nu even eens kun je jij me de het een laylaps',
pl:'proszę teraz możesz mógłbyś mi mnie no laylaps',fr:"s'il te plaît stp maintenant peux tu moi le la les un une donc laylaps",it:'per favore adesso ora puoi potresti mi il lo la i le un una dai laylaps',
ru:'пожалуйста сейчас можешь ты мне ну лайлапс',uk:'будь ласка зараз можеш ти мені ну лайлапс',ko:'좀 지금 부탁해 제발 레이랩스 줘 주세요',
'zh-CN':'请 帮我 一下 吧 啊 呢 现在 给我',ja:'ください 下さい お願いします お願い ね よ 今 して'};
var MORE_EN={exp:["what's the expedition",'what is the current expedition','current expedition','what expedition is on','what expedition is it','how long is left on the expedition','when does it end'],
  note:['open the catalog'],stop:['stop it','be quiet','quiet'],sleep:['go sleep','sleep now'],thx:['thank you very much','thanks a lot'],help:['what can i ask','what can i ask you']};
var ORDER=['help','stop','sleep','wake','dial','atlas','note','exp','tip','lore','thx','hi'];
function cjk(){return VL==='zh-CN'||VL==='ja';}
function bare(t){
  var f=(FILL[VL]||'').split(' ');
  if(cjk()){var x=t.replace(/\s+/g,'');f.sort(function(a,b){return b.length-a.length;}).forEach(function(w){if(w)x=x.split(w).join('');});return x;}
  return t.split(' ').filter(function(w){return w&&f.indexOf(w)<0;}).join(' ');
}
function match(text){
  var raw=String(text||'');
  /* the small ears mark words they do not know: two or more means this was a sentence, not a command */
  if((raw.match(/\[unk\]/g)||[]).length>=2)return null;
  var t=clean(raw).toLowerCase().replace(/’/g,"'").replace(/[.,!?;:"。，！？、¿¡]/g,' ').replace(/\s+/g,' ').trim();
  if(!t)return null;
  var join=function(x){return cjk()?x.replace(/\s+/g,''):x;},T1=join(t),T2=bare(t);
  var list=function(k){return PHRASES[k].concat(VL==='en'?MORE_EN[k]||[]:[]);};
  var i,j,ps;
  for(i=0;i<ORDER.length;i++){ps=list(ORDER[i]);for(j=0;j<ps.length;j++)if(join(ps[j])===T1)return ORDER[i];}
  if(!T2)return null;
  for(i=0;i<ORDER.length;i++){ps=list(ORDER[i]);for(j=0;j<ps.length;j++){var b=bare(ps[j]);if(b&&b===T2)return ORDER[i];}}
  return null;
}
/* the small model may only fill in for the better ears when what they heard is about as short as a command */
function shortSaid(h){h=String(h||'').trim();return !h||(cjk()?h.replace(/\s+/g,'').length<=8:h.split(' ').length<=4);}
function expText(){
  try{var l=data&&data.live;if(!l)return tr('No expedition is live right now, {n}.',{n:nm()});
    var ms=l.end-nowMs();if(ms<=0)return tr('{x} has ended, {n}.',{x:l.name,n:nm()});
    var d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);
    var t=(d?d+' '+tr(d===1?'day':'days')+' ':'')+h+' '+tr(h===1?'hour':'hours')+(d?'':' '+m+' '+tr('min'));
    return tr('{x} ends in {t}, {n}.',{x:l.name,t:t,n:nm()});
  }catch(e){return tr('I cannot read the expedition clock just now.');}
}
function openV(v){try{if(window.__openView)window.__openView(v);else if(typeof tab==='function')tab(v);}catch(e){}}
function act(cmd){
  var n=nm();
  switch(cmd){
    case 'sleep':say(rnd(['Goodnight, {n}. I will dream of portals.','Resting my sensors, {n}. Call me when you need me.']));setTimeout(function(){try{LAY.sleepNow();}catch(e){}},2600);break;
    case 'wake':if(LAY.asleep())LAY.wake();else say(rnd(['I am awake, {n}.','Already awake and scanning, {n}.']));break;
    case 'exp':say(expText());break;
    case 'dial':say('Opening the Portal Dialer.');openV('dial');break;
    case 'atlas':say('Opening the Atlas.');openV('atlas');break;
    case 'note':say('Opening your Catalogue.');openV('note');break;
    case 'tip':case 'lore':if(LAY.asleep())LAY.wake();else{try{LAY.say();}catch(e){}}break;
    case 'hi':say(rnd(['Hello, {n}. I am listening.','Hello, {n}. Ready when you are.','Traveller {n}. Good to hear you.']));break;
    case 'thx':say(rnd(['Any time, {n}.','My pleasure, {n}.']));break;
    case 'stop':say('Listening stopped.');break;
    case 'help':say('Here is what you can say, {n}.');setTimeout(help,900);break;
  }
}
function help(){
  if(document.querySelector('[data-lvhelp]'))return;
  applyLang(vlang());
  var P=PHRASES,pk=function(k,i){return P[k][i];};
  var L=VL==='en'?[['go to sleep','wake up'],['what is the expedition'],['open the portal','open the atlas','open the catalogue'],['tell me a tip','tell me something'],['hello','thank you','stop listening','what can I say']]
    :[[pk('sleep',0),pk('wake',0)],[pk('exp',2)],[pk('dial',0),pk('atlas',0),pk('note',0)],[pk('tip',0),pk('lore',0)],[pk('hi',0),pk('thx',0),pk('stop',0),pk('help',0)]];
  if(VL==='zh-CN'||VL==='ja')L=L.map(function(g){return g.map(function(x){return x.replace(/\s+/g,'');});});
  if(comp()){say(tr('You can say:')+' '+L.map(function(g){return g.join(', ');}).join(', ')+'.');return;}
  var w=document.createElement('div');w.id='layWiz';w.setAttribute('data-lvhelp','1');
  var p=document.createElement('div');p.className='panel';
  p.innerHTML='<div class="kick al">WHAT YOU CAN SAY</div><div class="src">Press Alt+Shift+L, or say Hey Laylaps first if Always listening is on.</div>';
  var ul=document.createElement('ul');ul.style.cssText='margin:8px 0 0 18px;padding:0;font-size:14px;line-height:1.5';
  L.forEach(function(g){var li=document.createElement('li');li.textContent=g.join(' \u00b7 ');ul.appendChild(li);});p.appendChild(ul);
  var n=document.createElement('div');n.className='src';n.style.marginTop='8px';n.textContent='Voice runs on your computer and nothing is recorded or sent.';p.appendChild(n);
  var bt=document.createElement('div');bt.className='btns';var rb=document.createElement('button');rb.className='btn';rb.textContent='REPORT A VOICE PROBLEM';rb.onclick=function(){window.layScan?layScan.close(w):w.remove();setTimeout(report,900);};var b=document.createElement('button');b.className='btn';b.textContent='ACKNOWLEDGED';b.onclick=function(){window.layScan?layScan.close(w):w.remove();};bt.appendChild(rb);bt.appendChild(b);p.appendChild(bt);w.appendChild(p);
  var show=function(){window.layScan?layScan.open(w):document.body.appendChild(w);};
  if(comp()&&window.fxAlert)window.fxAlert(show);else show();
}

var DID=['Heard nothing','Heard the wrong words','Did the wrong thing','Did nothing','The speech model would not download','Something else'];
var EXP=['Go to sleep','Wake up','Tell me the expedition','Open the Dialer','Open the Atlas','Open the Catalogue','Tell me a tip','Say something','Greet me','Say thank you back','Stop listening','Show what I can say','Something else'];
function report(){
  if(document.querySelector('[data-lvrep]'))return;
  var w=document.createElement('div');w.id='layWiz';w.setAttribute('data-lvrep','1');
  var p=document.createElement('div');p.className='panel';
  var h=document.createElement('div');h.className='kick al';h.textContent='REPORT A VOICE PROBLEM';p.appendChild(h);
  var intro=document.createElement('div');intro.className='src';intro.textContent='Tell me what happened and I will write the report for you. It opens on the website, where you can read it before sending. Nothing is sent from the app.';p.appendChild(intro);
  var mk=function(lbl){var d=document.createElement('div');d.style.marginTop='10px';var l=document.createElement('div');l.className='src';l.textContent=lbl;d.appendChild(l);p.appendChild(d);return d;};
  var d1=mk('What did you say or try?');var inp=document.createElement('input');inp.className='inp';inp.style.width='100%';inp.maxLength=120;d1.appendChild(inp);
  var sel=function(lbl,arr){var d=mk(lbl);var e=document.createElement('select');e.className='inp';e.style.width='100%';arr.forEach(function(x,i){var o=document.createElement('option');o.value=x;o.textContent=tr(x);e.appendChild(o);});d.appendChild(e);return e;};
  var s2=sel('What did Laylaps do?',DID),s3=sel('What did you expect?',EXP);
  var bt=document.createElement('div');bt.className='btns';
  var go=document.createElement('button');go.className='btn pri';go.textContent='OPEN THE FEEDBACK FORM';
  go.onclick=function(){
    var l=vlang();var t='VOICE PROBLEM\nLanguage: '+l+'\nI said or tried: '+(inp.value.trim()||'(not written)')+'\nLaylaps heard: '+(LAST.heard||'(nothing recorded)')+(LAST.cmd?' (matched: '+LAST.cmd+')':LAST.heard?' (no match)':'')+'\nLaylaps did: '+s2.value+'\nI expected: '+s3.value+'\n';
    try{window.open('https://companion.nomansskyhub.app/?feedback=1&fbtype=bug&fbtext='+encodeURIComponent(t.slice(0,900)),'_blank');}catch(e){}
    window.layScan?layScan.close(w):w.remove();};
  var no=document.createElement('button');no.className='btn';no.textContent='CANCEL';no.onclick=function(){window.layScan?layScan.close(w):w.remove();};
  bt.appendChild(go);bt.appendChild(no);p.appendChild(bt);w.appendChild(p);
  var show=function(){window.layScan?layScan.open(w):document.body.appendChild(w);};
  if(comp()&&window.fxAlert)window.fxAlert(show);else show();
}
function finish(s,txt,cmd){
  disarm();bubbleHeard(txt);
  setTimeout(function(){act(cmd);},900);
  if(!s.always)endSession(s);
}
var LAST={heard:'',cmd:''};
/* Better ears (Whisper, in ears.js): used for everything said to Laylaps and the Atlas, once the user has said yes to the
   download. The small Vosk model only listens out for the name "Hey Laylaps" and is the fallback without them. */
var ears=false,earsBusy=false,earsFailed=false,ECH='nmsc_ears';
var EMAP={'pt-BR':'pt','zh-CN':'zh'};
function earsLang(){var l=vlang();return EMAP[l]||l;}
function choice(){try{return localStorage.getItem(ECH)||'';}catch(e){return '';}}
function setChoice(v){try{localStorage.setItem(ECH,v);}catch(e){}}
function earsEvent(){window.dispatchEvent(new CustomEvent('ears',{detail:{ready:ears,busy:earsBusy}}));}
async function earsCheck(){if(!ears&&B.earsStatus){try{if(await B.earsStatus()){ears=true;earsEvent();}}catch(e){}}return ears;}
async function earsWant(){
  if(ears||earsBusy||!B.earsStatus)return;
  earsBusy=true;earsFailed=false;earsEvent();
  try{
    if(await B.earsStatus()){ears=true;return;}
    if(comp())say('I am downloading better ears, {n}. About 150 MB, one time.');
    ears=(await B.earsGet())===true;earsFailed=!ears;
    if(comp())say(ears?'Better ears are ready, {n}.':'Better ears did not download. I will try again next time.');
  }catch(e){earsFailed=true;}finally{earsBusy=false;earsEvent();}
}
function earsBusyText(){return tr('Better ears are still downloading, {n}. Try again when they are ready.',{n:nm()});}
/* asks before the first download. onDone(yes) runs after the choice */
var ASK='nmsc_askears',pending=false;
/* The small Laylaps window has no room for this, and changing window reloads the page: note where to go back to, open the
   full window, and ask there. */
async function earsAsk(onDone){
  if(document.querySelector('[data-lvears]'))return;
  if(comp()&&window.__setMode){try{localStorage.setItem(ASK,'1');}catch(e){}await window.__setMode('full');return;}
  if(document.getElementById('layWiz')){if(!pending){pending=true;setTimeout(function(){pending=false;earsAsk(onDone);},1500);}return;} /* never on top of another question */
  var back=false;try{back=localStorage.getItem(ASK)==='1';localStorage.removeItem(ASK);}catch(e){}
  var w=document.createElement('div');w.id='layWiz';w.setAttribute('data-lvears','1');
  var p=document.createElement('div');p.className='panel';
  var mk=function(cls,text){var d=document.createElement('div');d.className=cls;d.style.marginTop='8px';d.textContent=text;p.appendChild(d);return d;};
  mk('kick al',tr('BETTER EARS'));
  mk('src',tr('To understand you properly, {n}, Laylaps needs to download better ears. About 150 MB, one time.',{n:nm()}));
  mk('src',tr('Your voice stays on your computer.'));
  var bt=document.createElement('div');bt.className='btns';
  var done=async function(yes){
    setChoice(yes?'yes':'no');window.layScan?layScan.close(w):w.remove();
    if(yes)earsWant();
    if(back&&window.__setMode){await window.__setMode('comp');return;}
    if(onDone)onDone(yes);
  };
  var y=document.createElement('button');y.className='btn pri';y.textContent=tr('DOWNLOAD');y.onclick=function(){done(true);};
  /* "not now" gets one more look: what you lose, and both ways forward */
  var x=document.createElement('button');x.className='btn';x.textContent=tr('NOT NOW');x.onclick=function(){
    while(p.children.length>1)p.removeChild(p.lastChild);
    mk('src',tr('Voice will still work, but not as well.'));
    mk('src',tr('You can download them later on the Atlas tab.'));
    var b2=document.createElement('div');b2.className='btns';
    var c=document.createElement('button');c.className='btn pri';c.textContent=tr('CONTINUE');c.onclick=function(){done(false);};
    var d=document.createElement('button');d.className='btn';d.textContent=tr('DOWNLOAD');d.onclick=function(){done(true);};
    b2.appendChild(c);b2.appendChild(d);p.appendChild(b2);
  };
  bt.appendChild(y);bt.appendChild(x);p.appendChild(bt);w.appendChild(p);
  window.layScan?layScan.open(w):document.body.appendChild(w);
}
/* true = carry on and listen now */
async function gate(){
  if(!B.earsStatus||await earsCheck())return true;
  if(earsBusy){if(comp())say('Better ears are still downloading, {n}. Try again when they are ready.');return false;}
  var c=choice();
  if(c==='no')return true;
  if(c==='yes'){var failed=earsFailed;earsWant();return failed;} /* after a failed download, listen with the small ears while it retries */
  earsAsk();
  return false;
}
/* arrived in the full window from the small one, to be asked */
setTimeout(function(){try{if(!comp()&&localStorage.getItem(ASK)==='1'){if(choice())localStorage.removeItem(ASK);else earsAsk();}}catch(e){}},1200);
function keep(buf,chunk){if(buf.n<buf.max){buf.parts.push(new Float32Array(chunk));buf.n+=chunk.length;}}
async function heardBy(buf){
  if(!ears||!buf.n)return '';
  var all=new Float32Array(buf.n),at=0;buf.parts.forEach(function(p){all.set(p,at);at+=p.length;});
  try{return String(await B.earsText({samples:all,rate:buf.rate,lang:earsLang()})||'').trim();}catch(e){return '';}
}
function plain(t){return String(t||'').toLowerCase().replace(/\u2019/g,"'").replace(/[.,!?;:"\u201c\u201d\u3002\uff0c\uff01\uff1f\u3001]/g,' ').replace(/\s+/g,' ').trim();}
/* take "hey laylaps" off the front of what was heard */
function stripName(t){
  var ws=String(t||'').replace(/-/g,' ').replace(/\s+/g,' ').trim().split(' ');
  var hi=['hey','okay','ok','hay','hi','a'].concat(VL==='en'?[]:LANGP[VL].wake);
  if(ws.length&&hi.indexOf(ws[0])>-1)ws.shift();
  if(ws.length&&/^(l|л|라|레|レ|ラ)/.test(ws[0])){ws.shift();if(ws.length&&/^(laps?|lapse|лапс|랩|ラップ)/.test(ws[0]))ws.shift();}
  return ws.join(' ');
}
function newBuf(rate){return {parts:[],n:0,max:rate*20,rate:rate};}
function notACommand(txt){
  disarm();
  if(txt){bubbleHeard(txt);setTimeout(function(){window.__layAsk(txt);},1600);}
  else say('I heard nothing, {n}.');
}
/* a short pause is not the end of a question: wait until it has been quiet for a moment */
function whenQuiet(s,fn){
  if(s.wait)return;var t0=performance.now();
  s.wait=setInterval(function(){
    if(s.dead){clearInterval(s.wait);s.wait=0;return;}
    var now=performance.now();
    if(now-s.last>1100||now-t0>9000){clearInterval(s.wait);s.wait=0;fn();}
  },100);
}
/* always listening: woke = this utterance started with the name */
async function wakeDecide(s,voskText,buf,woke){
  var id=s.turn=(s.turn||0)+1;
  if(!woke){clearTimeout(armT);clearTimeout(armT2);bubbleLive('Thinking');}
  var h=plain(await heardBy(buf));
  if(s.dead||id!==s.turn||!armed)return;
  var said=woke?stripName(h):h,v=clean(voskText),c=match(said),cmd=c||(shortSaid(said)?match(v):null),txt=c?said:(said||v);
  /* only the name (the better ears often spell it oddly): stay armed for what comes next */
  if(woke&&!cmd&&said.split(' ').length<(v?2:4))return;
  LAST.heard=txt;LAST.cmd=cmd||'';
  if(cmd)finish(s,txt,cmd);else notACommand(txt);
}
/* tap to talk: the better ears decide, the small model's command guess is the second opinion */
async function decide(s,voskText){
  if(s.deciding||s.dead)return;s.deciding=true;
  clearTimeout(armT);clearTimeout(armT2);armed=false;
  try{if(s.proc)s.proc.onaudioprocess=null;s.stream.getTracks().forEach(function(t){t.stop();});}catch(e){}
  bubbleLive('Thinking');
  var h=plain(await heardBy(s.pcm)),v=clean(voskText);
  if(s.dead)return;
  var cmd=match(h),txt=h;
  if(!cmd&&shortSaid(h)){var c2=match(v);if(c2){cmd=c2;txt=h||v;}}
  txt=txt||h||v;LAST.heard=txt;LAST.cmd=cmd||'';
  if(cmd){finish(s,txt,cmd);return;}
  notACommand(txt);
  endSession(s);
}
function onResult(s,raw){
  raw=String(raw||'').trim();if(!raw||s.dead)return;
  if(!s.always&&ears){if(armed)whenQuiet(s,function(){decide(s,raw);});return;}
  var w=s.always?WAKE_RE.exec(raw):null;
  if(s.wait)return; /* still talking: the words are being kept */
  if(ears&&s.always&&s.utt.n&&(w||armed)){var heard=w?clean(raw.slice(w[0].length)):raw;if(w)arm(LISTEN_MS);
    whenQuiet(s,function(){var b=s.utt;s.utt=newBuf(s.pcm.rate);wakeDecide(s,heard,b,!!w);});return;}
  var buf=s.utt;if(s.always){s.utt=newBuf(s.pcm.rate);}
  if(w){var rest=clean(raw.slice(w[0].length));
    var c=match(raw.slice(w[0].length));LAST.heard=rest;LAST.cmd=c||'';if(c)finish(s,rest,c);else arm(LISTEN_MS);return;}
  if(!armed)return;
  var t=clean(raw);if(!t)return;
  var cmd=match(raw);LAST.heard=t;LAST.cmd=cmd||'';
  if(cmd)finish(s,t,cmd);
  else{disarm();say(rnd(['I did not catch that, {n}.','Say that again, {n}?']));if(!s.always)endSession(s);}
}
function onPartial(s,raw){
  if(!armed||s.dead)return;
  var t=String(raw||'').replace(new RegExp(WAKE_RE.source.replace(/\(\\s\|\$\)$/,'')+'\\s*'),'');t=clean(t);
  if(t)bubbleHeard(t);
}
async function startSession(always){
  var m=await ensureModel();
  var ok=await B.voiceMic();
  if(ok===false)throw new Error('nomic');
  var stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
  var AC=window.AudioContext||window.webkitAudioContext;
  var ctx=new AC(),src=ctx.createMediaStreamSource(stream);
  var rec=new m.KaldiRecognizer(ctx.sampleRate,JSON.stringify(always?GRAM_ALW:GRAM_PTT));
  var s={always:always,stream:stream,ctx:ctx,src:src,rec:rec,proc:null,last:0,prev:null,dead:false,pcm:newBuf(ctx.sampleRate),utt:newBuf(ctx.sampleRate),gap:true};
  rec.on('partialresult',function(e){onPartial(s,e&&e.result&&e.result.partial);});
  rec.on('result',function(e){onResult(s,e&&e.result&&e.result.text);});
  var proc=ctx.createScriptProcessor(4096,1,1);s.proc=proc;
  proc.onaudioprocess=function(ev){
    if(s.dead)return;
    try{
      if(window.__speaking&&always)return;
      if(!always){var c=ev.inputBuffer.getChannelData(0),q=0,j;for(j=0;j<c.length;j++)q+=c[j]*c[j];if(Math.sqrt(q/c.length)>THR)s.last=performance.now();keep(s.pcm,c);rec.acceptWaveform(ev.inputBuffer);return;}
      /* always-on: only feed the recogniser while there is sound (plus a short tail), so silence costs almost nothing */
      var d=ev.inputBuffer.getChannelData(0),sum=0,i;for(i=0;i<d.length;i++)sum+=d[i]*d[i];
      var now=performance.now();if(Math.sqrt(sum/d.length)>THR)s.last=now;
      if(now-s.last<HANG_MS){
        if(s.gap){s.gap=false;s.utt=newBuf(ctx.sampleRate);}
        if(s.prev){keep(s.utt,s.prev);rec.acceptWaveformFloat(s.prev,ctx.sampleRate);s.prev=null;}
        keep(s.utt,d);rec.acceptWaveform(ev.inputBuffer);}
      else{s.gap=true;s.prev=new Float32Array(d);}
    }catch(e){}
  };
  src.connect(proc);proc.connect(ctx.destination);
  return s;
}
function fail(e){
  var why=String(e&&e.message||e);
  if(sess)endSession(sess);disarm();
  if(why==='nodl')say('My ears could not download. Check your internet connection, {n}.');
  else if(why==='nomodel')say('My hearing module is not part of this build yet, {n}.');
  else if(why==='nomic'||/Permission|NotAllowed|NotFound/i.test(why))say('I cannot reach a microphone, {n}. Check the microphone is allowed for this app.');
  else say('My ears failed to start, {n}.');
}
async function listen(){
  if(starting||!comp())return;
  css();
  if(sess){if(sess.always)arm(LISTEN_MS);return;}
  if(!(await gate()))return;
  if(starting||sess)return;
  starting=true;
  try{
    bubbleLive(model?'Listening':'Waking my ears');document.body.classList.add('lvoice');
    sess=await startSession(false);
    starting=false;arm(LISTEN_MS);
  }catch(e){starting=false;fail(e);}
}
async function startAlways(first){
  if(sess&&sess.always)return;
  if(starting||!comp())return;
  if(sess)endSession(sess);
  css();starting=true;
  try{
    sess=await startSession(true);starting=false;
    if(first)say('I am listening for Hey Laylaps, {n}. Nothing is recorded.');
  }catch(e){starting=false;lsSet(false);document.body.classList.remove('lvalways');fail(e);}
}
async function setAlways(v){
  v=!!v;lsSet(v);css();document.body.classList.toggle('lvalways',v);
  if(v&&B.earsStatus&&!(await earsCheck())&&!earsBusy){
    if(choice()==='yes')earsWant();
    else if(!choice()){earsAsk(function(){startAlways(true);});return;} /* from the small window, it starts again after the reload */
  }
  if(v)await startAlways(true);
  else{if(sess&&sess.always)endSession(sess);say('Always listening is off, {n}.');}
}
function always(){return lsGet();}
/* Atlas tab "Hold to talk": the same offline ears, but open speech instead of the command list */
var dic=null;
async function dicStart(){
  if(starting||dic)throw new Error('busy');
  if(!(await gate()))throw new Error(earsBusy?'earsbusy':'ears');
  if(starting||dic)throw new Error('busy');
  starting=true;
  var stream=null,ctx=null;
  try{
    if(sess)endSession(sess);
    var m=await ensureModel();clearTimeout(freeT);
    if(await B.voiceMic()===false)throw new Error('nomic');
    stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
    var AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();
    var d={stream:stream,ctx:ctx,src:ctx.createMediaStreamSource(stream),rec:new m.KaldiRecognizer(ctx.sampleRate),proc:ctx.createScriptProcessor(4096,1,1),parts:[],hit:null,pcm:{parts:[],n:0,max:ctx.sampleRate*120,rate:ctx.sampleRate}};
    d.rec.on('result',function(e){var t=clean(e&&e.result&&e.result.text);if(t)d.parts.push(t);if(d.hit)d.hit();});
    d.proc.onaudioprocess=function(ev){try{keep(d.pcm,ev.inputBuffer.getChannelData(0));d.rec.acceptWaveform(ev.inputBuffer);}catch(x){}};
    d.src.connect(d.proc);d.proc.connect(ctx.destination);
    dic=d;
  }catch(e){
    try{if(stream)stream.getTracks().forEach(function(t){t.stop();});}catch(x){}
    try{if(ctx)ctx.close();}catch(x){}
    dicDone();throw e;
  }
}
function dicDone(){starting=false;freeSoon();if(lsGet())setTimeout(function(){startAlways(false);},400);}
async function dicStop(){
  var d=dic;if(!d)return '';dic=null;
  await new Promise(function(r){setTimeout(r,300);}); /* keep the last syllable */
  try{d.proc.onaudioprocess=null;d.proc.disconnect();d.src.disconnect();d.stream.getTracks().forEach(function(t){t.stop();});}catch(e){}
  await new Promise(function(r){
    var quiet=0,max=setTimeout(r,6000);
    d.hit=function(){clearTimeout(quiet);quiet=setTimeout(function(){clearTimeout(max);r();},500);};
    try{d.rec.retrieveFinalResult();}catch(e){r();}
  });
  try{d.ctx.close();}catch(e){}
  try{d.rec.remove();}catch(e){}
  dicDone();
  var best=await heardBy(d.pcm);if(best)return best;
  var t=d.parts.join(' ').trim();
  return (VL==='zh-CN'||VL==='ja')?t.replace(/\s+/g,''):t;
}
window.LAYVOICE={dictate:{start:dicStart,stop:dicStop},ears:{check:earsCheck,get:function(){setChoice('yes');earsWant();},ready:function(){return ears;},busy:function(){return earsBusy;}},listen:listen,match:function(t){applyLang(vlang());return match(t);},run:function(c){applyLang(vlang());act(c);},grammar:GRAM_PTT,setAlways:setAlways,always:always,help:help,report:report};
window.dispatchEvent(new Event('layvoice'));
try{B.on('gs',function(a){if(a==='Alt+Shift+L')listen();});Promise.resolve(B.gsRegister('Alt+Shift+L')).then(function(ok){var e=document.getElementById('stKey3');if(ok&&e){e.textContent='ON';e.className='ok';if(window.dfSummary)dfSummary();}}).catch(function(){});}catch(e){}
/* privacy: the always-on microphone only runs while Laylaps is visible on screen */
try{B.on('win-vis',function(vis){if(!lsGet())return;if(!vis){if(sess&&sess.always)endSession(sess);}else setTimeout(function(){startAlways(false);},400);});}catch(e){}
try{new MutationObserver(function(){if(!lsGet())return;if(!comp()&&sess&&sess.always)endSession(sess);}).observe(document.body,{attributes:true,attributeFilter:['class']});}catch(e){}
earsCheck().then(function(ok){if(!ok&&choice()==='yes')setTimeout(earsWant,8000);}); /* finish a download that was interrupted */
if(lsGet()){document.body.classList.add('lvalways');setTimeout(async function(){css();
  if(comp()&&B.earsStatus&&!choice()&&!(await earsCheck())){earsAsk(function(){startAlways(false);});return;}
  startAlways(false);},4500);}
})();
