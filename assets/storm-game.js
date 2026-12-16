/* Гра «Фінансовий шторм» — Life Energy.
   Відкривається після тесту (marathon.html): LEStorm.open({score: <бал тесту>}).
   3 загрози → 3 рішення. Правильна відповідь зміцнює купол над родиною. */
(function(){
  // Фін-моніторинг: особисті повідомлення Ірині Демидовій у Telegram, з готовим текстом
  var PERSONAL = 'https://t.me/IrinaDemydova';
  var STATS_URL = 'https://script.google.com/macros/s/AKfycbxwoP-eRqDJpCK4MIzkr0fluyzXQ5OLc52nH6m287D8XHOQI7B45aNfCHixUoHiy6Vpcg/exec';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Інструменти захисту
  var TOOLS = {
    cushion: { name:'Фінансова подушка', icon:'<svg viewBox="0 0 48 48"><ellipse cx="24" cy="28" rx="16" ry="12" fill="#B5D98A"/><circle cx="35" cy="22" r="3.5" fill="#B5D98A"/><ellipse cx="40" cy="28" rx="3.5" ry="3" fill="#9CC873"/><rect x="14" y="36" width="5" height="6" rx="2" fill="#9CC873"/><rect x="29" y="36" width="5" height="6" rx="2" fill="#9CC873"/><rect x="20" y="15" width="8" height="2.5" rx="1" fill="#6E9A48"/><circle cx="34" cy="25" r="1.3" fill="#3E5A26"/><circle cx="24" cy="10" r="5" fill="#D9A916"/></svg>' },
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
  .st-card{position:relative; width:100%; max-width:400px; height:min(780px, calc(100vh - 24px)); background:#fff;
    border-radius:28px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 30px 80px -20px rgba(0,0,0,.6);
    border:6px solid #1d1d1d;}
  .st-close{position:absolute; top:10px; right:12px; z-index:5; width:36px; height:36px; border-radius:50%; border:0;
    background:#F5F3EF; color:#2B2B2B; font-size:1.4rem; line-height:1; cursor:pointer;}
  .st-head{flex:0 0 auto; background:#fff; display:flex; justify-content:center; align-items:center; padding:10px 50px; border-bottom:1px solid #EEE7DA;}
  .st-head img{height:34px; width:auto;}
  .room .m-sad, .room .br-sad{display:none;}
  .room.sad .m-sad, .room.sad .br-sad{display:inline;}
  .room.sad .m-ok, .room.sad .br-ok{display:none;}
  .st-scene{position:relative; flex:0 0 auto; height:min(380px, 48vh); overflow:hidden; background:#F6E7CF;}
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

  // Персонажі: місцеві координати, ноги в (0,0). Обличчя мають два роти: усмішка й тривога
  var SKIN = '#F6CBA8', SHOE = '#5A3A28', HAIR = '#7A4A2A';
  function face(y, r){
    var e = r * .36;
    return '<circle cx="'+(-e)+'" cy="'+y+'" r="2.1" fill="#2B2B2B"/><circle cx="'+e+'" cy="'+y+'" r="2.1" fill="#2B2B2B"/>'+
      '<path class="br-sad" d="M'+(-e-4)+' '+(y-5)+'l7 -3M'+(e+4)+' '+(y-5)+'l-7 -3" stroke="#5A3A28" stroke-width="1.6" stroke-linecap="round"/>'+
      '<path class="br-ok" d="M'+(-e-4)+' '+(y-6)+'q4 -3 7 0M'+(e+4)+' '+(y-6)+'q-4 -3 -7 0" stroke="#5A3A28" stroke-width="1.6" fill="none" stroke-linecap="round"/>'+
      '<circle cx="'+(-e-3)+'" cy="'+(y+6)+'" r="3" fill="#F4A3A3" opacity=".6"/><circle cx="'+(e+3)+'" cy="'+(y+6)+'" r="3" fill="#F4A3A3" opacity=".6"/>'+
      '<path class="m-ok" d="M-5 '+(y+8)+'q5 6 10 0" stroke="#8A3B3B" stroke-width="1.8" fill="#fff" stroke-linecap="round"/>'+
      '<path class="m-sad" d="M-5 '+(y+11)+'q5 -5 10 0" stroke="#8A3B3B" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
  }
  function adult(o){
    var s = '<g transform="translate('+o.x+' '+o.y+') scale('+o.s+')">';
    s += '<rect x="-13" y="-62" width="11" height="58" rx="4" fill="'+o.pants+'"/><rect x="2" y="-62" width="11" height="58" rx="4" fill="'+o.pants+'"/>';
    s += '<ellipse cx="-8" cy="-3" rx="9" ry="4.5" fill="'+SHOE+'"/><ellipse cx="8" cy="-3" rx="9" ry="4.5" fill="'+SHOE+'"/>';
    s += '<rect x="-30" y="-100" width="9" height="40" rx="4.5" fill="'+SKIN+'"/><rect x="21" y="-100" width="9" height="40" rx="4.5" fill="'+SKIN+'"/>';
    s += '<rect x="-21" y="-110" width="42" height="54" rx="12" fill="'+o.shirt+'"/>';
    s += '<path d="M-21 -100 l-10 14 l9 4 z M21 -100 l10 14 l-9 4 z" fill="'+o.shirt+'"/>';
    s += '<rect x="-5" y="-118" width="10" height="10" fill="'+SKIN+'"/>';
    s += '<circle cx="0" cy="-134" r="18" fill="'+SKIN+'"/>';
    if (o.bun) s += '<circle cx="0" cy="-154" r="8" fill="'+HAIR+'"/><path d="M-19 -130 c-3 -22 8 -30 19 -30 s22 8 19 30 c-5 -9 -11 -14 -19 -14 s-14 5 -19 14z" fill="'+HAIR+'"/><path d="M-19 -134 c-4 10 -3 18 2 22 l3 -16z" fill="'+HAIR+'"/>';
    else s += '<path d="M-19 -134 c-2 -20 8 -27 19 -27 s21 6 19 24 c-6 -10 -14 -12 -22 -11 c-6 1 -12 5 -16 14z" fill="'+HAIR+'"/>';
    s += face(-134, 18) + '</g>';
    return s;
  }
  function kid(o){
    var s = '<g transform="translate('+o.x+' '+o.y+') scale('+o.s+')">';
    if (o.sit){
      s += '<ellipse cx="0" cy="-8" rx="22" ry="9" fill="'+o.pants+'"/><ellipse cx="-20" cy="-6" rx="6" ry="4" fill="'+SHOE+'"/><ellipse cx="20" cy="-6" rx="6" ry="4" fill="'+SHOE+'"/>';
      s += '<rect x="-16" y="-50" width="32" height="42" rx="11" fill="'+o.shirt+'"/>';
      s += '<rect x="-23" y="-46" width="8" height="26" rx="4" fill="'+SKIN+'" transform="rotate(25 -19 -46)"/><rect x="15" y="-46" width="8" height="26" rx="4" fill="'+SKIN+'" transform="rotate(-20 19 -46)"/>';
      s += '<circle cx="0" cy="-66" r="17" fill="'+SKIN+'"/><path d="M-17 -66 c-1 -16 8 -22 17 -22 s18 6 17 20 c-6 -8 -12 -10 -17 -10 s-12 3 -17 12z" fill="'+HAIR+'"/>';
      return s + face(-66, 17) + '</g>';
    }
    if (o.dress){
      s += '<rect x="-9" y="-34" width="7" height="30" rx="3" fill="'+SKIN+'"/><rect x="2" y="-34" width="7" height="30" rx="3" fill="'+SKIN+'"/>';
      s += '<path d="M-14 -72 h28 l8 40 h-44 z" fill="'+o.shirt+'"/><path d="M-6 -72 h12 l-6 6z" fill="#fff"/>';
    } else {
      s += '<rect x="-11" y="-40" width="9" height="36" rx="3" fill="'+o.pants+'"/><rect x="2" y="-40" width="9" height="36" rx="3" fill="'+o.pants+'"/>';
      s += '<rect x="-15" y="-74" width="30" height="38" rx="9" fill="'+o.shirt+'"/>';
    }
    s += '<ellipse cx="-6" cy="-3" rx="7" ry="3.5" fill="'+SHOE+'"/><ellipse cx="6" cy="-3" rx="7" ry="3.5" fill="'+SHOE+'"/>';
    s += '<rect x="-22" y="-70" width="7" height="30" rx="3.5" fill="'+SKIN+'"/><rect x="15" y="-70" width="7" height="30" rx="3.5" fill="'+SKIN+'"/>';
    s += '<circle cx="0" cy="-90" r="17" fill="'+SKIN+'"/>';
    if (o.dress) s += '<path d="M-18 -88 c-2 -18 8 -24 18 -24 s20 6 18 24 c-5 -8 -11 -12 -18 -12 s-13 4 -18 12z" fill="'+HAIR+'"/><path d="M-18 -92 c-6 8 -6 20 -1 26 l4 -20z M18 -92 c6 8 6 20 1 26 l-4 -20z" fill="'+HAIR+'"/>';
    else s += '<path d="M-17 -90 c-1 -16 8 -22 17 -22 s18 6 17 20 c-6 -8 -12 -10 -17 -10 s-12 3 -17 12z" fill="'+HAIR+'"/>';
    return s + face(-90, 17) + '</g>';
  }
  var FAMILY =
    adult({x:92, y:356, s:1.02, shirt:'#F2C94C', pants:'#2F8F83', bun:true}) +
    adult({x:280, y:356, s:1.08, shirt:'#5DB04D', pants:'#2F5E8A'}) +
    kid({x:140, y:350, s:.92, sit:true, shirt:'#F2C94C', pants:'#2F5E8A'}) +
    kid({x:184, y:356, s:1, shirt:'#4FA3E0', pants:'#2F5E8A'}) +
    kid({x:226, y:356, s:1.02, dress:true, shirt:'#6CC070'});

  // Кімната: вікно з зеленими шторами, телевізор з новинами, диван, лампа, родина на килимі
  var ROOM = `
  <svg class="room" viewBox="0 0 360 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="stDomeFill" cx="50%" cy="80%" r="60%"><stop offset="0" stop-color="#E3F4FF" stop-opacity=".05"/><stop offset="1" stop-color="#9FD3F0" stop-opacity=".35"/></radialGradient>
    </defs>
    <rect width="360" height="400" fill="#FBF0DC"/>
    <rect y="262" width="360" height="138" fill="#E2B47E"/>
    <rect y="258" width="360" height="6" fill="#EBD2AE"/>
    <g stroke="#D29E66" stroke-width="2"><path d="M0 292H360M0 326H360M0 362H360"/><path d="M70 264v28M190 292v34M290 264v28M120 326v36M250 326v36M40 362v38M210 362v38"/></g>

    <!-- вікно -->
    <rect x="30" y="38" width="96" height="104" rx="3" fill="#fff"/>
    <rect class="st-sky" id="stSky" x="36" y="44" width="84" height="92" fill="#BFE3F5"/>
    <g id="stSun"><circle cx="100" cy="66" r="11" fill="#F5C242"/><ellipse cx="62" cy="72" rx="14" ry="6" fill="#fff"/></g>
    <g id="stRain" opacity="0" stroke="#E6F0F8" stroke-width="2"><path d="M46 54l-5 12M66 60l-5 12M90 52l-5 12M108 64l-5 12M54 92l-5 12M80 98l-5 12M104 92l-5 12"/></g>
    <path d="M78 44v92M36 90h84" stroke="#fff" stroke-width="4"/>
    <path d="M18 30h122" stroke="#8B5A3C" stroke-width="5" stroke-linecap="round"/>
    <circle cx="18" cy="30" r="5" fill="#8B5A3C"/><circle cx="140" cy="30" r="5" fill="#8B5A3C"/>
    <path d="M22 32c8 34 6 76 0 116h22c-8-40-6-82 4-116z" fill="#8CC79B"/><path d="M30 34c4 30 4 70 -2 112" stroke="#6FB07F" stroke-width="3" fill="none"/>
    <path d="M136 32c-8 34-6 76 0 116h-22c8-40 6-82-4-116z" fill="#8CC79B"/><path d="M128 34c-4 30-4 70 2 112" stroke="#6FB07F" stroke-width="3" fill="none"/>
    <rect x="22" y="96" width="24" height="5" rx="2" fill="#F2C94C"/><rect x="112" y="96" width="24" height="5" rx="2" fill="#F2C94C"/>

    <!-- телевізор -->
    <rect x="160" y="30" width="186" height="120" rx="8" fill="#2E4757"/>
    <rect x="168" y="38" width="170" height="104" rx="4" fill="#BFE3F5"/>
    <g id="stTvCalm">
      <circle cx="306" cy="60" r="10" fill="#F5C242"/><ellipse cx="200" cy="60" rx="15" ry="6" fill="#fff"/>
      <path d="M168 114c40-18 80-18 170-6v34H168z" fill="#8CC79B"/>
      <path d="M168 122c50-14 110-10 170 0v20H168z" fill="#5DB04D"/>
      <rect x="236" y="90" width="34" height="24" fill="#FBF0DC"/><path d="M230 92l23-18 23 18z" fill="#317A29"/><rect x="249" y="100" width="9" height="14" fill="#8B5A3C"/>
    </g>
    <g id="stTvAlert" class="st-tv-alert" opacity="0">
      <rect x="168" y="38" width="170" height="104" rx="4" fill="#1F3A4D"/>
      <rect x="172" y="42" width="162" height="18" rx="3" fill="#2E7D32"/>
      <text x="253" y="55" text-anchor="middle" fill="#fff" font-size="8.6" font-weight="800" font-family="Montserrat, Arial, sans-serif">УВАГА! ФІНАНСОВИЙ ШТОРМ</text>
      <g transform="translate(184 70)"><path d="M0 0h40l-6 8h-28zM4 10h30l-5 7h-20zM8 19h20l-4 7h-12zM12 28h10l-3 6h-4z" fill="#DCE6EE"/></g>
      <g id="stTvList" font-size="9" font-weight="700" fill="#fff" font-family="Golos Text, Arial, sans-serif"></g>
    </g>
    <rect x="238" y="150" width="32" height="6" fill="#2E4757"/>

    <!-- лампа -->
    <rect x="334" y="176" width="4" height="100" fill="#8B5A3C"/>
    <path d="M318 150h36l-8 28h-20z" fill="#F5D27A"/>
    <ellipse cx="336" cy="276" rx="13" ry="4" fill="#8B5A3C"/>

    <!-- диван -->
    <rect x="26" y="184" width="132" height="54" rx="16" fill="#7BB8B5"/>
    <rect x="20" y="216" width="144" height="38" rx="12" fill="#8CC6C2"/>
    <rect x="12" y="200" width="24" height="58" rx="10" fill="#68A8A4"/>
    <rect x="148" y="200" width="24" height="58" rx="10" fill="#68A8A4"/>
    <rect x="42" y="194" width="30" height="26" rx="7" fill="#F2C94C" transform="rotate(-8 57 207)"/>
    <rect x="108" y="194" width="30" height="26" rx="7" fill="#F2C94C" transform="rotate(7 123 207)"/>
    <rect x="26" y="254" width="8" height="12" fill="#6B4A2F"/><rect x="150" y="254" width="8" height="12" fill="#6B4A2F"/>

    <!-- килим -->
    <ellipse cx="184" cy="352" rx="160" ry="36" fill="#7BB8B5"/>
    <ellipse cx="184" cy="352" rx="128" ry="27" fill="#F2D27A"/>
    <ellipse cx="184" cy="352" rx="96" ry="19" fill="#8CC6C2"/>

    <!-- родина -->
    <g id="stFamily">${FAMILY}</g>

    <!-- купол захисту -->
    <path id="stDome" class="st-dome" d="M14 384 A170 220 0 0 1 354 384 Z" fill="url(#stDomeFill)" stroke="#CFEAFF" stroke-width="4" opacity="0"/>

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
      '<div class="st-head"><img src="assets/logo.png" alt="Life Energy"></div>'+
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
      q('svg.room').classList.toggle('sad', !!worried);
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
        g.insertAdjacentHTML('beforeend', '<rect x="226" y="'+(y-11)+'" width="106" height="17" rx="3" fill="#3E8E41"/><text x="231" y="'+(y+1)+'"><tspan fill="#F5C242">⚠</tspan> '+ROUNDS[i].tv+'</text>');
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
      var msg = 'Добрий день, Ірино! Я пройшов(-ла) гру «Фінансовий шторм» на сайті Life Energy, мій результат: ' + String(points).replace('.', ',') + ' з ' + ROUNDS.length + '. Хочу отримати короткий фін-моніторинг.';
      track('storm_finish', {points: points, testScore: opts.score});
      panel.innerHTML = dots() +
        '<p class="st-kick ' + (full ? 'ok' : '') + '">Результат: ' + String(points).replace('.', ',') + ' з ' + ROUNDS.length + '</p>'+
        '<h2>' + (full ? 'Ви знаєте, як захистити родину' : mid ? 'Основа є, але є слабкі місця' : 'Захист варто посилити') + '</h2>'+
        '<p>' + (full
          ? 'Подушка — для раптових витрат, інвестиції — проти інфляції, страхування — від великих ризиків. Залишилось перевірити, чи все це є у вашому реальному житті.'
          : 'У кожного інструмента своє завдання: подушка — для раптових витрат, інвестиції — проти інфляції, страхування — від великих ризиків. Перевірте, де саме слабке місце у ваших фінансах.') + '</p>'+
        '<a class="st-btn" id="stCta" href="' + PERSONAL + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">Отримати короткий фін-моніторинг у Telegram</a>'+
        '<p style="font-size:.8rem; color:#7c8a86; text-align:center; margin:6px 0 0;">Відкриється особистий чат з Іриною Демидовою — повідомлення вже буде готове, лише надішліть його.</p>'+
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
