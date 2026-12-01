const test = require('node:test');
const assert = require('node:assert/strict');

const state = { queries: [], answer: () => [[]] };
const pool = { query: async (sql, params) => { state.queries.push({ sql, params }); return state.answer(sql, params); } };
const put = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };
put('../src/config/database', pool);

const { parseMaterialBody } = require('../src/utils/contentInput');
const model = require('../src/models/admin.content.model');
const studentModel = require('../src/models/material.model');

const base = { subject: 'Matematika', title: 'Pecahan', description: 'Ringkas' };

test('materi: isi ditulis langsung saja, link saja, atau keduanya; tanpa keduanya ditolak', () => {
  assert.equal(parseMaterialBody({ ...base, content: 'Paragraf 1\n\nParagraf 2' }).content, 'Paragraf 1\n\nParagraf 2');
  assert.equal(parseMaterialBody({ ...base, content_url: 'https://youtu.be/abc' }).content, undefined);
  const both = parseMaterialBody({ ...base, content: 'isi', content_url: 'https://drive.google.com/x' });
  assert.equal(both.content_url, 'https://drive.google.com/x');
  assert.throws(() => parseMaterialBody({ ...base }), /salah satunya/);
  assert.throws(() => parseMaterialBody({ ...base, content: '   ' }), /salah satunya/);
  assert.throws(() => parseMaterialBody({ ...base, content: 'x', content_url: 'javascript:1' }), /http/);
  assert.throws(() => parseMaterialBody({ ...base, content: 'a'.repeat(100001) }), /maksimal/);
});

test('ubah materi tanpa mengirim content mempertahankan isi lama; content kosong menghapusnya', async () => {
  state.queries = []; state.answer = () => [{ affectedRows: 1 }];
  await model.updateMaterial(3, parseMaterialBody({ ...base, content_url: 'https://x.id/a' }), 7);
  assert.doesNotMatch(state.queries[0].sql, /content = \?/);
  assert.match(state.queries[0].sql, /author_id = \?/);
  state.queries = [];
  await model.updateMaterial(3, parseMaterialBody({ ...base, content: 'baru' }), null);
  assert.match(state.queries[0].sql, /content = \?/);
  assert.ok(state.queries[0].params.includes('baru'));
  state.queries = [];
  await model.updateMaterial(3, parseMaterialBody({ ...base, content: '', content_url: 'https://x.id/a' }), null);
  assert.match(state.queries[0].sql, /content = \?/);
  assert.ok(state.queries[0].params.includes(null));
});

test('buat materi menyimpan content (null bila tidak dikirim)', async () => {
  state.queries = []; state.answer = () => [{ insertId: 5 }];
  await model.createMaterial(parseMaterialBody({ ...base, content_url: 'https://x.id/a' }), { status: 'draft', isPublished: 0, authorId: 2 });
  assert.match(state.queries[0].sql, /\(subject, title, description, content, content_url/);
  assert.equal(state.queries[0].params[3], null);
  assert.ok(!state.queries[0].params.includes(undefined));
});

test('daftar materi ringan (tanpa isi penuh), detail membawa isi', async () => {
  state.queries = []; state.answer = () => [[{ id: 1 }]];
  await studentModel.findAllMaterials(9, null);
  assert.match(state.queries[0].sql, /has_content/);
  assert.doesNotMatch(state.queries[0].sql, /m\.content,/);
  state.queries = [];
  await studentModel.findMaterialById(9, 1);
  assert.match(state.queries[0].sql, /m\.content,/);
  state.queries = []; state.answer = () => [[{ id: 1 }]];
  await model.getMaterial(1);
  assert.match(state.queries[0].sql, /m\.content,/);
  state.queries = [];
  await model.listMaterials({ cari: '', halaman: 1, perHalaman: 10, orderColumn: 'm.id', arah: 'desc' }, {});
  assert.doesNotMatch(state.queries[0].sql, /m\.content,/);
  assert.match(state.queries[0].sql, /has_content/);
});
