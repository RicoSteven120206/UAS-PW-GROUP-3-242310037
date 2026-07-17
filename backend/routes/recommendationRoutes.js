// // "use strict";
// // const router = require("express").Router();
// // const ctrl   = require("../controllers/recommendationController");
// // const { verifyToken, optionalAuth, checkUserActive } = require("../middlewares/authMiddleware");

// // const auth = [verifyToken, checkUserActive];

// // router.post("/questionnaire", optionalAuth, ctrl.questionnaire);
// // router.get("/content-based/:contentId", optionalAuth, ctrl.contentBased);
// // router.get("/collaborative", ...auth, ctrl.collaborative);
// // router.get("/hybrid", ...auth, ctrl.hybrid);        // ← BARU
// // router.get("/quiz-progress", ...auth, ctrl.quizProgress);  // ← BARU
// // router.get("/me", ...auth, ctrl.myRecommendations);

// // module.exports = router;

// "use strict";

// const express = require("express");
// const router = express.Router();
// const recommendationController = require("../controllers/recommendationController");

// // (Opsional) Import middleware autentikasi Anda jika ada
// // const { verifyToken } = require("../middlewares/auth");

// // 1. Dapatkan rekomendasi hybrid untuk user (Beranda / Homepage)
// // Contoh request: GET /api/recommendations/hybrid?education_level=SMA&grade=10&limit=10
// router.get("/hybrid", recommendationController.getHybridRecommendations);

// // 2. Dapatkan rekomendasi konten serupa (Ditampilkan di bawah detail materi)
// // Contoh request: GET /api/recommendations/content/45?interactionType=view
// router.get("/content/:contentId", recommendationController.getSimilarContent);

// // 3. Endpoint untuk mentrigger proses training secara manual
// // Idealnya endpoint ini dilindungi oleh middleware khusus Admin
// router.post("/train", recommendationController.trainModel);

// module.exports = router;

"use strict";

const express = require("express");
const router = express.Router();
const recommendationController = require("../controllers/recommendationController");

// Catatan: Jika kamu punya middleware verifyToken/Auth, pasang di sini sebagai middleware kedua.
// Contoh: router.post("/questionnaire", verifyToken, recommendationController.questionnaire);

/**
 * @route   POST /api/recommendations/questionnaire
 * @desc    Mengisi kuisioner awal & mendapatkan rekomendasi rule-based
 */
router.post("/questionnaire", recommendationController.questionnaire);

/**
 * @route   GET /api/recommendations/hybrid
 * @desc    Mendapatkan rekomendasi utama beranda (Rule + Content + Collab)
 */
router.get("/hybrid", recommendationController.getHybridRecommendations);

/**
 * @route   GET /api/recommendations/content/:contentId
 * @desc    Mendapatkan materi serupa berdasarkan detail materi yang dibuka
 */
router.get("/content/:contentId", recommendationController.getSimilarContent);

/**
 * @route   POST /api/recommendations/train
 * @desc    Trigger manual untuk melatih ulang model (Akses Admin)
 */
router.post("/train", recommendationController.trainModel);

module.exports = router;