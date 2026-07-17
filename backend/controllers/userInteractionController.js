// "use strict";
// const { UserInteraction, Content } = require("../models/mysqlModel");

// const UserInteractionController = {
//   async record(req, res) {
//     try {
//       const { content_id, interaction_type, rating } = req.body;

//       if (!content_id || !interaction_type) {
//         return res.status(400).json({
//           success: false,
//           message: "content_id dan interaction_type wajib diisi",
//         });
//       }

//       const content = await Content.findByPk(content_id);
//       if (!content) {
//         return res.status(404).json({ success: false, message: "Materi tidak ditemukan" });
//       }

//       const interaction = await UserInteraction.create({
//         user_id: req.user.id,
//         content_id,
//         interaction_type, 
//         rating: rating ?? null,
//         created_by: req.user.email || String(req.user.id),
//       });

//       return res.status(201).json({ success: true, data: interaction });
//     } catch (err) {
//       console.error(err);
//       return res.status(500).json({ success: false, message: "Internal server error" });
//     }
//   },

//   async myHistory(req, res) {
//     try {
//       const history = await UserInteraction.findAll({
//         where: { user_id: req.user.id },
//         include: [{ model: Content, as: "content" }],
//         order: [["created_at", "DESC"]],
//       });
//       return res.json({ success: true, data: history });
//     } catch (err) {
//       console.error(err);
//       return res.status(500).json({ success: false, message: "Internal server error" });
//     }
//   },
// };

// module.exports = UserInteractionController;

"use strict";
// Tambahkan model User dan Subject jika berada dalam satu file yang sama
const { UserInteraction, Content, User, Subject } = require("../models/mysqlModel");

const UserInteractionController = {
  // ── FUNGSI LAMA (DIPERTAHANKAN) ──────────────────────────────────
  async record(req, res) {
    try {
      const { content_id, interaction_type, rating } = req.body;

      if (!content_id || !interaction_type) {
        return res.status(400).json({
          success: false,
          message: "content_id dan interaction_type wajib diisi",
        });
      }

      const content = await Content.findByPk(content_id);
      if (!content) {
        return res.status(404).json({ success: false, message: "Materi tidak ditemukan" });
      }

      const interaction = await UserInteraction.create({
        user_id: req.user.id,
        content_id,
        interaction_type, 
        rating: rating ?? null,
        created_by: req.user.email || String(req.user.id),
      });

      return res.status(201).json({ success: true, data: interaction });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  },

  async myHistory(req, res) {
    try {
      const history = await UserInteraction.findAll({
        where: { user_id: req.user.id },
        include: [{ model: Content, as: "content" }],
        order: [["created_at", "DESC"]],
      });
      return res.json({ success: true, data: history });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  },

  // ── FUNGSI BARU UNTUK ADMIN (DITAMBAHKAN) ────────────────────────
  // 1. Mengambil semua data interaksi/ulasan untuk Admin
  async getAdminInteractions(req, res) {
    try {
      const { interaction_type } = req.query;
      const whereCondition = {};

      // Filter berdasarkan tipe jika dikirim dari frontend (?interaction_type=like)
      if (interaction_type) {
        whereCondition.interaction_type = interaction_type;
      }

      const interactions = await UserInteraction.findAll({
        where: whereCondition,
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "name", "email"], // Kolom yang dibutuhkan frontend
          },
          {
            model: Content,
            as: "content",
            attributes: ["id", "title"],
            include: [
              {
                model: Subject, // Menampilkan nama mata pelajaran materi terkait
                as: "subject",
                attributes: ["name"],
              },
            ],
          },
        ],
        order: [["created_at", "DESC"]], // Tampilkan ulasan terbaru di atas
      });

      // Format response disesuaikan dengan frontend (menggunakan wrapper success dan data)
      return res.json({ success: true, data: interactions });
    } catch (err) {
      console.error("Error getAdminInteractions:", err);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  },

  // 2. Menghapus ulasan/interaksi berdasarkan ID (Moderasi Admin)
  async deleteAdminInteraction(req, res) {
    try {
      const { id } = req.params;

      const interaction = await UserInteraction.findByPk(id);
      if (!interaction) {
        return res.status(404).json({ success: false, message: "Data ulasan tidak ditemukan" });
      }

      await interaction.destroy();

      return res.json({ success: true, message: "Ulasan berhasil dihapus" });
    } catch (err) {
      console.error("Error deleteAdminInteraction:", err);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  },
};

module.exports = UserInteractionController;