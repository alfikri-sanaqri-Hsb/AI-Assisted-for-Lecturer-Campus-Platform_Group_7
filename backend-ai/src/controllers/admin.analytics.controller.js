const analyticsModel = require('../models/admin.analytics.model');
const handler = require('../utils/handler');
const v = require('../utils/validators');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/admin/analytics?days=30&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
const getAnalytics = handler(async (req, res) => {
  const days =
    req.query.days !== undefined && req.query.days !== ''
      ? v.int(req.query.days, 'days', { min: 1, max: 365 })
      : 30;

  let startDate = null;
  let endDate = null;
  if (req.query.start_date !== undefined && req.query.start_date !== '') {
    const s = String(req.query.start_date).trim();
    if (!DATE_RE.test(s)) throw v.bad('start_date harus berformat YYYY-MM-DD');
    startDate = s;
  }
  if (req.query.end_date !== undefined && req.query.end_date !== '') {
    const e = String(req.query.end_date).trim();
    if (!DATE_RE.test(e)) throw v.bad('end_date harus berformat YYYY-MM-DD');
    endDate = e;
  }

  const data = await analyticsModel.getAnalytics({ days, startDate, endDate });
  res.json({
    success: true,
    message: 'Analitik dashboard admin',
    data,
  });
});

module.exports = { getAnalytics };
