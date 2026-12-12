/**
 * PTN ESTIMATE CONTROLLER
 * Hanya urusan HTTP. Aturan ada di services/ptnEstimate.service.js.
 */

const ptnEstimateService = require('../services/ptnEstimate.service');

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

// POST /api/ai/insights/ptn   body (opsional): { "attempt_id": 3, "utbk_score": 650 }
async function createPtnEstimate(req, res, next) {
  try {
    const options = {};
    const rawAttempt = req.body && req.body.attempt_id;
    if (rawAttempt !== undefined && rawAttempt !== null && rawAttempt !== '') {
      const aid = Number(rawAttempt);
      if (!Number.isInteger(aid) || aid < 1) throw badRequest('attempt_id harus berupa bilangan bulat positif');
      options.attemptId = aid;
    }
    const raw = req.body && req.body.utbk_score;
    if (raw !== undefined && raw !== null && raw !== '') {
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || n > 1000) throw badRequest('utbk_score harus angka antara 0 dan 1000');
      options.utbkScore = n;
    }
    const data = await ptnEstimateService.generate(req.user.id, options);
    const status = data.cached ? 200 : 201;
    const message = data.cached
      ? 'Estimasi peluang PTN diambil dari cache'
      : 'Estimasi peluang PTN berhasil dibuat';
    return res.status(status).json({ success: true, message, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/ai/insights/ptn/attempt/:attemptId
async function getAttemptPtnEstimate(req, res, next) {
  try {
    const attemptId = Number(req.params.attemptId);
    if (!Number.isInteger(attemptId) || attemptId < 1) throw badRequest('attemptId tidak valid');
    const data = await ptnEstimateService.getForAttempt(req.user.id, attemptId);
    return res.json({
      success: true,
      message: data ? 'Estimasi PTN untuk attempt ini' : 'Belum ada estimasi PTN untuk attempt ini',
      data,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/ai/insights/ptn/latest
async function getLatestPtnEstimate(req, res, next) {
  try {
    const data = await ptnEstimateService.latest(req.user.id);
    return res.json({ success: true, message: data ? 'Estimasi PTN terbaru' : 'Belum ada estimasi PTN', data });
  } catch (err) {
    next(err);
  }
}

module.exports = { createPtnEstimate, getAttemptPtnEstimate, getLatestPtnEstimate };
