"use strict";
const { Op, fn, col, literal } = require("sequelize");
const {
  User,
  UserInteraction,
  UserQuizAttempt,
  Content,
  Subject,
  Quiz,
} = require("../models/mysqlModel");

// ─── GET /api/analytics/my-progress ─────────────────────────────
exports.getMyProgress = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Materi selesai
    const completedCount = await UserInteraction.count({
      where: { user_id: userId, interaction_type: "complete" },
    });

    // 2. Materi disukai / disimpan
    const likedCount     = await UserInteraction.count({ where: { user_id: userId, interaction_type: "like" } });
    const bookmarkedCount= await UserInteraction.count({ where: { user_id: userId, interaction_type: "bookmark" } });
    const viewedCount    = await UserInteraction.count({ where: { user_id: userId, interaction_type: "view" } });

    // 3. Statistik quiz
    const quizAttempts = await UserQuizAttempt.findAll({
      where: { user_id: userId, completed_at: { [Op.ne]: null } },
      attributes: ["score", "status"],
    });
    const totalQuiz  = quizAttempts.length;
    const passedQuiz = quizAttempts.filter((a) => a.status === "pass").length;
    const avgScore   = totalQuiz > 0
      ? Math.round(quizAttempts.reduce((s, a) => s + Number(a.score || 0), 0) / totalQuiz)
      : 0;

    // 4. Konten yang tersedia di jenjang user (untuk % progress)
    const totalAvailable = await Content.count({
      where: { education_level: req.user.education_level, grade: req.user.grade },
    });

    // 5. Streak: hitung hari berturut-turut dengan aktivitas (sederhana)
    const recentActivity = await UserInteraction.findAll({
      where: { user_id: userId },
      attributes: ["created_at"],
      order: [["created_at", "DESC"]],
      limit: 30,
    });

    let streak = 0;
    if (recentActivity.length > 0) {
      const dates = [...new Set(
        recentActivity.map((a) => new Date(a.created_at).toDateString())
      )];
      const today = new Date().toDateString();
      if (dates[0] === today || dates[0] === new Date(Date.now() - 86400000).toDateString()) {
        streak = 1;
        for (let i = 1; i < dates.length; i++) {
          const diff = (new Date(dates[i - 1]) - new Date(dates[i])) / 86400000;
          if (Math.round(diff) === 1) streak++;
          else break;
        }
      }
    }

    return res.json({
      success: true,
      data: {
        completed_content:  completedCount,
        viewed_content:     viewedCount,
        liked_content:      likedCount,
        bookmarked_content: bookmarkedCount,
        total_available:    totalAvailable,
        progress_pct:       totalAvailable > 0 ? Math.round((completedCount / totalAvailable) * 100) : 0,
        quiz: {
          total:    totalQuiz,
          passed:   passedQuiz,
          failed:   totalQuiz - passedQuiz,
          avg_score: avgScore,
          pass_ratio: totalQuiz > 0 ? Math.round((passedQuiz / totalQuiz) * 100) : 0,
        },
        streak_days: streak,
      },
    });
  } catch (err) {
    console.error("getMyProgress:", err);
    return res.status(500).json({ success: false, message: "Gagal mengambil progres" });
  }
};

// ─── GET /api/analytics/leaderboard ─────────────────────────────
exports.getLeaderboard = async (req, res) => {
  try {
    const eduLevel = req.query.education_level || req.user?.education_level;
    const grade    = req.query.grade            || req.user?.grade;

    // Hitung completed per user dari interaction
    const completions = await UserInteraction.findAll({
      where:      { interaction_type: "complete" },
      attributes: ["user_id", [fn("COUNT", col("UserInteraction.id")), "completed_count"]],
      group:      ["user_id"],
      order:      [[fn("COUNT", col("UserInteraction.id")), "DESC"]],
      limit:      20,
      include: [{
        model:      User,
        attributes: ["id", "name", "education_level", "grade", "profile_image"],
        where: {
          is_active: true,
          role:      "user",
          ...(eduLevel ? { education_level: eduLevel } : {}),
          ...(grade    ? { grade: Number(grade) }       : {}),
        },
        required: true,
      }],
    });

    // Hitung avg quiz score per user
    const quizStats = await UserQuizAttempt.findAll({
      where:      { completed_at: { [Op.ne]: null } },
      attributes: ["user_id", [fn("AVG", col("score")), "avg_score"], [fn("COUNT", col("UserQuizAttempt.id")), "quiz_count"]],
      group:      ["user_id"],
    });
    const quizMap = {};
    quizStats.forEach((q) => {
      quizMap[q.user_id] = {
        avg_score:  Math.round(Number(q.getDataValue("avg_score")) || 0),
        quiz_count: Number(q.getDataValue("quiz_count")) || 0,
      };
    });

    const rows = completions.map((c, i) => ({
      rank:            i + 1,
      user_id:         c.User.id,
      name:            c.User.name,
      education_level: c.User.education_level,
      grade:           c.User.grade,
      profile_image:   c.User.profile_image || null,
      completed_count: Number(c.getDataValue("completed_count")) || 0,
      avg_quiz_score:  quizMap[c.User.id]?.avg_score  || 0,
      quiz_count:      quizMap[c.User.id]?.quiz_count || 0,
    }));

    // Tambahkan rank user yang sedang login jika tidak masuk top 20
    let myRank = rows.findIndex((r) => r.user_id === req.user?.id) + 1;
    if (myRank === 0 && req.user) {
      const myCompleted = await UserInteraction.count({
        where: { user_id: req.user.id, interaction_type: "complete" },
      });
      const above = await UserInteraction.count({
        where:  { interaction_type: "complete" },
        distinct: true,
        col:    "user_id",
        having: literal(`COUNT(id) > ${myCompleted}`),
      }).catch(() => rows.length);
      myRank = above + 1;
    }

    return res.json({
      success: true,
      my_rank: myRank || null,
      data:    rows,
    });
  } catch (err) {
    console.error("getLeaderboard:", err);
    return res.status(500).json({ success: false, message: "Gagal mengambil leaderboard" });
  }
};

// ─── GET /api/analytics/quiz-history ────────────────────────────
exports.getQuizHistory = async (req, res) => {
  try {
    const attempts = await UserQuizAttempt.findAll({
      where:   { user_id: req.user.id, completed_at: { [Op.ne]: null } },
      order:   [["completed_at", "DESC"]],
      limit:   20,
      include: [{
        model:   Quiz,
        as:      "quiz",
        attributes: ["id", "title", "passing_score"],
        include: [{
          model:      Content,
          as:         "content",
          attributes: ["id", "title", "thumbnail_url", "content_type"],
          include:    [{ model: Subject, as: "subject", attributes: ["id", "name"] }],
        }],
      }],
    });

    const data = attempts.map((a) => ({
      attempt_id:    a.id,
      score:         Number(a.score),
      status:        a.status,
      passing_score: a.quiz?.passing_score,
      completed_at:  a.completed_at,
      content: {
        id:            a.quiz?.content?.id,
        title:         a.quiz?.content?.title || a.quiz?.title || "Quiz",
        thumbnail_url: a.quiz?.content?.thumbnail_url || null,
        content_type:  a.quiz?.content?.content_type  || null,
        subject_name:  a.quiz?.content?.subject?.name || "-",
      },
    }));

    return res.json({ success: true, data });
  } catch (err) {
    console.error("getQuizHistory:", err);
    return res.status(500).json({ success: false, message: "Gagal mengambil riwayat quiz" });
  }
};
