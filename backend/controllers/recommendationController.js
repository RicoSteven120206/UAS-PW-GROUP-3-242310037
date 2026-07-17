// "use strict";

// const mlService = require("../services/mlService");
// const hydrateContents = require("../utils/hydrateContent");
// const { Content, UserInteraction } = require("../models/mysqlModel");
// const QuizResult = require("../models/mongoModel/quizResult");
// const Recommendation = require("../models/mongoModel/recommendation");

// async function cacheResult(userId, items) {
//   if (!userId || !items || !items.length) return;
//   try {
//     await Recommendation.findOneAndUpdate(
//       { userId: Number(userId) },
//       {
//         userId: Number(userId),
//         items: items.map((c) => ({
//           contentId: Number(c.id || c.content_id),
//           title: c.title,
//           score: c.score,
//         })),
//         generatedAt: new Date(),
//       },
//       { upsert: true, new: true } 
//     );
//   } catch (error) {
//     console.error("[RecCache Error]: Gagal menyimpan cache rekomendasi", error.message);
//   }
// }

// async function getFavoriteSubject(userId) {
//   try {
//     const pref = await QuizResult.findOne({ userId: Number(userId) }).lean();
//     return pref ? pref.favoriteSubject : null;
//   } catch (error) {
//     return null;
//   }
// }

// async function getTopSubject(userId) {
//   try {
//     const pref = await AnalyticsSubjectPref.findOne({ user_id: userId }).lean();
//     if (!pref?.subjects?.length) return null;
//     return pref.subjects.sort((a, b) => b.score - a.score)[0]?.subject_name || null;
//   } catch { return null; }
// }

// function handleMlError(res, err) {
//   console.error("[ML ERROR]:", err.message);
  
//   if (err.response) {
//     return res.status(502).json({
//       success: false,
//       message: "Layanan Rekomendasi (ML) mengembalikan error",
//       detail: err.response.data,
//     });
//   }
  
//   if (["ECONNABORTED", "ECONNREFUSED"].includes(err.code)) {
//     return res.status(503).json({
//       success: false,
//       message: "Layanan ML tidak aktif atau tidak dapat dijangkau",
//     });
//   }
  
//   return res.status(500).json({
//     success: false,
//     message: "Internal server error pada backend Express",
//   });
// }

// const recommendationController = {
//   async questionnaire(req, res) {
//     try {
//       const { education_level, grade, scores = {}, favorite_subject, difficulty } = req.body;

//       if (!education_level || grade == null) {
//         return res.status(400).json({
//           success: false,
//           message: "Parameter 'education_level' dan 'grade' wajib diisi",
//         });
//       }

//       const preferred_content_type = [
//         ["video", Number(scores.video || 0)],
//         ["text", Number(scores.text || 0)],
//         ["image", Number(scores.image || 0)],
//       ].sort((a, b) => b[1] - a[1])[0][0];

//       if (req.user) {
//         if (!favorite_subject || !difficulty) {
//           return res.status(400).json({
//             success: false,
//             message: "Parameter 'favorite_subject' dan 'difficulty' wajib untuk user login",
//           });
//         }
        
//         await QuizResult.findOneAndUpdate(
//           { userId: Number(req.user.id) },
//           {
//             userId: Number(req.user.id),
//             favoriteSubject: favorite_subject,
//             favoriteContent: preferred_content_type,
//             difficulty: difficulty,
//           },
//           { upsert: true, new: true, setDefaultsOnInsert: true }
//         );
//       }

//       const mlResult = await mlService.ruleBased({
//         education_level,
//         grade: Number(grade),
//         scores,
//         preferred_content_type,
//         favorite_subject: favorite_subject || null,
//         difficulty: difficulty || null,
//         user_id: req.user ? Number(req.user.id) : null,
//         limit: Number(req.query.limit || 10),
//       });

//       const data = await hydrateContents(mlResult.recommendations);

//       if (req.user) await cacheResult(req.user.id, data);

//       return res.status(200).json({
//         success: true,
//         strategy: "rule-based",
//         preferred_content_type,
//         is_guest: !req.user,
//         total: data.length,
//         data,
//       });
//     } catch (err) {
//       return handleMlError(res, err);
//     }
//   },

