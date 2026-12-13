const test = require('node:test');
const assert = require('node:assert/strict');
const { parseVideoUrl } = require('../src/utils/videoEmbed');

test('YouTube watch, youtu.be, shorts, embed menghasilkan embed_url & thumbnail', () => {
  const urls = [
    'https://www.youtube.com/watch?v=q80WfmtMXlQ',
    'https://youtu.be/q80WfmtMXlQ',
    'https://www.youtube.com/shorts/q80WfmtMXlQ',
    'https://www.youtube.com/embed/q80WfmtMXlQ',
  ];
  for (const url of urls) {
    const r = parseVideoUrl(url);
    assert.equal(r.platform, 'youtube');
    assert.equal(r.video_id, 'q80WfmtMXlQ');
    assert.equal(r.can_embed, true);
    assert.equal(r.player_type, 'youtube');
    assert.equal(r.thumbnail_url, 'https://img.youtube.com/vi/q80WfmtMXlQ/hqdefault.jpg');
    assert.match(r.embed_url, /^https:\/\/www\.youtube-nocookie\.com\/embed\/q80WfmtMXlQ/);
  }
});

test('YouTube placeholder tidak valid (example1 / xxxx) -> can_embed false', () => {
  assert.equal(parseVideoUrl('https://www.youtube.com/watch?v=example1').can_embed, false);
  assert.equal(parseVideoUrl('https://youtu.be/xxxx').can_embed, false);
});

test('TikTok, Instagram Reel, Google Drive, dan MP4 langsung dikenali', () => {
  const tt = parseVideoUrl('https://www.tiktok.com/@belajarutbk/video/7312345678901234567');
  assert.equal(tt.platform, 'tiktok');
  assert.equal(tt.can_embed, true);
  assert.equal(tt.player_type, 'webview');

  const ig = parseVideoUrl('https://www.instagram.com/reel/C8abcDEF123/');
  assert.equal(ig.platform, 'instagram');
  assert.equal(ig.embed_url, 'https://www.instagram.com/reel/C8abcDEF123/embed');

  const gd = parseVideoUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view');
  assert.equal(gd.platform, 'google_drive');
  assert.equal(gd.can_embed, true);

  const mp4 = parseVideoUrl('https://res.cloudinary.com/demo/video/upload/v1/sample.mp4');
  assert.equal(mp4.platform, 'direct');
  assert.equal(mp4.player_type, 'video_file');
});
