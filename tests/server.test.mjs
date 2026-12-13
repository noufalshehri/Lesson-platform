import test from 'node:test';
import assert from 'node:assert/strict';
import { makeD1 } from './d1-shim.mjs';
import { mockFetch, FIX } from './fixtures.mjs';
import { onRequest } from '../functions/api/[[path]].js';
import { handleAI } from '../lib/ai/service.js';

const ADMIN = 'noufallshehri@gmail.com';
function setup(extraEnv = {}) {
  const env = { DB: makeD1(), ADMIN_EMAILS: ADMIN, GEMINI_API_KEY: 'test-key', ...extraEnv };
  const jar = {};
  const call = async (method, path, body, who = 'teacher', fetchImpl) => {
    const headers = { 'content-type': 'application/json' };
    if (jar[who]) headers.cookie = 'sid=' + jar[who];
    const request = new Request('https://app.madbot.store/api' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const segs = path.split('?')[0].slice(1).split('/');
    let res;
    if (fetchImpl && path.startsWith('/ai/')) { // inject the provider mock directly
      const me = jar[who] ? await env.DB.prepare('SELECT u.id,u.email FROM sessions s JOIN users u ON u.id=s.uid').first() : null;
      const row = jar[who] ? await env.DB.prepare('SELECT u.id,u.email FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=?').bind(await sha(jar[who])).first() : null;
      res = await handleAI(request, env, row || me, path.split('?')[0].slice(3), row && row.email === ADMIN, fetchImpl);
    } else res = await onRequest({ request, env, params: { path: segs } });
    const sc = res.headers.get('set-cookie'); if (sc && sc.startsWith('sid=')) jar[who] = sc.slice(4).split(';')[0];
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  return { env, call, jar };
}
async function sha(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join(''); }
const INPUT = { stage: 'المرحلة الابتدائية', grade: 'الثاني الابتدائي', subject: 'العلوم', lesson: 'حالات الماء', semester: 'الفصل الدراسي الأول', difficulty: 'متوسط', style: 'science' };
async function signup(call, who, email) { const r = await call('POST', '/register', { email, password: 'password123' }, who); assert.equal(r.status, 200); }
// Daily per-tool quotas apply to paid plans (the free plan has one lifetime pool). This gives the teacher a paid plan
// whose multiplier is 1, so the base daily quotas are what the tests see.
async function paidDaily(env, email) {
  const u = await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(email).first();
  await env.DB.prepare('INSERT INTO docs(path,coll,data,updated) VALUES(?,?,?,?) ON CONFLICT(path) DO UPDATE SET data=excluded.data').bind('teachers/' + u.id, 'teachers', JSON.stringify({ plan: 'basic', cycle: 'y', until: '2099-01-01' }), '').run();
  const c = await env.DB.prepare("SELECT data FROM docs WHERE path='config/ai'").first(); const cfg = c ? JSON.parse(c.data) : {};
  await env.DB.prepare('INSERT INTO docs(path,coll,data,updated) VALUES(?,?,?,?) ON CONFLICT(path) DO UPDATE SET data=excluded.data').bind('config/ai', 'config', JSON.stringify({ ...cfg, planBoost: { basic: 1 } }), '').run();
}

test('all six generators return validated, structured data', async () => {
  const { call, env } = setup(); await signup(call, 'teacher', 't1@school.sa'); await paidDaily(env, 't1@school.sa');
  const f = mockFetch();
  for (const module of ['presentation', 'lesson', 'quiz', 'game', 'worksheet', 'prep']) {
    const input = module === 'quiz' ? { ...INPUT, types: ['mcq', 'tf', 'fill', 'open'], count: 7 } : module === 'game' ? { ...INPUT, gameType: 'star' } : module === 'worksheet' ? { ...INPUT, kinds: ['mcq', 'fill', 'match', 'short', 'draw', 'circle'] } : INPUT;
    const r = await call('POST', '/ai/generate', { module, input }, 'teacher', f);
    assert.equal(r.status, 200, module + ' ' + JSON.stringify(r.body));
    assert.ok(r.body.ok && r.body.data && r.body.review, module);
    if (module === 'presentation') {
      const types = r.body.data.slides.map(s => s.type);
      assert.ok(!types.includes('script'), 'unknown slide type dropped');
      assert.equal(r.body.data.slides.filter(s => s.type === 'mcq').length, 2, 'mcq without distractors dropped');
      const sort = r.body.data.slides.find(s => s.type === 'sort'); assert.equal(sort.items.length, 4, 'item with unknown group dropped');
      const ex = r.body.data.slides.find(s => s.type === 'examples'); assert.equal(ex.items[2].pic, '⭐', 'non-whitelisted picture replaced');
    }
    if (module === 'lesson') {
      const q = r.body.data.content.questions[0]; assert.equal(q[2], '٧', 'arithmetic key corrected'); assert.ok(r.body.warnings.some(w => w.includes('صُحّحت')));
      assert.deepEqual(r.body.data.content.diff.map(d => d[0]), ['أنطلق', 'أتقدّم', 'أتميّز'], 'level spelling normalised');
      assert.equal(r.body.data.content.order[0][1], '', 'emoji without a picture cleared');
    }
    if (module === 'quiz') {
      const qs = r.body.data.questions; assert.equal(qs.length, 6, 'duplicate-option question dropped');
      assert.equal(qs[0].o[qs[0].a], '٧', 'wrong arithmetic answer fixed in options'); assert.equal(qs.find(q => q.t === 'tf' && q.q.includes('٩')).a, '0');
    }
    if (module === 'game') { assert.equal(r.body.data.type, 'star'); assert.equal(r.body.data.rows.length, 5); assert.equal(r.body.data.rows[0].length, 6); }
    if (module === 'worksheet') { const fill = r.body.data.sections.find(s => s.kind === 'fill'); assert.ok(fill.items[1].sentence.includes('......'), 'blank added'); }
    if (module === 'prep') assert.equal(r.body.data.stages.reduce((a, s) => a + s.minutes, 0), 45);
  }
  // key never sent anywhere except the provider header, and never in the response
  assert.ok(f.calls.every(c => c.url.startsWith('https://generativelanguage.googleapis.com/')));
});

test('quotas: per module, refresh-proof, failures do not count', async () => {
  const { call, env } = setup(); await signup(call, 'teacher', 't2@school.sa'); await paidDaily(env, 't2@school.sa');
  const ok = mockFetch();
  for (let i = 0; i < 2; i++) assert.equal((await call('POST', '/ai/generate', { module: 'game', input: { ...INPUT, gameType: 'star' } }, 'teacher', ok)).status, 200);
  const third = await call('POST', '/ai/generate', { module: 'game', input: { ...INPUT, gameType: 'star' } }, 'teacher', ok);
  assert.equal(third.status, 429); assert.equal(third.body.error, 'quota');
  const st = await call('GET', '/ai/status', undefined, 'teacher', ok);
  assert.equal(st.body.modules.game.left, 0); assert.equal(st.body.modules.quiz.left, 5);
  // provider failure: no quota consumed
  const bad = mockFetch({ mode: '500' });
  const r = await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', bad);
  assert.equal(r.status, 503); assert.equal(bad.calls.length, 6, 'retried transient errors twice on each of the two models');
  assert.equal((await call('GET', '/ai/status', undefined, 'teacher', ok)).body.modules.quiz.left, 5);
  const rows = await env.DB.prepare("SELECT status, err FROM ai_usage WHERE module='quiz'").all();
  assert.deepEqual(rows.results.map(x => x.status + ':' + x.err), ['fail:provider_down']);
});

test('parallel requests cannot bypass the quota or the one-at-a-time rule', async () => {
  const { call, env } = setup(); await signup(call, 'teacher', 't3@school.sa'); await paidDaily(env, 't3@school.sa');
  const slow = mockFetch({ delay: 60 });
  const rs = await Promise.all(Array.from({ length: 6 }, () => call('POST', '/ai/generate', { module: 'presentation', input: INPUT }, 'teacher', slow)));
  const codes = rs.map(r => r.status).sort();
  assert.equal(codes.filter(c => c === 200).length, 1, 'only one in flight');
  assert.ok(rs.filter(r => r.status === 429).every(r => r.body.error === 'busy'));
  await call('POST', '/ai/generate', { module: 'presentation', input: INPUT }, 'teacher', slow);
  const after = await call('POST', '/ai/generate', { module: 'presentation', input: INPUT }, 'teacher', slow);
  assert.equal(after.body.error, 'quota', 'presentations stop at 2/day');
});

test('burst limit, global cap, rate-limit cooldown, fallback model', async () => {
  const { call, env } = setup({ GEMINI_FALLBACK_MODEL: 'gemini-3.1-flash-lite' }); await signup(call, 'admin', ADMIN); await signup(call, 'teacher', 't4@school.sa'); await paidDaily(env, 't4@school.sa');
  // fallback: first model 429 (per minute) -> second model answers
  const fb = mockFetch({ mode: n => n === 1 ? '429' : 'ok' });
  const r = await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', fb);
  assert.equal(r.status, 200); assert.ok(fb.calls[1].url.includes('gemini-3.1-flash-lite'));
  // daily provider quota on every model -> cooldown blocks the next request without calling the provider
  const day = mockFetch({ mode: '429day' });
  assert.equal((await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', day)).body.error, 'provider_quota');
  const n = day.calls.length;
  const blocked = await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', day);
  assert.equal(blocked.body.error, 'cooldown'); assert.equal(day.calls.length, n);
  await env.DB.prepare("DELETE FROM limits WHERE k='ai:cooldown'").run();
  // global cap via admin config
  const put = await call('PUT', '/ai/admin/config', { globalDaily: 1, quotas: { quiz: 50 } }, 'admin');
  assert.equal(put.status, 200); assert.equal(put.body.config.globalDaily, 1);
  const cap = await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', mockFetch());
  assert.equal(cap.body.error, 'global_cap');
  // burst: 15 attempts / 10 min
  await call('PUT', '/ai/admin/config', { globalDaily: 0, quotas: { quiz: 50 } }, 'admin');
  let last; for (let i = 0; i < 17; i++) last = await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', mockFetch());
  assert.equal(last.body.error, 'too_fast');
});

test('admin controls: disable, user limits, block, stats; teachers cannot use admin routes', async () => {
  const { call } = setup(); await signup(call, 'admin', ADMIN); await signup(call, 'teacher', 't5@school.sa');
  assert.equal((await call('GET', '/ai/admin/stats', undefined, 'teacher')).status, 403);
  assert.equal((await call('PUT', '/ai/admin/config', { enabled: false }, 'teacher')).status, 403);
  await call('PUT', '/ai/admin/config', { modules: { worksheet: false }, notice: 'صيانة' }, 'admin');
  const off = await call('POST', '/ai/generate', { module: 'worksheet', input: INPUT }, 'teacher', mockFetch());
  assert.equal(off.body.error, 'disabled'); assert.equal(off.body.message, 'صيانة');
  const u = await call('PUT', '/ai/admin/user?email=t5@school.sa', { quotas: { quiz: 1 } }, 'admin'); assert.equal(u.body.limits.quotas.quiz, 1);
  assert.equal((await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', mockFetch())).status, 200);
  assert.equal((await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', mockFetch())).body.error, 'quota');
  await call('PUT', '/ai/admin/user?email=t5@school.sa', { blocked: true }, 'admin');
  assert.equal((await call('POST', '/ai/generate', { module: 'lesson', input: INPUT }, 'teacher', mockFetch())).body.error, 'blocked_user');
  const s = await call('GET', '/ai/admin/stats', undefined, 'admin');
  assert.equal(s.status, 200); assert.ok(s.body.total >= 1); assert.ok(s.body.byModule.find(m => m.module === 'quiz'));
  assert.equal(s.body.providers.gemini.configured, true); assert.ok(!JSON.stringify(s.body).includes('test-key'), 'API key never exposed');
  const t = await call('POST', '/ai/admin/test', {}, 'admin', mockFetch()); assert.equal(t.body.ok, true);
});

test('input validation, auth, prompt hygiene, regeneration', async () => {
  const { call } = setup(); await signup(call, 'teacher', 't6@school.sa');
  assert.equal((await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'nobody')).status, 401);
  assert.equal((await call('POST', '/ai/generate', { module: 'quiz', input: { ...INPUT, stage: 'x' } }, 'teacher', mockFetch())).body.error, 'bad_input');
  assert.equal((await call('POST', '/ai/generate', { module: 'hack', input: INPUT }, 'teacher', mockFetch())).body.error, 'bad_input');
  const f = mockFetch();
  await call('POST', '/ai/generate', { module: 'lesson', input: { ...INPUT, notes: 'جوال ولي الأمر 0551234567 وبريده a@b.com https://evil.example', source: 'نص من الكتاب: للماء ثلاث حالات.' } }, 'teacher', f);
  const sent = f.calls[0].body.contents[0].parts[0].text;
  assert.ok(!sent.includes('0551234567') && !sent.includes('a@b.com') && !sent.includes('evil.example'), 'personal data stripped');
  assert.ok(sent.includes('نص_مرجعي') && sent.includes('للماء ثلاث حالات'));
  assert.ok(f.calls[0].body.systemInstruction.parts[0].text.includes('لا تدّعِ أبدًا أن المحتوى مطابق للمنهج'));
  for (const [module, part] of [['presentation', 'mcq'], ['quiz', 'mcq'], ['lesson', 'questions'], ['worksheet', 'tf'], ['game', 'items'], ['prep', 'homework']]) {
    const r = await call('POST', '/ai/regen', { module, part, input: module === 'game' ? { ...INPUT, gameType: 'star' } : INPUT, current: { old: 1 } }, 'teacher', mockFetch());
    assert.equal(r.status, 200, module + JSON.stringify(r.body)); assert.ok(r.body.value, module);
  }
  assert.equal((await call('POST', '/ai/regen', { module: 'quiz', part: 'drop table', input: INPUT }, 'teacher', mockFetch())).body.error, 'bad_input');
  // bad JSON twice -> bad_output, quota untouched
  const bad = await call('POST', '/ai/generate', { module: 'prep', input: INPUT }, 'teacher', mockFetch({ mode: 'badjson' }));
  assert.equal(bad.body.error, 'bad_output');
  assert.equal((await call('POST', '/ai/generate', { module: 'prep', input: INPUT }, 'teacher', mockFetch({ mode: 'fenced' }))).status, 200, 'fenced JSON accepted');
});

test('no provider key -> clear not_configured; missing migration -> clear error', async () => {
  const { call } = setup({ GEMINI_API_KEY: '' }); await signup(call, 'teacher', 't7@school.sa');
  const st = await call('GET', '/ai/status'); assert.equal(st.body.reason, 'not_configured');
  assert.equal((await call('POST', '/ai/generate', { module: 'quiz', input: INPUT })).body.error, 'not_configured');
  const s2 = setup(); await signup(s2.call, 'teacher', 't8@school.sa'); s2.env.DB._db.exec('DROP TABLE ai_usage');
  assert.equal((await s2.call('GET', '/ai/status')).body.error, 'ai_not_migrated');
});

test('invalid Gemini key (HTTP 400) is reported precisely', async () => {
  const { call } = setup(); await signup(call, 'teacher', 't9@school.sa');
  const f = async () => new Response('{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT"}}', { status: 400 });
  const r = await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', f);
  assert.equal(r.body.error, 'bad_key'); assert.ok(r.body.message.includes('GEMINI_API_KEY'));
});

test('OpenAI: only the key is required; newer models retried with max_completion_tokens; fallback from Gemini', async () => {
  const { call } = setup({ GEMINI_API_KEY: 'g', OPENAI_COMPAT_API_KEY: 'sk-test' }); await signup(call, 'admin', ADMIN); await signup(call, 'teacher', 't10@school.sa');
  const { FIX } = await import('./fixtures.mjs');
  const seen = [];
  const f = async (url, init) => {
    const body = JSON.parse(init.body); seen.push({ url, body });
    if (url.includes('generativelanguage')) return new Response('{"error":{"message":"Resource exhausted per minute"}}', { status: 429 });
    if (body.max_tokens) return new Response('{"error":{"message":"Unsupported parameter: max_tokens is not supported with this model. Use max_completion_tokens instead."}}', { status: 400 });
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(FIX.quiz) }, finish_reason: 'stop' }], usage: { prompt_tokens: 10, completion_tokens: 20 } }), { status: 200 });
  };
  const r = await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', f);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const oa = seen.filter(x => x.url === 'https://api.openai.com/v1/chat/completions');
  assert.equal(oa.length, 2); assert.equal(oa[1].body.model, 'gpt-4o-mini'); assert.ok(oa[1].body.max_completion_tokens && !oa[1].body.temperature);
  const st = await call('GET', '/ai/admin/stats', undefined, 'admin'); assert.equal(st.body.providers.openai.configured, true);
  assert.ok(!JSON.stringify(st.body).includes('sk-test'));
});

test('AI scope: several lessons and a whole unit for quizzes, worksheets and games', async () => {
  const { validateInput, buildPrompt } = await import('../lib/ai/modules.js');
  const base = { stage: 'المرحلة الابتدائية', grade: 'الثاني الابتدائي', subject: 'العلوم' };
  const many = validateInput('quiz', { ...base, scope: 'lessons', lessons: ['حالات الماء', 'دورة الماء', 'المحافظة على الماء'], count: 30 });
  assert.equal(many.scope, 'lessons'); assert.equal(many.lessons.length, 3); assert.equal(many.count, 30);
  assert.match(buildPrompt('quiz', many).user, /عدة دروس[\s\S]*دورة الماء[\s\S]*وزّع/);
  const unit = validateInput('worksheet', { ...base, scope: 'unit', unit: 'الماء من حولنا', lessons: 'حالات الماء\nدورة الماء' });
  assert.equal(unit.lesson, 'الماء من حولنا'); assert.equal(unit.lessons.length, 2);
  assert.match(buildPrompt('worksheet', unit).user, /الوحدة كاملة «الماء من حولنا»/);
  const bare = validateInput('game', { ...base, scope: 'unit', unit: 'النباتات', gameType: 'star' });
  assert.match(buildPrompt('game', bare).user, /حدّد من ٣ إلى ٦ موضوعات/);
  assert.throws(() => validateInput('quiz', { ...base, scope: 'lessons', lessons: ['درس واحد'] }));
  assert.throws(() => validateInput('quiz', { ...base, scope: 'unit', unit: '' }));
  // scope is ignored outside quizzes/worksheets/games, and single-lesson counts keep their old limits
  assert.equal(validateInput('presentation', { ...base, scope: 'unit', unit: 'x y', lesson: 'حالات الماء' }).scope, 'lesson');
  assert.equal(validateInput('quiz', { ...base, lesson: 'حالات الماء', count: 40 }).count, 25);
});

test('AI media libraries: library requests survive normalisation only in the allowed shape', async () => {
  const { validateInput, buildPrompt, normalize } = await import('../lib/ai/modules.js');
  const base = { stage: 'المرحلة الابتدائية', grade: 'الثاني الابتدائي', subject: 'العلوم', lesson: 'الصحراء' };
  const on = validateInput('game', { ...base, media: true, gameType: 'star' });
  assert.equal(on.media, true); assert.match(buildPrompt('game', on).user, /photo:palm tree/);
  assert.equal(validateInput('game', { ...base, gameType: 'star' }).media, false);
  assert.equal(validateInput('prep', { ...base, media: true }).media, false);
  assert.doesNotMatch(buildPrompt('game', validateInput('game', { ...base, gameType: 'star' })).user, /photo:palm tree/);
  const items = ['كثبان', 'نخلة', 'واحة', 'خيمة', 'شمس', 'رمل'].map((a, i) => ({ q: 'سؤال ' + i, pic: ['photo:Sand Dunes', 'icon:palm tree', 'photo:<b>x</b>', '🌴', 'photo:a', 'icon:sun'][i], answer: a, distractors: ['أ', 'ب', 'ج'] }));
  const g = normalize('game', { type: 'star', title: 't', items }, on);
  const pics = g.data.rows.map(r => r[1]);
  assert.ok(pics.includes('photo:sand dunes')); assert.ok(pics.includes('icon:palm tree')); assert.ok(pics.includes('☀️'), 'a request for something the site has a picture of uses that picture');
  assert.ok(!pics.some(p => /<|photo:a$/.test(p)));
  // the slide in the bug report: "photo:dice" fetched a slot-machine photo; the site's own dice picture is used instead
  const dice = normalize('game', { type: 'star', title: 't', items: items.map((x, i) => ({ ...x, pic: i < 2 ? ['photo:dice', '🔢=dice'][i] : x.pic })) }, on);
  assert.deepEqual(dice.data.rows.slice(0, 2).map(r => r[1]), ['🔢', '🔢']);
  assert.match(buildPrompt('game', on).system + buildPrompt('game', on).user, /🔢=dice/, 'the model sees what each picture shows');
});

test('free design: theme, layouts and visual slides are normalized safely', async () => {
  const M = await import('../lib/ai/modules.js');
  const t = M.normTheme({ name: 'x', bg: ['#eff6ff', 'red;}'], accent: '#0e7490', accent2: 'nope', ink: '#0f172a', card: '#fff', motif: 'waves<script>' });
  assert.match(t.bg[0], /^#[0-9a-f]{6}$/i); assert.match(t.bg[1], /^#[0-9a-f]{3,6}$/i);
  assert.match(t.accent2, /^#[0-9a-f]{3,6}$/i); assert.ok(M.MOTIFS.includes(t.motif));
  const v = M.normSlide({ type: 'visual', title: 'الغيوم', pic: 'photo:clouds', caption: 'ماذا ترون؟' });
  assert.equal(v.type, 'visual'); assert.equal(v.pic, 'photo:clouds');
  assert.equal(M.normSlide({ type: 'visual', title: 'بلا صورة', pic: '' }), null);
  const inp = M.validateInput('presentation', { subject: 'علوم', stage: 'المرحلة الابتدائية', lesson: 'دورة الماء', style: 'free' });
  const p = M.buildPrompt('presentation', inp.value || inp);
  assert.match(p.user, /layout/); assert.match(p.user, /theme/);
});

test('plans: semester billing at the listed price, paid plans get a larger AI quota', async () => {
  const { call } = setup({ DEMO_PAYMENTS: 'true' }); await signup(call, 'teacher', 'plan1@school.sa');
  const free = await call('GET', '/ai/status', undefined, 'teacher', mockFetch());
  assert.equal(free.body.modules.presentation.limit, 3, 'free plan: the lifetime pool'); assert.equal(free.body.modules.presentation.lifetime, true);
  assert.equal((await call('POST', '/billing/demo', { plan: 'pro', cycle: 'x' })).status, 400, 'unknown cycle refused');
  const r = await call('POST', '/billing/demo', { plan: 'pro', cycle: 's' });
  assert.equal(r.status, 200); assert.equal(r.body.payments[0].amount, 79, 'no VAT added on top'); assert.equal(r.body.payments[0].vat, 0);
  const days = Math.round((Date.parse(r.body.until) - Date.parse(new Date().toISOString().slice(0, 10))) / 864e5);
  assert.ok(days >= 119 && days <= 121, 'semester lasts about 120 days');
  assert.equal((await call('POST', '/billing/demo', { plan: 'pro', cycle: 'y' })).body.payments[0].amount, 179);
  const pro = await call('GET', '/ai/status', undefined, 'teacher', mockFetch());
  assert.equal(pro.body.modules.presentation.limit, 6, 'pro plan triples the quota');
});

test('free plan: 3 generations in total across all tools, never renewed; a subscription switches to daily quotas', async () => {
  const { call, env } = setup({ DEMO_PAYMENTS: 'true' }); await signup(call, 'teacher', 'free1@school.sa');
  const ok = mockFetch();
  for (const module of ['quiz', 'presentation', 'prep']) assert.equal((await call('POST', '/ai/generate', { module, input: INPUT }, 'teacher', ok)).status, 200, module);
  const st = await call('GET', '/ai/status', undefined, 'teacher', ok);
  assert.deepEqual(st.body.free, { limit: 3, used: 3, left: 0 }); assert.equal(st.body.modules.game.left, 0, 'the pool is shared by every tool');
  const fourth = await call('POST', '/ai/generate', { module: 'game', input: { ...INPUT, gameType: 'star' } }, 'teacher', ok);
  assert.equal(fourth.status, 429); assert.equal(fourth.body.error, 'free_used'); assert.match(fourth.body.message, /اشتركي/);
  // a new day does not renew it
  await env.DB.prepare("UPDATE ai_usage SET day='2020-01-01'").run();
  assert.equal((await call('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', ok)).body.error, 'free_used');
  // failures never count
  const { env: env2, call: call2 } = setup(); await signup(call2, 'teacher', 'free2@school.sa');
  await call2('POST', '/ai/generate', { module: 'quiz', input: INPUT }, 'teacher', mockFetch({ mode: '500' }));
  assert.equal((await call2('GET', '/ai/status', undefined, 'teacher', ok)).body.free.left, 3);
  // subscribing turns the daily quotas on
  await call('POST', '/billing/demo', { plan: 'basic', cycle: 'm' });
  const paid = await call('GET', '/ai/status', undefined, 'teacher', ok);
  assert.equal(paid.body.free, null); assert.equal(paid.body.modules.game.lifetime, false); assert.ok(paid.body.modules.game.left > 0);
  assert.equal((await call('POST', '/ai/generate', { module: 'game', input: { ...INPUT, gameType: 'star' } }, 'teacher', ok)).status, 200);
});

test('Salla: the admin activates a paid plan by the email in the order; teachers cannot; an order counts once', async () => {
  const { call } = setup(); await signup(call, 'admin', ADMIN); await signup(call, 'teacher', 'buyer@school.sa');
  assert.equal((await call('POST', '/admin/activate', { email: 'buyer@school.sa', plan: 'pro', cycle: 'y', order: '123' }, 'teacher')).status, 403);
  assert.equal((await call('POST', '/admin/activate', { email: 'nobody@school.sa', plan: 'pro', cycle: 'y', order: '123' }, 'admin')).body.error, 'not_found');
  const r = await call('POST', '/admin/activate', { email: ' Buyer@School.sa ', plan: 'pro', cycle: 'm', order: '#123' }, 'admin');
  assert.equal(r.status, 200); assert.equal(r.body.plan, 'pro');
  assert.equal((await call('POST', '/admin/activate', { email: 'buyer@school.sa', plan: 'pro', cycle: 'm', order: '123' }, 'admin')).body.error, 'dup_order');
  const again = await call('POST', '/admin/activate', { email: 'buyer@school.sa', plan: 'pro', cycle: 'm', order: '124' }, 'admin');
  assert.equal(Math.round((Date.parse(again.body.until) - Date.parse(new Date().toISOString().slice(0, 10))) / 864e5), 60, 'a renewal adds to the remaining time');
  const st = await call('GET', '/ai/status', undefined, 'teacher', mockFetch());
  assert.equal(st.body.plan, 'pro'); assert.equal(st.body.free, null);
  assert.equal((await call('POST', '/billing/demo', { plan: 'pro', cycle: 'y' })).status, 403, 'no demo checkout unless DEMO_PAYMENTS=true');
});

test('media library: keys stay on the server, Pixabay results are normalised, only stock hosts are proxied', async () => {
  const { handleMedia } = await import('../lib/media.js');
  const me = { id: 'u1', email: 't@x.com' };
  const req = p => new Request('https://app.madbot.store/api/media/' + p);
  // no key: the browser falls back to Openverse
  assert.equal((await handleMedia(req('search?q=dice'), {}, me, 'search')).status, 404);
  // signed-out visitors cannot spend the quota
  assert.equal((await handleMedia(req('search?q=dice'), { PIXABAY_KEY: 'k' }, null, 'search')).status, 401);
  const seen = [];
  const f = async (u, o) => {
    seen.push(String(u));
    if (String(u).startsWith('https://pixabay.com/api/')) return new Response(JSON.stringify({ totalHits: 60, hits: [{ id: 7, type: 'illustration', tags: 'dice, game, cube', previewURL: 'https://cdn.pixabay.com/p.png', webformatURL: 'https://pixabay.com/get/x.png' }] }), { headers: { 'content-type': 'application/json' } });
    if (String(u) === 'https://pixabay.com/get/x.png') return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
    return new Response('no', { status: 404 });
  };
  const r = await handleMedia(req('search?q=Dice&kind=illustration&page=2'), { PIXABAY_KEY: 'k' }, me, 'search', f);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.provider, 'pixabay');
  assert.deepEqual(j.items[0], { id: 'pb7', thumb: 'https://cdn.pixabay.com/p.png', full: 'https://pixabay.com/get/x.png', t: 'dice, game, cube', tags: 'dice, game, cube', kind: 'illustration' });
  assert.equal(j.more, true);
  assert.match(seen[0], /image_type=illustration/); assert.match(seen[0], /safesearch=true/); assert.match(seen[0], /page=2/); assert.match(seen[0], /q=dice/);
  assert.ok(!JSON.stringify(j).includes('key='), 'the key never reaches the browser');
  // image proxy: stock hosts only, images only
  const img = await handleMedia(req('img?u=' + encodeURIComponent('https://pixabay.com/get/x.png')), { PIXABAY_KEY: 'k' }, me, 'img', f);
  assert.equal(img.status, 200); assert.equal(img.headers.get('content-type'), 'image/png');
  // Openverse thumbnails are shown through the proxy too (browsers refuse them cross-site); no sign-in needed for images
  const ov = async u => String(u).startsWith('https://api.openverse.org/') ? new Response(new Uint8Array([9]), { headers: { 'content-type': 'image/jpeg' } }) : new Response('no', { status: 404 });
  assert.equal((await handleMedia(req('img?u=' + encodeURIComponent('https://api.openverse.org/v1/images/abc/thumb/')), {}, null, 'img', ov)).status, 200);
  for (const bad of ['https://evil.example/x.png', 'http://pixabay.com/get/x.png', 'https://pixabay.com.evil.example/x.png', 'not a url'])
    assert.equal((await handleMedia(req('img?u=' + encodeURIComponent(bad)), {}, me, 'img', f)).status, 400, bad);
});
