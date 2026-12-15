const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

const { parseLiveMeetingUrl } = require('../src/utils/livePlatform');
const { createZoomSignature } = require('../src/controllers/zoom.controller');

function callSync(fn, req) {
  let out = null;
  const res = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(body) { out = { status: this.statusCode, body }; return this; },
  };
  fn(req, res);
  return out;
}

test('livePlatform: deteksi Zoom, ekstrak meeting_number dan passcode', () => {
  const r = parseLiveMeetingUrl('https://us05web.zoom.us/j/123-456-7890?pwd=AbCdEf123');
  assert.equal(r.platform_type, 'zoom');
  assert.equal(r.meeting_number, '1234567890');
  assert.equal(r.passcode, 'AbCdEf123');
  assert.equal(r.video_id, null);
});

test('livePlatform: deteksi YouTube Live dan Google Meet', () => {
  const yt = parseLiveMeetingUrl('https://www.youtube.com/live/WK02nJth4MI?si=abc');
  assert.equal(yt.platform_type, 'youtube');
  assert.equal(yt.video_id, 'WK02nJth4MI');

  const gm = parseLiveMeetingUrl('https://meet.google.com/abc-defg-hij');
  assert.equal(gm.platform_type, 'google_meet');
  assert.equal(gm.meeting_number, null);
});

test('zoom signature: menghasilkan JWT HS256 valid dan membersihkan spasi/strip', () => {
  const prevId = process.env.ZOOM_SDK_CLIENT_ID;
  const prevSec = process.env.ZOOM_SDK_CLIENT_SECRET;
  process.env.ZOOM_SDK_CLIENT_ID = 'test_zoom_key_123';
  process.env.ZOOM_SDK_CLIENT_SECRET = 'test_zoom_secret_456';

  try {
    const r = callSync(createZoomSignature, {
      body: { meetingNumber: '123-456 7890', role: 0 },
    });
    assert.equal(r.status, 200);
    assert.equal(r.body.success, true);
    assert.equal(r.body.data.meetingNumber, '1234567890');

    const decoded = jwt.verify(r.body.data.signature, 'test_zoom_secret_456', { algorithms: ['HS256'] });
    assert.equal(decoded.appKey, 'test_zoom_key_123');
    assert.equal(decoded.sdkKey, 'test_zoom_key_123');
    assert.equal(decoded.mn, '1234567890');
    assert.equal(decoded.role, 0);
    assert.equal(decoded.tokenExp, decoded.exp);

    const bad = callSync(createZoomSignature, { body: { meetingNumber: 'abc' } });
    assert.equal(bad.status, 400);
  } finally {
    process.env.ZOOM_SDK_CLIENT_ID = prevId || '';
    process.env.ZOOM_SDK_CLIENT_SECRET = prevSec || '';
  }
});

test('zoom signature: menolak 503 bila env belum diisi', () => {
  const prevId = process.env.ZOOM_SDK_CLIENT_ID;
  const prevSec = process.env.ZOOM_SDK_CLIENT_SECRET;
  process.env.ZOOM_SDK_CLIENT_ID = '';
  process.env.ZOOM_SDK_CLIENT_SECRET = '';
  try {
    const r = callSync(createZoomSignature, { body: { meetingNumber: '1234567890' } });
    assert.equal(r.status, 503);
  } finally {
    process.env.ZOOM_SDK_CLIENT_ID = prevId || '';
    process.env.ZOOM_SDK_CLIENT_SECRET = prevSec || '';
  }
});