//   async contentBased(req, res) {
//     try {
//       const contentId = Number(req.params.contentId);
//       const interaction_type = req.body.interaction_type || req.query.interaction_type || "view";

//       const content = await Content.findByPk(contentId);
//       if (!content) {
//         return res.status(404).json({ success: false, message: "Materi tidak ditemukan di database" });
//       }

//       if (req.user) {
//         await UserInteraction.create({
//           user_id: req.user.id,
//           content_id: contentId,
//           interaction_type: interaction_type,
//           rating: req.body.rating ?? null, 
//           created_by: req.user.email || String(req.user.id),
//         });
//       }

//       const mlResult = await mlService.contentBased({
//         content_id: contentId,
//         user_id: req.user ? Number(req.user.id) : null,
//         interaction_type, 
//         subject_id: content.subject_id,
//         education_level: content.education_level,
//         grade: content.grade,
//         limit: Number(req.query.limit || 10),
//       });

//       const data = await hydrateContents(mlResult.recommendations);
//       if (req.user) await cacheResult(req.user.id, data);

//       return res.status(200).json({
//         success: true,
//         strategy: "content-based",
//         based_on: { content_id: contentId, interaction_type },
//         total: data.length,
//         data,
//       });
//     } catch (err) {
//       return handleMlError(res, err);
//     }
//   },

//   async collaborative(req, res) {
//     try {
//       if (!req.user) {
//         return res.status(401).json({ success: false, message: "Akses ditolak: Login diperlukan" });
//       }
      
//       const userId = Number(req.user.id);
//       const favoriteSubject = await getFavoriteSubject(userId);

//       const mlResult = await mlService.collaborative({
//         user_id: userId,
//         favorite_subject: favoriteSubject,
//         limit: Number(req.query.limit || 10),
//       });

//       const data = await hydrateContents(mlResult.recommendations);

//       if (data.length > 0) {
//         await cacheResult(userId, data);
//         return res.status(200).json({ 
//           success: true, 
//           strategy: "collaborative", 
//           total: data.length, 
//           data 
//         });
//       }

//       const cached = await Recommendation.findOne({ userId: userId }).lean();
//       return res.status(200).json({
//         success: true,
//         strategy: "collaborative",
//         fallback: true,
//         message: "Data interaksi belum cukup untuk komputasi, menampilkan rekomendasi tersimpan.",
//         total: cached?.items?.length || 0,
//         data: cached?.items || [],
//       });
//     } catch (err) {
//       return handleMlError(res, err);
//     }
//   },

//   async hybrid(req, res) {
//     try {
//       if (!req.user) return res.status(401).json({ success: false, message: "Login diperlukan" });
//       const userId       = Number(req.user.id);
//       const favoriteSubj = await getTopSubject(userId);

//       const mlResult = await mlService.hybrid({
//         user_id:                userId,
//         education_level:        req.user.education_level,
//         grade:                  req.user.grade,
//         preferred_content_type: null,
//         favorite_subject:       favoriteSubj,
//         difficulty:             null,
//         limit:                  Number(req.query.limit || 12),
//       });

//       const data = await hydrateContents(mlResult.recommendations);
//       if (data.length) await cacheResult(userId, data, "hybrid");

//       return res.json({
//         success:  true,
//         strategy: "hybrid",
//         meta:     mlResult.meta || {},
//         total:    data.length,
//         data,
//       });
//     } catch (err) { return handleMlError(res, err); }
//   },

//   async quizProgress(req, res) {
//     try {
//       if (!req.user) return res.status(401).json({ success: false, message: "Login diperlukan" });

//       const mlResult = await mlService.quizProgress({
//         user_id: Number(req.user.id),
//         limit:   Number(req.query.limit || 10),
//       });

//       const data = await hydrateContents(mlResult.recommendations);

//       return res.json({
//         success:  true,
//         strategy: "quiz-progress",
//         meta:     mlResult.meta || {},
//         total:    data.length,
//         data,
//       });
//     } catch (err) { return handleMlError(res, err); }
//   },

//   async myRecommendations(req, res) {
//     try {
//       const cached = await Recommendation.findOne({ userId: Number(req.user.id) }).lean();
      
