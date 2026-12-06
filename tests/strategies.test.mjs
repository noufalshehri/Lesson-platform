import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STRATEGIES, stratFind } from '../lib/strategies.js';
import { browserSource } from '../tools/build-strategies.mjs';
import { validateInput, buildPrompt, normalize } from '../lib/ai/modules.js';

const LESSON = { title: 'x', points: [1, 2, 3].map(() => ({ title: 'أ', text: 'ب' })), questions: [{ q: 'س', answer: 'ج', distractors: ['د', 'هـ'] }] };
const BASE = { stage: 'المرحلة الابتدائية', grade: 'الثاني الابتدائي', subject: 'العلوم', lesson: 'حالات الماء' };

test('browser copy of the library is generated from lib/strategies.js', () => {
  assert.equal(readFileSync(new URL('../public/js/strategies.js', import.meta.url), 'utf8'), browserSource(), 'run: node tools/build-strategies.mjs');
});

test('library entries are complete and every ready-lesson strategy is recognised', () => {
  const ids = new Set();
  for (const s of STRATEGIES) {
    assert.ok(s.id && s.n && s.g && s.d && s.note && s.min >= 1, s.id); assert.ok(!ids.has(s.id)); ids.add(s.id);
    assert.ok(s.steps.length >= 2 && s.steps.length <= 4, s.id + ' steps fit the slide');
  }
  const src = readFileSync(new URL('../public/js/lessons-plus.js', import.meta.url), 'utf8');
  for (const [, name] of src.matchAll(/strategy:'([^']+)'/g)) assert.ok(stratFind(name), 'unmatched: ' + name);
  assert.equal(stratFind('استراتيجية فكر زاوج شارك').id, 'tps');
  assert.equal(stratFind('نشاط'), null);
});

test('generator: chosen strategy is in the prompt and fills the lesson activity', () => {
  const inp = validateInput('lesson', { ...BASE, strategy: 'heads' });
  assert.equal(inp.strategy, 'heads');
  assert.ok(buildPrompt('lesson', inp).user.includes('«الرؤوس المرقّمة»'));
  const { data } = normalize('lesson', { ...LESSON, strategy: 'عصف ذهني' }, inp);
  assert.equal(data.content.strategy, 'الرؤوس المرقّمة', "the teacher's choice wins");
  assert.equal(data.content.act.length, 4, 'library steps used when the model gave none');
  assert.equal(validateInput('lesson', { ...BASE, strategy: 'nonsense' }).strategy, 'auto');
  assert.equal(validateInput('quiz', { ...BASE, strategy: 'heads' }).strategy, undefined, 'only presentation, lesson and prep');
});

test('generator: auto mode offers a closed list (KG list only has KG strategies) and canonicalises names', () => {
  const kgInp = validateInput('presentation', { ...BASE, stage: 'رياض الأطفال', grade: 'المستوى الثاني' });
  const u = buildPrompt('presentation', kgInp).user;
  assert.ok(u.includes('التعلّم بالأناشيد') && !u.includes('الخبراء (جيكسو)'));
  const inp = validateInput('lesson', BASE);
  const { data } = normalize('lesson', { ...LESSON, strategy: 'استراتيجية فكر زاوج شارك', act: ['خطوة'], actTime: 5 }, inp);
  assert.equal(data.content.strategy, 'فكّر · زاوج · شارك'); assert.deepEqual(data.content.act, [['خطوة']]); assert.equal(data.content.actTime, '5');
});

test('generator: presentation gets the chosen strategy slide even if the model skipped it; prep lists it first', () => {
  const inp = validateInput('presentation', { ...BASE, strategy: 'boards' });
  const slides = [{ type: 'hook', question: 'لماذا؟' }, { type: 'concept', title: 'أ', text: 'ب' }, { type: 'mcq', section: 'assessment', question: 'س', answer: 'ج', distractors: ['د', 'هـ'] }, { type: 'exit', prompt: 'ماذا تعلمت؟' }];
  const { data } = normalize('presentation', { title: 'x', slides }, inp);
  const i = data.slides.findIndex(s => s.type === 'activity');
  assert.ok(i > 0 && data.slides[i].strategy === 'السبورات الصغيرة' && data.slides[i].steps.length === 4);
  assert.equal(data.slides[i + 1].section, 'assessment', 'placed before the closing assessment');
  const pinp = validateInput('prep', { ...BASE, strategy: 'kwl' });
  const p = normalize('prep', { title: 'x', strategies: ['التعلم بالاكتشاف', 'العصف الذهني'], stages: [1, 2, 3].map(n => ({ name: 'م' + n, minutes: 15 })) }, pinp).data;
  assert.deepEqual(p.strategies, ['جدول التعلّم (أعرف · أريد · تعلّمت)', 'التجربة والملاحظة', 'العصف الذهني']);
});
