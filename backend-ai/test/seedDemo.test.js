const test = require('node:test');
const assert = require('node:assert/strict');
const { seed } = require('../scripts/seed-demo');

// "database" kecil: mengingat apa yang sudah diinsert supaya pengecekan "sudah ada" bekerja
function fakePool() {
  const ids = {};
  const store = { users: [], mentors: [], materials: [], tryouts: [], subtests: [], questions: [], schedules: [], profiles: 0 };
  let id = 100;
  return {
    store,
    query: async (sql, params = []) => {
      const s = sql.replace(/\s+/g, ' ');
      if (/SELECT id FROM users WHERE email/.test(s)) return [store.users.filter((u) => u === params[0]).map((u) => ({ id: ids[u] }))];
      if (/INSERT INTO users/.test(s)) { store.users.push(params[0]); ids[params[0]] = id; return [{ insertId: id++ }]; }
      if (/INSERT INTO user_profiles/.test(s)) { store.profiles += 1; return [{}]; }
      if (/SELECT id FROM mentors WHERE user_id/.test(s)) return [store.mentors.filter((x) => x === params[0]).map(() => ({ id: 1 }))];
      if (/INSERT INTO mentors/.test(s)) { store.mentors.push(params[0]); return [{}]; }
      if (/SELECT id FROM materials WHERE title/.test(s)) return [store.materials.filter((x) => x === params[0]).map(() => ({ id: 1 }))];
      if (/INSERT INTO materials/.test(s)) { store.materials.push(params[1]); return [{}]; }
      if (/SELECT id FROM tryouts WHERE title/.test(s)) return [store.tryouts.filter((x) => x === params[0]).map(() => ({ id: 1 }))];
      if (/INSERT INTO tryouts/.test(s)) { store.tryouts.push(params[0]); return [{ insertId: id++ }]; }
      if (/INSERT INTO tryout_subtests/.test(s)) { store.subtests.push({ name: params[1], duration: params[3] }); return [{ insertId: id++ }]; }
      if (/INSERT INTO questions/.test(s)) { store.questions.push({ type: params[3], key: params[9] }); return [{}]; }
      if (/SELECT id FROM schedules WHERE title/.test(s)) return [store.schedules.filter((x) => x === params[0]).map(() => ({ id: 1 }))];
      if (/INSERT INTO schedules/.test(s)) { store.schedules.push(params[0]); return [{}]; }
      throw new Error(`SQL tidak diduga: ${s.slice(0, 80)}`);
    },
  };
}

test('seed demo: membuat akun, materi, tryout 2 subtes dengan 8 soal terbit, dan jadwal', async () => {
  const p = fakePool();
  await seed(p, async (x) => `hash:${x}`, () => {});
  assert.equal(p.store.users.length, 3);
  assert.equal(p.store.mentors.length, 1);
  assert.equal(p.store.materials.length, 2);
  assert.equal(p.store.tryouts.length, 1);
  assert.deepEqual(p.store.subtests.map((s) => s.duration), [10, 15]);
  assert.equal(p.store.questions.length, 8);
  assert.equal(p.store.questions.filter((x) => x.type === 'short_answer').length, 2);
  assert.ok(p.store.questions.filter((x) => x.type === 'multiple_choice').every((x) => 'ABCD'.includes(x.key)));
  assert.equal(p.store.schedules.length, 1);
});

test('seed demo: dijalankan dua kali tidak menggandakan data', async () => {
  const p = fakePool();
  await seed(p, async (x) => `hash:${x}`, () => {});
  const before = JSON.stringify(p.store);
  await seed(p, async (x) => `hash:${x}`, () => {});
  assert.equal(JSON.stringify(p.store), before);
});
