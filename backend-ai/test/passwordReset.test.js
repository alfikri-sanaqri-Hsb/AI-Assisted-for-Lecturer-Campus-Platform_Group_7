const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword } = require('../src/utils/password');

// Stub database pool sebelum controller/model di-require agar tidak memicu koneksi MySQL saat unit test
const dbPath = require.resolve('../src/config/database');
const fakePool = { query: async () => [[]] };
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: fakePool };

const userModel = require('../src/models/user.model');
const { confirmReset } = require('../src/controllers/passwordReset.controller');

function makeRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test('reset password menolak 400 jika kata sandi baru sama dengan kata sandi lama', async () => {
  const oldHash = await hashPassword('PasswordLama123');
  const origFind = userModel.findUserByEmail;
  const origUpdate = userModel.updatePasswordHash;

  let passwordUpdated = false;
  fakePool.query = async (sql) => {
    if (sql.includes('SUM(attempts)')) return [[{ total: 0 }]];
    if (sql.includes('FROM password_resets')) {
      return [[{
        id: 1,
        email: 'siswa@test.id',
        code: '123456',
        attempts: 0,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      }]];
    }
    return [{ affectedRows: 1 }];
  };
  userModel.findUserByEmail = async () => ({
    id: 42,
    email: 'siswa@test.id',
    password_hash: oldHash,
  });
  userModel.updatePasswordHash = async () => {
    passwordUpdated = true;
  };

  try {
    const req = {
      body: {
        email: 'siswa@test.id',
        code: '123456',
        new_password: 'PasswordLama123',
      },
    };
    const res = makeRes();
    let nextErr = null;
    await confirmReset(req, res, (err) => { nextErr = err; });

    assert.equal(nextErr, null);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.success, false);
    assert.match(res.body.message, /tidak boleh sama dengan kata sandi lama/i);
    assert.equal(passwordUpdated, false);
  } finally {
    userModel.findUserByEmail = origFind;
    userModel.updatePasswordHash = origUpdate;
  }
});

test('reset password menerima 200 jika kata sandi baru berbeda dari kata sandi lama', async () => {
  const oldHash = await hashPassword('PasswordLama123');
  const origFind = userModel.findUserByEmail;
  const origUpdate = userModel.updatePasswordHash;

  let savedHash = null;
  fakePool.query = async (sql) => {
    if (sql.includes('SUM(attempts)')) return [[{ total: 0 }]];
    if (sql.includes('FROM password_resets')) {
      return [[{
        id: 1,
        email: 'siswa@test.id',
        code: '123456',
        attempts: 0,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      }]];
    }
    return [{ affectedRows: 1 }];
  };
  userModel.findUserByEmail = async () => ({
    id: 42,
    email: 'siswa@test.id',
    password_hash: oldHash,
  });
  userModel.updatePasswordHash = async (_id, hash) => {
    savedHash = hash;
  };

  try {
    const req = {
      body: {
        email: 'siswa@test.id',
        code: '123456',
        new_password: 'PasswordBaru999',
      },
    };
    const res = makeRes();
    let nextErr = null;
    await confirmReset(req, res, (err) => { nextErr = err; });

    assert.equal(nextErr, null);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.ok(savedHash && savedHash !== oldHash);
  } finally {
    userModel.findUserByEmail = origFind;
    userModel.updatePasswordHash = origUpdate;
  }
});
