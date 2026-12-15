const rankingModel = require('../models/ranking.model');

// GET /api/ranking?mode=practice|tryout&tryout_id=&limit=20
// - mode=tryout   : peringkat berdasarkan batch tryout terbaru yang aktif (atau tryout_id jika dikirim)
// - mode=practice : peringkat berdasarkan Total XP (total_xp DESC)
async function getRanking(req, res, next) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const mode = req.query.mode === undefined || req.query.mode === '' ? 'all' : String(req.query.mode);

    if (!rankingModel.MODES.includes(mode)) {
      const err = new Error("Parameter mode harus 'practice' atau 'tryout'");
      err.statusCode = 400;
      throw err;
    }

    let tryoutId = null;
    let activeTryout = null;

    if (req.query.tryout_id !== undefined && req.query.tryout_id !== '') {
      const tid = Number(req.query.tryout_id);
      if (!Number.isInteger(tid) || tid <= 0) {
        const err = new Error('Parameter tryout_id tidak valid');
        err.statusCode = 400;
        throw err;
      }
      tryoutId = tid;
      if (mode === 'tryout') {
        activeTryout = await rankingModel.getTryoutBatchMeta(tryoutId);
      }
    } else if (mode === 'tryout') {
      // Otomatis kunci ke batch tryout terbaru yang aktif (tidak merata-rata tryout lama)
      activeTryout = await rankingModel.getLatestActiveTryout();
      if (activeTryout) {
        tryoutId = activeTryout.id;
      }
    }

    const [rows, totalUsers, userTryoutStats] = await Promise.all([
      rankingModel.getRankedUsers(mode, { tryoutId }),
      rankingModel.getTotalUsers(),
      mode === 'tryout' ? rankingModel.getUserTryoutSummary(req.user.id, tryoutId) : Promise.resolve(null),
    ]);

    const ranking = rows.map((r, index) => {
      const totalXp = Number(r.total_xp !== undefined && r.total_xp !== null ? r.total_xp : r.points || 0);
      const tryoutScore = Number(r.score !== undefined && r.score !== null ? r.score : r.average_score || 0);
      return {
        rank: index + 1,
        user_id: Number(r.user_id),
        name: r.full_name,
        full_name: r.full_name,
        avatar_url: r.avatar_url || null,
        profile_picture: r.avatar_url || null,
        major: r.major || null,
        target_ptn: r.target_ptn || null,
        points: mode === 'tryout' ? Number(r.points || 0) : totalXp,
        total_xp: totalXp,
        score: mode === 'tryout' ? tryoutScore : totalXp,
        average_score: mode === 'tryout' ? tryoutScore : totalXp,
        practice_accuracy: r.practice_accuracy !== undefined ? Number(r.practice_accuracy) : undefined,
        score_label: mode === 'tryout' ? `Skor ${tryoutScore}` : `${totalXp} XP`,
        is_me: Number(r.user_id) === Number(req.user.id),
      };
    });

    const me = ranking.find((r) => r.is_me) || null;

    const payload = {
      mode,
      ranking_basis: mode === 'tryout' ? 'latest_tryout_batch' : 'total_xp',
      ranking_label:
        mode === 'tryout'
          ? (activeTryout ? `Peringkat ${activeTryout.title}` : 'Peringkat Tryout Terbaru')
          : 'Berdasarkan Total XP',
      tryout_id: tryoutId,
      active_tryout: activeTryout,
      total_users: totalUsers,
      total_participants: ranking.length,
      my_rank: me ? me.rank : null,
      my_points: me ? me.points : 0,
      my_total_xp: me ? me.total_xp : 0,
      my_score: me ? me.score : 0,
      my_average_score: me ? me.average_score : 0,
      top: ranking.slice(0, limit),
    };

    if (mode === 'tryout' && userTryoutStats) {
      payload.latest_tryout_avg_score = userTryoutStats.latest_tryout_avg_score;
      payload.highest_tryout_avg_score = userTryoutStats.highest_tryout_avg_score;
      payload.overall_tryout_avg_score = userTryoutStats.overall_tryout_avg_score;
      payload.total_tryouts_completed = userTryoutStats.total_tryouts_completed;
    }

    return res.json({
      success: true,
      message: 'Daftar ranking',
      data: payload,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getRanking };
