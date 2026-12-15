/* Гра «Фінансовий шторм» — Life Energy.
   Відкривається після тесту (marathon.html): LEStorm.open({score: <бал тесту>}).
   3 загрози → 3 рішення. Правильна відповідь зміцнює купол над родиною. */
(function(){
  var BOT = 'https://t.me/LifeEnergyUA_bot';
  var STATS_URL = 'https://script.google.com/macros/s/AKfycbxwoP-eRqDJpCK4MIzkr0fluyzXQ5OLc52nH6m287D8XHOQI7B45aNfCHixUoHiy6Vpcg/exec';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Інструменти захисту
  var TOOLS = {
    cushion: { name:'Фінансова подушка', icon:'<svg viewBox="0 0 48 48"><ellipse cx="24" cy="28" rx="16" ry="12" fill="#F4A3B4"/><circle cx="34" cy="22" r="3" fill="#F4A3B4"/><rect x="14" y="36" width="5" height="6" rx="2" fill="#E58AA0"/><rect x="29" y="36" width="5" height="6" rx="2" fill="#E58AA0"/><rect x="20" y="15" width="8" height="2.5" rx="1" fill="#B85C74"/><circle cx="35" cy="26" r="1.2" fill="#7a3346"/><circle cx="24" cy="10" r="5" fill="#D9A916"/></svg>' },
    deposit: { name:'Депозит', icon:'<svg viewBox="0 0 48 48"><rect x="8" y="10" width="32" height="30" rx="4" fill="#6B7A8F"/><rect x="11" y="13" width="26" height="24" rx="3" fill="#8D9BB0"/><circle cx="24" cy="25" r="7" fill="#D7DEE8" stroke="#4A5568" stroke-width="2"/><path d="M24 20v5l3 3" stroke="#4A5568" stroke-width="2" fill="none"/><rect x="12" y="40" width="5" height="3" fill="#4A5568"/><rect x="31" y="40" width="5" height="3" fill="#4A5568"/></svg>' },
    invest: { name:'Інвестиції', icon:'<svg viewBox="0 0 48 48"><rect x="8" y="30" width="6" height="12" rx="1" fill="#8BC53F"/><rect x="17" y="24" width="6" height="18" rx="1" fill="#5DB04D"/><rect x="26" y="18" width="6" height="24" rx="1" fill="#2E9E5B"/><rect x="35" y="11" width="6" height="31" rx="1" fill="#22874C"/><path d="M7 26 L18 18 L26 21 L40 7" stroke="#D9A916" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M34 6h7v7" stroke="#D9A916" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' },
    insure: { name:'Страхування', icon:'<svg viewBox="0 0 48 48"><path d="M24 6 L39 12 V24 C39 33 32 39 24 42 C16 39 9 33 9 24 V12 Z" fill="#2D9CDB"/><path d="M24 10 L35 14.5 V24 C35 31 30 36 24 38.5 Z" fill="#1E77B0"/><path d="M17 24 l5 5 l9 -10" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' }
  };
  var ORDER = ['cushion','deposit','invest','insure'];

  // Загрози. Бали: 1 — саме те, 0.5 — частково, 0 — не захистить
  var ROUNDS = [
    { tv:'Раптові витрати',
      title:'Зламалась пральна машина',
      text:'Ремонт коштує 15 000 грн, і заплатити треба вже сьогодні. Що вас захистить?',
      best:'cushion',
      answers:{
        cushion:[1,'Саме для цього подушка й існує: гроші доступні одразу, без боргів і кредитів.'],
        deposit:[0.5,'Строковий депозит не завжди можна зняти достроково без втрати відсотків. Для таких випадків — подушка.'],
        invest:[0,'Продавати інвестиції поспіхом — часто означає продати дешевше. Для раптових витрат потрібна подушка.'],
        insure:[0,'Побутову техніку страховка зазвичай не покриває. Тут рятує фінансова подушка.']
      }},
    { tv:'Інфляція',
      title:'Ціни ростуть',
      text:'Ваші заощадження лежать без руху, а за ті самі гроші щороку можна купити менше. Що допоможе?',
      best:'invest',
      answers:{
        invest:[1,'Так. Довгострокові інвестиції, розподілені між різними інструментами, — основний спосіб зберегти і примножити купівельну силу грошей.'],
        deposit:[0.5,'Депозит дає дохід, але він не завжди перекриває інфляцію. На довгий строк варто додати інвестиції.'],
        cushion:[0,'Подушка потрібна для швидкого доступу до грошей, а не для зростання. Від інфляції захищають інвестиції.'],
        insure:[0,'Страхування захищає від подій у житті, а не від зростання цін. Тут потрібні інвестиції.']
      }},
    { tv:'Хвороба',
      title:'Несподівана хвороба',
      text:'Потрібне лікування, а кілька місяців ви не зможете працювати. Що візьме удар на себе?',
      best:'insure',
      answers:{
        insure:[1,'Так. Страхування життя і здоров’я покриває великі витрати, а подушка й інвестиції залишаються цілими.'],
        cushion:[0.5,'Подушка допоможе на перший час, але велике лікування може її повністю вичерпати. Головний удар бере на себе страхування.'],
        deposit:[0,'Депозиту може не вистачити, а дострокове зняття — це втрата відсотків. Від таких ризиків захищає страхування.'],
        invest:[0,'Довелося б продавати інвестиції в найневдаліший момент. Від таких ризиків захищає страхування.']
      }}
  ];

  function track(event, extra){
    try {
      fetch(STATS_URL, {method:'POST', mode:'no-cors', headers:{'Content-Type':'text/plain;charset=utf-8'},
        body: JSON.stringify(Object.assign({event:event, source:'storm-game', timestamp:new Date().toISOString()}, extra || {}))}).catch(function(){});
    } catch(e){}
  }

  var CSS = `
  .st-ov{position:fixed; inset:0; z-index:9999; background:rgba(43,43,43,.72); backdrop-filter:blur(4px);
    display:flex; align-items:center; justify-content:center; padding:12px; opacity:0; transition:opacity .35s;
    font-family:'Golos Text','Inter','Segoe UI',Arial,sans-serif;}
  .st-ov.on{opacity:1;}
  .st-card{position:relative; width:100%; max-width:400px; height:min(740px, calc(100vh - 24px)); background:#2B2B2B;
    border-radius:28px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 30px 80px -20px rgba(0,0,0,.6);
    border:6px solid #1d1d1d;}
  .st-close{position:absolute; top:10px; right:12px; z-index:5; width:36px; height:36px; border-radius:50%; border:0;
    background:rgba(0,0,0,.35); color:#fff; font-size:1.4rem; line-height:1; cursor:pointer;}
  .st-scene{position:relative; flex:0 0 auto; height:min(400px, 52vh); overflow:hidden; background:#F6E7CF;}
  .st-scene svg.room{position:absolute; inset:0; width:100%; height:100%;}
  .st-panel{flex:1 1 auto; overflow:auto; background:#fff; padding:18px 18px 20px; color:#2B2B2B;}
  .st-panel h2{font-family:'Playfair Display',Georgia,serif; color:#0A478D; font-size:1.35rem; margin:0 0 6px; line-height:1.2;}
  .st-panel p{margin:0 0 14px; font-size:.95rem; line-height:1.5; color:#41504c;}
  .st-kick{font-size:.72rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#B3261E; margin:0 0 4px;}
  .st-kick.ok{color:#317A29;}
  .st-btn{display:block; width:100%; border:0; border-radius:14px; padding:14px 18px; font-weight:700; font-size:1rem; font-family:inherit;
    background:#317A29; color:#fff; cursor:pointer; text-align:center; text-decoration:none; margin-top:8px;}
  .st-btn.ghost{background:transparent; color:#0A478D; border:2px solid #0A478D;}
  .st-opts{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px;}
  .st-opt{border:2px solid #E3E8EE; background:#F5F3EF; border-radius:16px; padding:10px 8px 12px; cursor:pointer;
    font-weight:600; font-size:.88rem; font-family:inherit; color:#2B2B2B; display:flex; flex-direction:column; align-items:center; gap:6px;
    transition:transform .15s, border-color .15s;}
  .st-opt:hover{transform:translateY(-2px); border-color:#317A29;}
  .st-opt svg{width:46px; height:46px;}
  .st-opt.pick{border-color:#317A29; background:#edf4ea;}
  .st-opt.best{border-color:#317A29;}
  .st-opt[disabled]{cursor:default; transform:none;}
  .st-fb{border-radius:14px; padding:12px 14px; margin:12px 0 4px; font-size:.92rem; line-height:1.5;}
  .st-fb.g{background:#edf4ea; border-left:4px solid #317A29;}
  .st-fb.m{background:#FFF7E0; border-left:4px solid #D9A916;}
  .st-fb.b{background:#FDECEA; border-left:4px solid #B3261E;}
  .st-dots{display:flex; gap:6px; margin-bottom:10px;}
  .st-dots i{flex:1; height:5px; border-radius:9px; background:#E3E8EE;}
  .st-dots i.on{background:#317A29;}
  .st-dots i.half{background:#D9A916;}
  .st-dots i.off{background:#B3261E;}
  .st-banner{position:absolute; left:50%; top:38%; transform:translate(-50%,-50%) scale(.6); opacity:0; z-index:4;
    width:86%; text-align:center; padding:14px 10px; border-radius:16px; color:#fff;
    font:800 1.35rem/1.15 'Montserrat','Golos Text',sans-serif; text-transform:uppercase; letter-spacing:.02em;
    box-shadow:0 12px 30px rgba(0,0,0,.35); transition:transform .5s cubic-bezier(.3,1.6,.6,1), opacity .4s;}
  .st-banner.on{transform:translate(-50%,-50%) scale(1); opacity:1;}
  .st-tv-alert, .st-storm{transition:opacity .6s;}
  .st-sky{transition:fill .8s;}
  .st-dome{transition:opacity .6s, stroke-width .6s;}
  .st-dome.pulse{animation:st-pulse .9s;}
  @keyframes st-pulse{40%{stroke-width:9; opacity:1;}}
  .st-funnel{transform-origin:180px 200px; animation:st-spin 1.1s linear infinite;}
  .st-orbit{transform-origin:180px 230px; animation:st-spin 2.2s linear infinite;}
  .st-orbit.rev{animation-direction:reverse; animation-duration:3s;}
  @keyframes st-spin{to{transform:rotate(360deg);}}
  .st-shake{animation:st-shake .5s 3;}
  @keyframes st-shake{25%{transform:translateX(-3px);} 75%{transform:translateX(3px);}}
  @media (prefers-reduced-motion: reduce){ .st-funnel,.st-orbit,.st-shake,.st-dome.pulse{animation:none;} }
  `;

  // Кімната: вікно, телевізор з новинами, диван, мама з гаманцем, дитина з кубиками
  var ROOM = `
  <svg class="room" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <pattern id="stWall" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#F6E7CF"/><circle cx="12" cy="12" r="1.6" fill="#EBD5B3"/></pattern>
      <radialGradient id="stDomeFill" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#BFE6FF" stop-opacity=".05"/><stop offset="1" stop-color="#7CC6F2" stop-opacity=".35"/></radialGradient>
    </defs>
    <rect width="360" height="400" fill="url(#stWall)"/>
    <rect y="232" width="360" height="40" fill="#E9CFA9"/>
    <rect y="230" width="360" height="5" fill="#D9B98C"/>
    <rect y="272" width="360" height="128" fill="#C98E56"/>
    <g stroke="#B57A45" stroke-width="2"><path d="M0 300H360M0 330H360M0 362H360"/><path d="M60 272v28M170 300v30M260 272v28M110 330v32M300 330v32M40 362v38M200 362v38"/></g>

    <!-- вікно -->
    <rect x="18" y="36" width="104" height="96" rx="4" fill="#fff"/>
    <rect class="st-sky" id="stSky" x="24" y="42" width="92" height="84" fill="#9ED9F5"/>
    <g id="stSun"><circle cx="92" cy="64" r="12" fill="#F5C242"/><ellipse cx="54" cy="70" rx="16" ry="7" fill="#fff"/><ellipse cx="66" cy="66" rx="11" ry="7" fill="#fff"/></g>
    <g id="stRain" opacity="0" stroke="#CFE3F5" stroke-width="2"><path d="M36 50l-6 14M56 58l-6 14M78 48l-6 14M98 60l-6 14M46 86l-6 14M70 92l-6 14M96 88l-6 14"/></g>
    <path d="M70 42v84M24 84h92" stroke="#fff" stroke-width="4"/>
    <path d="M12 30h116" stroke="#8B5A3C" stroke-width="5" stroke-linecap="round"/>
    <path d="M14 32c10 30 6 70 -2 104h18c-4-36-2-74 8-104z" fill="#D9577F"/>
    <path d="M126 32c-10 30-6 70 2 104h-18c4-36 2-74-8-104z" fill="#D9577F"/>

    <!-- телевізор -->
    <rect x="160" y="32" width="184" height="118" rx="8" fill="#26303B"/>
    <rect x="168" y="40" width="168" height="102" rx="4" fill="#9ED9F5"/>
    <g id="stTvCalm">
      <path d="M168 112c40-18 80-18 168-6v36H168z" fill="#7CC36A"/>
      <path d="M168 120c50-14 110-10 168 0v22H168z" fill="#5DB04D"/>
      <rect x="236" y="88" width="34" height="26" fill="#fff"/><path d="M230 90l23-18 23 18z" fill="#D9577F"/><rect x="249" y="100" width="9" height="14" fill="#8B5A3C"/>
      <circle cx="306" cy="62" r="11" fill="#F5C242"/>
      <ellipse cx="200" cy="62" rx="16" ry="6" fill="#fff"/>
    </g>
    <g id="stTvAlert" class="st-tv-alert" opacity="0">
      <rect x="168" y="40" width="168" height="102" rx="4" fill="#1A2740"/>
      <rect x="168" y="40" width="168" height="20" fill="#C62828"/>
      <text x="252" y="54" text-anchor="middle" fill="#fff" font-size="8.6" font-weight="800" font-family="Montserrat, Arial, sans-serif">УВАГА! ФІНАНСОВИЙ ШТОРМ</text>
      <g transform="translate(184 70)"><path d="M0 0h40l-6 8h-28zM4 10h30l-5 7h-20zM8 19h20l-4 7h-12zM12 28h10l-3 6h-4z" fill="#C7D2E0"/></g>
      <g id="stTvList" font-size="9" font-weight="700" fill="#fff" font-family="Golos Text, Arial, sans-serif"></g>
    </g>
    <rect x="236" y="150" width="32" height="6" fill="#26303B"/>

    <!-- лампа -->
    <rect x="322" y="170" width="4" height="110" fill="#8B5A3C"/>
    <path d="M306 150h36l-8 26h-20z" fill="#F5D27A"/>
    <ellipse cx="324" cy="282" rx="14" ry="4" fill="#8B5A3C"/>

    <!-- диван -->
    <rect x="18" y="188" width="132" height="58" rx="16" fill="#2FA3B5"/>
    <rect x="12" y="222" width="144" height="40" rx="12" fill="#3DB8C9"/>
    <rect x="6" y="206" width="24" height="60" rx="10" fill="#2894A5"/>
    <rect x="138" y="206" width="24" height="60" rx="10" fill="#2894A5"/>
    <rect x="34" y="198" width="30" height="28" rx="7" fill="#F5C242" transform="rotate(-8 49 212)"/>
    <rect x="98" y="198" width="30" height="28" rx="7" fill="#D9577F" transform="rotate(7 113 212)"/>
    <rect x="18" y="262" width="8" height="12" fill="#6B4A2F"/><rect x="142" y="262" width="8" height="12" fill="#6B4A2F"/>

    <!-- килим -->
    <ellipse cx="180" cy="344" rx="150" ry="34" fill="#D9577F"/>
    <ellipse cx="180" cy="344" rx="136" ry="27" fill="none" stroke="#F4A3B4" stroke-width="3" stroke-dasharray="6 6"/>

    <!-- дитина з кубиками -->
    <g id="stKid">
      <rect x="102" y="300" width="14" height="14" fill="#2D9CDB"/><rect x="104" y="286" width="14" height="14" fill="#8BC53F"/><rect x="102" y="272" width="14" height="14" fill="#F5C242"/>
      <ellipse cx="148" cy="338" rx="20" ry="8" fill="#1E77B0"/>
      <path d="M132 334c0-20 6-30 16-30s16 10 16 30z" fill="#F5C242"/>
      <circle cx="148" cy="292" r="15" fill="#F5C9A6"/>
      <path d="M133 290c0-12 7-18 15-18s15 6 15 18c-4-6-10-8-15-8s-11 2-15 8z" fill="#6B3E26"/>
      <circle cx="132" cy="288" r="5" fill="#6B3E26"/><circle cx="164" cy="288" r="5" fill="#6B3E26"/>
      <circle cx="143" cy="294" r="1.8" fill="#2B2B2B"/><circle cx="153" cy="294" r="1.8" fill="#2B2B2B"/>
      <path class="st-mouth-k" d="M144 300q4 3 8 0" stroke="#7a3346" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    </g>

    <!-- мама з гаманцем -->
    <g id="stMom">
      <rect x="238" y="320" width="9" height="22" fill="#F5C9A6"/><rect x="254" y="320" width="9" height="22" fill="#F5C9A6"/>
      <ellipse cx="242" cy="344" rx="8" ry="4" fill="#6B3E26"/><ellipse cx="259" cy="344" rx="8" ry="4" fill="#6B3E26"/>
      <path d="M228 326l10-82h26l10 82z" fill="#D9577F"/>
      <path d="M238 244h26l3 22h-32z" fill="#C2456C"/>
      <circle cx="244" cy="258" r="2" fill="#fff"/><circle cx="244" cy="270" r="2" fill="#fff"/><circle cx="244" cy="282" r="2" fill="#fff"/>
      <rect x="236" y="276" width="30" height="20" rx="4" fill="#2E9E5B"/><rect x="236" y="276" width="30" height="7" rx="3" fill="#3DB36B"/><circle cx="260" cy="287" r="3" fill="#D9A916"/>
      <path d="M236 250c-8 10-10 22-4 30l8-2c-2-6 0-14 4-20z" fill="#D9577F"/><path d="M266 250c8 10 10 22 4 30l-8-2c2-6 0-14-4-20z" fill="#D9577F"/>
      <circle cx="238" cy="282" r="5" fill="#F5C9A6"/><circle cx="264" cy="282" r="5" fill="#F5C9A6"/>
      <rect x="246" y="232" width="10" height="12" fill="#F5C9A6"/>
      <circle cx="251" cy="220" r="17" fill="#F5C9A6"/>
      <path d="M233 220c-2-16 8-24 18-24s20 8 18 24c-4-8-10-12-18-12s-14 4-18 12z" fill="#6B3E26"/>
      <circle cx="251" cy="196" r="9" fill="#6B3E26"/>
      <circle cx="245" cy="222" r="2" fill="#2B2B2B"/><circle cx="257" cy="222" r="2" fill="#2B2B2B"/>
      <circle cx="241" cy="228" r="3" fill="#F4A3B4" opacity=".7"/><circle cx="261" cy="228" r="3" fill="#F4A3B4" opacity=".7"/>
      <path class="st-mouth-m" d="M246 229q5 4 10 0" stroke="#7a3346" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    </g>

    <!-- купол захисту -->
    <path id="stDome" class="st-dome" d="M10 372 A170 210 0 0 1 350 372 Z" fill="url(#stDomeFill)" stroke="#BFE6FF" stroke-width="4" opacity="0"/>

    <!-- шторм -->
    <g id="stStorm" class="st-storm" opacity="0">
      <rect width="360" height="400" fill="#1A2233" opacity=".55"/>
      <g class="st-funnel">
        <ellipse cx="180" cy="60" rx="150" ry="26" fill="#5B6B80" opacity=".85"/>
        <ellipse cx="180" cy="110" rx="115" ry="22" fill="#6E7E93" opacity=".8"/>
        <ellipse cx="180" cy="160" rx="82" ry="18" fill="#7E8EA3" opacity=".75"/>
        <ellipse cx="180" cy="205" rx="54" ry="14" fill="#8C9BB0" opacity=".7"/>
        <ellipse cx="180" cy="245" rx="30" ry="10" fill="#9AA8BB" opacity=".65"/>
      </g>
      <g class="st-orbit">
        <g transform="translate(40 150) rotate(20)"><rect width="26" height="34" rx="2" fill="#fff"/><path d="M5 8h16M5 14h16M5 20h10" stroke="#B3261E" stroke-width="2"/></g>
        <g transform="translate(290 260) rotate(-30)"><rect width="26" height="34" rx="2" fill="#fff"/><path d="M5 8h16M5 14h16M5 20h10" stroke="#B3261E" stroke-width="2"/></g>
        <circle cx="300" cy="120" r="10" fill="#D9A916"/><circle cx="60" cy="300" r="10" fill="#D9A916"/>
      </g>
      <g class="st-orbit rev">
        <g transform="translate(250 80) rotate(15)"><rect width="30" height="16" rx="3" fill="#E57373"/><text x="15" y="12" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="Arial">%</text></g>
        <g transform="translate(70 230) rotate(-20)"><rect width="30" height="16" rx="3" fill="#E57373"/><text x="15" y="12" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="Arial">₴↑</text></g>
        <circle cx="110" cy="90" r="8" fill="#D9A916"/><circle cx="270" cy="320" r="8" fill="#D9A916"/>
      </g>
    </g>
  </svg>`;

  var styleAdded = false;
  function open(opts){
    opts = opts || {};
    if (!styleAdded){ var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); styleAdded = true; }

    var ov = document.createElement('div');
    ov.className = 'st-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Гра «Фінансовий шторм»');
    ov.innerHTML = '<div class="st-card"><button class="st-close" aria-label="Закрити">×</button>'+
      '<div class="st-scene">'+ROOM+'<div class="st-banner" id="stBanner"></div></div>'+
      '<div class="st-panel" id="stPanel"></div></div>';
    document.body.appendChild(ov);
    var prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function(){ ov.classList.add('on'); });

    var q = function(sel){ return ov.querySelector(sel); };
    var panel = q('#stPanel');
    var round = 0, points = 0, marks = [];

    function close(){
      ov.classList.remove('on');
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      setTimeout(function(){ ov.remove(); }, 350);
    }
    function onKey(e){ if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    q('.st-close').addEventListener('click', close);

    function setMood(worried){
      var m = q('.st-mouth-m'), k = q('.st-mouth-k');
      m.setAttribute('d', worried ? 'M246 231q5 -4 10 0' : 'M246 229q5 4 10 0');
      k.setAttribute('d', worried ? 'M144 302q4 -3 8 0' : 'M144 300q4 3 8 0');
    }
    function setStormy(on){
      q('#stSky').setAttribute('fill', on ? '#4A5568' : '#9ED9F5');
      q('#stSun').setAttribute('opacity', on ? 0 : 1);
      q('#stRain').setAttribute('opacity', on ? 1 : 0);
      q('#stTvAlert').setAttribute('opacity', on ? 1 : 0);
      q('#stTvCalm').setAttribute('opacity', on ? 0 : 1);
      setMood(on);
    }
    function setDome(){
      var d = q('#stDome');
      d.setAttribute('opacity', points === 0 ? 0 : Math.min(1, .3 + points * .25));
      d.setAttribute('stroke-width', 2 + points * 2);
      d.classList.remove('pulse'); void d.getBBox(); d.classList.add('pulse');
    }
    function tvList(n){
      var g = q('#stTvList');
      g.innerHTML = '';
      for (var i = 0; i < n; i++){
        var y = 72 + i * 22;
        g.insertAdjacentHTML('beforeend', '<rect x="228" y="'+(y-11)+'" width="102" height="17" rx="3" fill="#C62828"/><text x="233" y="'+(y+1)+'">⚠ '+ROUNDS[i].tv+'</text>');
      }
    }
    function dots(){
      return '<div class="st-dots">' + ROUNDS.map(function(_, i){
        var m = marks[i];
        return '<i class="' + (m === 1 ? 'on' : m === 0.5 ? 'half' : m === 0 ? 'off' : '') + '"></i>';
      }).join('') + '</div>';
    }

    function intro(){
      setStormy(false);
      panel.innerHTML =
        '<p class="st-kick ok">Бонус-гра після тесту</p>'+
        '<h2>Фінансовий шторм</h2>'+
        '<p>У родини все спокійно, але новини обіцяють бурю. На вас чекають 3 загрози. Для кожної оберіть, що захистить сім’ю, — і купол над будинком стане міцнішим.</p>'+
        '<button class="st-btn" id="stGo">Почати гру</button>';
      q('#stGo').addEventListener('click', function(){ track('storm_start', {testScore: opts.score}); ask(); });
      q('#stGo').focus();
    }

    function ask(){
      var r = ROUNDS[round];
      setStormy(true);
      tvList(round + 1);
      panel.innerHTML = dots() +
        '<p class="st-kick">Загроза ' + (round + 1) + ' з ' + ROUNDS.length + ': ' + r.tv + '</p>'+
        '<h2>' + r.title + '</h2><p>' + r.text + '</p>'+
        '<div class="st-opts">' + ORDER.map(function(k){
          return '<button class="st-opt" data-k="'+k+'">' + TOOLS[k].icon + '<span>' + TOOLS[k].name + '</span></button>';
        }).join('') + '</div><div id="stFb"></div>';
      panel.scrollTop = 0;
      panel.querySelectorAll('.st-opt').forEach(function(b){
        b.addEventListener('click', function(){ answer(b.dataset.k); });
      });
    }

    function answer(k){
      var r = ROUNDS[round], a = r.answers[k], pts = a[0];
      marks[round] = pts;
      points += pts;
      track('storm_answer', {round: round + 1, choice: k, points: pts});
      panel.querySelectorAll('.st-opt').forEach(function(b){
        b.disabled = true;
        if (b.dataset.k === k) b.classList.add('pick');
        if (b.dataset.k === r.best && k !== r.best) b.classList.add('best');
      });
      if (pts > 0) setDome();
      else { var sc = q('.st-scene'); sc.classList.remove('st-shake'); void sc.offsetWidth; sc.classList.add('st-shake'); }
      var cls = pts === 1 ? 'g' : pts > 0 ? 'm' : 'b';
      var head = pts === 1 ? 'Чудово! ' : pts > 0 ? 'Майже. ' : 'Не зовсім. ';
      var last = round === ROUNDS.length - 1;
      q('#stFb').innerHTML = '<div class="st-fb '+cls+'"><b>' + head + '</b>' + a[1] +
        (k !== r.best ? '<br><b>Найкраще тут: ' + TOOLS[r.best].name + '.</b>' : '') + '</div>'+
        '<button class="st-btn" id="stNext">' + (last ? 'Шторм наближається…' : 'Наступна загроза →') + '</button>';
      panel.querySelector('.st-dots').outerHTML = dots();
      q('#stNext').focus();
      q('#stNext').addEventListener('click', function(){
        if (last) storm(); else { round++; ask(); }
      });
    }

    function storm(){
      panel.innerHTML = dots() + '<p class="st-kick">Шторм налетів</p><h2>Тримаємось…</h2><p>Подивимось, чи витримає ваш захист.</p>';
      q('#stStorm').setAttribute('opacity', 1);
      setTimeout(finish, reduce ? 300 : 2800);
    }

    function finish(){
      q('#stStorm').setAttribute('opacity', 0);
      var full = points >= ROUNDS.length - 0.5;
      var mid = !full && points >= 1.5;
      setStormy(false);
      setMood(!full && !mid);
      var banner = q('#stBanner');
      banner.style.background = full ? '#317A29' : mid ? '#C9940F' : '#B3261E';
      banner.textContent = full ? 'Ваші фінанси витримали!' : mid ? 'Дах похитнувся, але встояв' : 'Шторм пробив захист';
      banner.classList.add('on');
      var code = 'storm_' + Math.round(points * 2);
      track('storm_finish', {points: points, testScore: opts.score});
      panel.innerHTML = dots() +
        '<p class="st-kick ' + (full ? 'ok' : '') + '">Результат: ' + String(points).replace('.', ',') + ' з ' + ROUNDS.length + '</p>'+
        '<h2>' + (full ? 'Ви знаєте, як захистити родину' : mid ? 'Основа є, але є слабкі місця' : 'Захист варто посилити') + '</h2>'+
        '<p>' + (full
          ? 'Подушка — для раптових витрат, інвестиції — проти інфляції, страхування — від великих ризиків. Залишилось перевірити, чи все це є у вашому реальному житті.'
          : 'У кожного інструмента своє завдання: подушка — для раптових витрат, інвестиції — проти інфляції, страхування — від великих ризиків. Перевірте, де саме слабке місце у ваших фінансах.') + '</p>'+
        '<a class="st-btn" id="stCta" href="' + BOT + '?start=' + code + '" target="_blank" rel="noopener">Отримати короткий фін-моніторинг у Telegram</a>'+
        '<button class="st-btn ghost" id="stAgain">Зіграти ще раз</button>';
      q('#stCta').addEventListener('click', function(){ track('storm_cta', {points: points}); });
      q('#stAgain').addEventListener('click', function(){
        banner.classList.remove('on');
        round = 0; points = 0; marks = [];
        q('#stDome').setAttribute('opacity', 0);
        ask();
      });
    }

    intro();
  }

  window.LEStorm = { open: open };
})();