//       if (!cached || !cached.items || cached.items.length === 0) {
//         return res.status(200).json({ 
//           success: true, 
//           message: "Belum ada rekomendasi. Silakan isi kuesioner awal terlebih dahulu.",
//           total: 0,
//           data: [] 
//         });
//       }

//       return res.status(200).json({
//         success: true,
//         generated_at: cached.generatedAt,
//         total: cached.items.length,
//         data: cached.items,
//       });
//     } catch (err) {
//       console.error("[Cache Error]", err);
//       return res.status(500).json({ success: false, message: "Gagal mengambil rekomendasi dari sistem" });
//     }
//   },
// };

// module.exports = recommendationController;

// "use strict";

// // Import Singleton Engine yang sudah Anda buat
// const engine = require("../services/engine"); // Sesuaikan path-nya

// const recommendationController = {
//   /**
//    * Endpoint: GET /recommendations/hybrid
//    * Rekomendasi utama untuk user (gabungan Rule, Content, dan Collab)
//    */
//   getHybridRecommendations: async (req, res) => {
//     try {
//       // Asumsi: userId didapat dari middleware autentikasi (misal: JWT)
//       // Gunakan fallback ke req.query.userId untuk keperluan testing
//       const userId = req.user?.id || req.query.userId; 
      
//       if (!userId) {
//         return res.status(400).json({ success: false, message: "User ID diperlukan" });
//       }

//       // Ambil parameter dari query string HTTP
//       const { 
//         education_level, 
//         grade, 
//         preferred_content_type, 
//         favorite_subject, 
//         difficulty, 
//         limit 
//       } = req.query;

//       const params = {
//         education_level,
//         grade: grade ? Number(grade) : undefined,
//         preferred_content_type,
//         favorite_subject,
//         difficulty,
//         limit: limit ? Number(limit) : 12,
//       };

//       const result = await engine.recommendHybrid(userId, params);

//       return res.status(200).json({
//         success: true,
//         data: result
//       });
//     } catch (error) {
//       console.error("[Controller] Error getHybridRecommendations:", error);
//       return res.status(500).json({ success: false, message: "Internal Server Error" });
//     }
//   },

//   /**
//    * Endpoint: GET /recommendations/content/:contentId
//    * Rekomendasi materi serupa berdasarkan materi yang sedang dibuka
//    */
//   getSimilarContent: async (req, res) => {
//     try {
//       const { contentId } = req.params;
//       const { interactionType, limit } = req.query;
//       const userId = req.user?.id || req.query.userId;

//       if (!contentId) {
//         return res.status(400).json({ success: false, message: "Content ID diperlukan" });
//       }

//       const result = await engine.recommendContentBased(
//         Number(contentId),
//         interactionType || "view",
//         userId,
//         limit ? Number(limit) : 10
//       );

//       return res.status(200).json({
//         success: true,
//         data: result
//       });
//     } catch (error) {
//       console.error("[Controller] Error getSimilarContent:", error);
//       return res.status(500).json({ success: false, message: "Internal Server Error" });
//     }
//   },

//   /**
//    * Endpoint: POST /recommendations/train
//    * Trigger manual untuk melatih ulang model (Biasanya untuk Admin)
//    */
//   trainModel: async (req, res) => {
//     try {
//       const result = await engine.train();
      
//       if (result.status === "already_training") {
//         return res.status(429).json({ 
//           success: false, 
//           message: "Proses training sedang berjalan, harap tunggu." 
//         });
//       }

//       return res.status(200).json({
//         success: true,
//         message: "Training selesai",
//         data: result
//       });
//     } catch (error) {
//       console.error("[Controller] Error trainModel:", error);
//       return res.status(500).json({ success: false, message: "Gagal melatih model" });
//     }
//   }
// };

// module.exports = recommendationController;

"use strict";

const engine = require("../services/engine");
const { derivePreferredType } = require("../services/ruleBased"); 
const { Content, UserInteraction } = require("../models/mysqlModel");
const QuizResult = require("../models/mongoModel/quizResult");
const hydrateContents = require("../utils/hydrateContent"); 

