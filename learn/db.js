/* =====================================================================
   Шар даних навчальної платформи.
   • Якщо в courses.js заповнені supabaseUrl і supabaseAnonKey — усе
     зберігається в базі Supabase (акаунти, прогрес, ДЗ, тести, сертифікати).
   • Якщо ні — тимчасовий режим: дані лише в браузері учня.
   ===================================================================== */
window.LMSDB = (function(){
  'use strict';
  const CFG = window.LMS_CONFIG || {};
  const remote = !!(CFG.supabaseUrl && CFG.supabaseAnonKey && window.supabase);
  const sb = remote ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey) : null;
  const LOCAL_KEY = 'le_lms_v1';

  const blank = () => ({ user:null, unlocked:[], done:{}, homework:{}, quiz:{}, certs:{}, last:null });
  let S = blank();

  async function sha256(text){
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
  }
  const normCode = c => String(c || '').trim().toUpperCase().replace(/\s+/g, '');
  const ts = d => d ? new Date(d).getTime() : null;
  function check(res){ if (res.error) throw res.error; return res.data; }

  // ---------- Local mode ----------
  function saveLocal(){ localStorage.setItem(LOCAL_KEY, JSON.stringify(S)); }
  function loadLocal(){
    try{ S = Object.assign(blank(), JSON.parse(localStorage.getItem(LOCAL_KEY)) || {}); }
    catch(e){ S = blank(); }
  }

  // ---------- Remote mode ----------
  const lastKey = () => 'le_lms_last_' + (S.user ? S.user.id : '');
  async function loadRemote(){
    const { data:{ session } } = await sb.auth.getSession();
    S = blank();
    if (!session) return;
    const uid = session.user.id;
    const [prof, enr, prog, hw, qz, ct] = await Promise.all([
      sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
      sb.from('enrollments').select('course_id').eq('user_id', uid),
      sb.from('progress').select('lesson_id, done_at').eq('user_id', uid),
      sb.from('homework').select('*').eq('user_id', uid),
      sb.from('quiz_results').select('*').eq('user_id', uid),
      sb.from('certificates').select('*').eq('user_id', uid)
    ]);
    const p = check(prof) || {};
    S.user = { id: uid, email: session.user.email, name: p.name || '', contact: p.contact || '', isAdmin: !!p.is_admin };
    check(enr).forEach(r => S.unlocked.push(r.course_id));
    check(prog).forEach(r => S.done[r.lesson_id] = ts(r.done_at));
    check(hw).forEach(r => S.homework[r.lesson_id] = { text: r.answer, sentAt: ts(r.sent_at), feedback: r.feedback, feedbackAt: ts(r.feedback_at) });
    check(qz).forEach(r => S.quiz[r.lesson_id] = { score: r.score, total: r.total, passed: r.passed, answers: r.answers });
    check(ct).forEach(r => S.certs[r.course_id] = { number: r.number, date: ts(r.issued_at) });
    try{ S.last = JSON.parse(localStorage.getItem(lastKey())); }catch(e){}
    sb.rpc('touch_last_seen').then(() => {}, () => {});
  }

  return {
    remote,
    client: sb,
    get state(){ return S; },
    normCode, sha256,

    async load(){ if (remote) await loadRemote(); else loadLocal(); return S; },

    onAuth(cb){ if (sb) sb.auth.onAuthStateChange((event) => cb(event)); },

    // ----- Accounts -----
    async localLogin(name, contact){
      S.user = { name, contact, id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2,6), since: Date.now() };
      saveLocal();
    },
    async signUp(name, contact, email, password){
      const res = await sb.auth.signUp({ email, password, options: { data: { name, contact }, emailRedirectTo: location.origin + location.pathname } });
      check(res);
      if (!res.data.session) return { needConfirm: true };
      await loadRemote(); return { needConfirm: false };
    },
    async signIn(email, password){ check(await sb.auth.signInWithPassword({ email, password })); await loadRemote(); },
    async resetPassword(email){ check(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },
    async setPassword(password){ check(await sb.auth.updateUser({ password })); },
    async signOut(){
      if (remote) await sb.auth.signOut(); else localStorage.removeItem(LOCAL_KEY);
      S = blank();
    },
    async updateProfile(name, contact){
      if (remote) check(await sb.from('profiles').update({ name, contact }).eq('id', S.user.id));
      S.user.name = name; S.user.contact = contact;
      if (!remote) saveLocal();
    },

    // ----- Access codes -----
    // Повертає масив курсів або null (код невірний). Кидає 'code_used_up'.
    async redeem(code, localCodes){
      const clean = normCode(code);
      if (!clean) return null;
      let courses;
      if (remote){
        const res = await sb.rpc('redeem_code', { p_code: clean });
        if (res.error){ if (/code_used_up/.test(res.error.message)) throw new Error('code_used_up'); throw res.error; }
        courses = res.data;
      } else {
        const h = await sha256('le-lms:' + clean);
        const hit = (localCodes || []).find(c => c.hash === h);
        courses = hit ? hit.courses : null;
      }
      if (!courses) return null;
      courses.forEach(id => { if (!S.unlocked.includes(id)) S.unlocked.push(id); });
      if (!remote) saveLocal();
      return courses;
    },

    // ----- Learning -----
    setLast(courseId, lessonId){
      S.last = { course: courseId, lesson: lessonId };
      if (remote) localStorage.setItem(lastKey(), JSON.stringify(S.last)); else saveLocal();
    },
    async markDone(courseId, lessonId){
      if (remote) check(await sb.from('progress').upsert({ course_id: courseId, lesson_id: lessonId }, { onConflict: 'user_id,lesson_id', ignoreDuplicates: true }));
      S.done[lessonId] = Date.now();
      if (!remote) saveLocal();
    },
    getDraft(lessonId){ return localStorage.getItem('le_lms_draft_' + lessonId) || ''; },
    setDraft(lessonId, text){ localStorage.setItem('le_lms_draft_' + lessonId, text); },
    async sendHomework(courseId, lessonId, lessonTitle, text){
      const now = new Date().toISOString();
      if (remote) check(await sb.from('homework').upsert({ course_id: courseId, lesson_id: lessonId, lesson_title: lessonTitle, answer: text, sent_at: now }, { onConflict: 'user_id,lesson_id' }));
      S.homework[lessonId] = Object.assign({}, S.homework[lessonId], { text, sentAt: Date.now() });
      localStorage.removeItem('le_lms_draft_' + lessonId);
      if (!remote) saveLocal();
    },
    async saveQuiz(courseId, lessonId, r){
      if (remote) check(await sb.from('quiz_results').upsert({ course_id: courseId, lesson_id: lessonId, score: r.score, total: r.total, passed: r.passed, answers: r.answers, updated_at: new Date().toISOString() }, { onConflict: 'user_id,lesson_id' }));
      S.quiz[lessonId] = r;
      if (!remote) saveLocal();
    },
    async issueCert(courseId){
      if (S.certs[courseId]) return S.certs[courseId];
      const number = 'LE-' + new Date().getFullYear() + '-' + Math.random().toString(36).slice(2,7).toUpperCase();
      if (remote) check(await sb.from('certificates').upsert({ course_id: courseId, number }, { onConflict: 'user_id,course_id', ignoreDuplicates: true }));
      S.certs[courseId] = { number, date: Date.now() };
      if (!remote) saveLocal();
      return S.certs[courseId];
    },
    async getVideo(lesson){
      if (remote){
        const res = await sb.from('lesson_videos').select('url').eq('lesson_id', lesson.id).maybeSingle();
        if (!res.error && res.data) return res.data.url;
      }
      return lesson.video || '';
    },

    // ----- Local-only: move progress between devices -----
    exportLocal(){ return btoa(unescape(encodeURIComponent(JSON.stringify(S)))); },
    importLocal(code){
      const data = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (!data.user) throw new Error('bad');
      S = Object.assign(blank(), data); saveLocal();
    }
  };
})();