const recommendationController = {
  /**
   * POST /api/recommendations/questionnaire
   */
  questionnaire: async (req, res) => {
    try {
      const { education_level, grade, scores = {}, favorite_subject, difficulty } = req.body;

      if (!education_level || grade == null) {
        return res.status(400).json({
          success: false,
          message: "Parameter 'education_level' dan 'grade' wajib diisi",
        });
      }

      const preferred_content_type = derivePreferredType(scores);

      if (req.user) {
        await QuizResult.findOneAndUpdate(
          { userId: Number(req.user.id) },
          {
            userId: Number(req.user.id),
            favoriteSubject: favorite_subject,
            favoriteContent: preferred_content_type,
            difficulty: difficulty,
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      }

      const params = {
        education_level,
        grade: Number(grade),
        preferred_content_type,
        favorite_subject: favorite_subject || null,
        difficulty: difficulty || null,
        limit: Number(req.query.limit || 10),
      };

      const rawResult = await engine.recommendRuleBased(params);
      const data = await hydrateContents(rawResult);

      return res.status(200).json({
        success: true,
        strategy: "rule-based",
        preferred_content_type,
        is_guest: !req.user,
        total: data.length,
        data,
      });
    } catch (error) {
      console.error("[Controller] Error questionnaire:", error);
      return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
  },

  /**
   * GET /api/recommendations/hybrid
   */
  getHybridRecommendations: async (req, res) => {
    try {
      const userId = req.user?.id || req.query.userId;
      if (!userId) {
        return res.status(400).json({ success: false, message: "User ID diperlukan (Silakan login)" });
      }

      const params = {
        education_level: req.user?.education_level || req.query.education_level,
        grade: req.user?.grade ? Number(req.user.grade) : (req.query.grade ? Number(req.query.grade) : undefined),
        preferred_content_type: req.query.preferred_content_type,
        favorite_subject: req.query.favorite_subject,
        difficulty: req.query.difficulty,
        limit: req.query.limit ? Number(req.query.limit) : 12,
      };

      const result = await engine.recommendHybrid(userId, params);
      const data = await hydrateContents(result.items);

      return res.status(200).json({
        success: true,
        strategy: "hybrid",
        weights: result.weights,
        total: data.length,
        data: data,
      });
    } catch (error) {
      console.error("[Controller] Error getHybridRecommendations:", error);
      return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
  },

  /**
   * GET /api/recommendations/content/:contentId
   */
  getSimilarContent: async (req, res) => {
    try {
      const { contentId } = req.params;
      const { interactionType, limit } = req.query;
      const userId = req.user?.id || req.query.userId || null;

      if (!contentId) {
        return res.status(400).json({ success: false, message: "Content ID diperlukan" });
      }

      const content = await Content.findByPk(contentId);
      if (!content) {
        return res.status(404).json({ success: false, message: "Materi tidak ditemukan" });
      }

      const type = interactionType || "view";
      if (req.user) {
        await UserInteraction.create({
          user_id: req.user.id,
          content_id: Number(contentId),
          interaction_type: type,
          rating: req.body.rating || null,
          created_by: req.user.email || String(req.user.id),
        });
      }

      const rawResult = await engine.recommendContentBased(
        Number(contentId),
        type,
        userId,
        limit ? Number(limit) : 10
      );

      const data = await hydrateContents(rawResult);

      return res.status(200).json({
        success: true,
        strategy: "content-based",
        based_on: { content_id: Number(contentId), interaction_type: type },
        total: data.length,
        data: data,
      });
    } catch (error) {
      console.error("[Controller] Error getSimilarContent:", error);
      return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
  },

  /**
   * POST /api/recommendations/train
   */
  trainModel: async (req, res) => {
    try {
      const result = await engine.train();

      if (result.status === "already_training") {
        return res.status(429).json({
          success: false,
          message: "Proses training sedang berjalan di background, harap tunggu.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Model berhasil dilatih ulang secara langsung!",
        meta: result,
      });
    } catch (error) {
      console.error("[Controller] Error trainModel:", error);
      return res.status(500).json({ success: false, message: "Gagal melatih model" });
    }
  },
};

module.exports = recommendationController;