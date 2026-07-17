"use strict";
const { Subject, Content } = require("../models/mysqlModel");

const subjectController = {

  // GET /api/subjects
  async list(req, res) {
    try {
      const data = await Subject.findAll({
        order: [["id", "ASC"]],
      });
      return res.json({ success: true, data });
    } catch (err) {
      console.error("subjectController.list:", err.message);
      return res.status(500).json({ success: false, message: "Gagal mengambil daftar subject" });
    }
  },

  // GET /api/subjects/:id
  async detail(req, res) {
    try {
      const subject = await Subject.findByPk(req.params.id, {
        include: [
          {
            model:      Content,
            as:         "contents",      // ✅ wajib cocok dengan alias di asosiasi
            attributes: ["id", "title", "content_type", "difficulty", "education_level", "grade"],
          },
        ],
      });

      if (!subject) {
        return res.status(404).json({ success: false, message: "Subject tidak ditemukan" });
      }

      return res.json({ success: true, data: subject });
    } catch (err) {
      console.error("subjectController.detail:", err.message);
      return res.status(500).json({ success: false, message: "Gagal mengambil detail subject" });
    }
  },

  // POST /api/subjects
  async create(req, res) {
    try {
      const { name, description } = req.body;
      if (!name) {
        return res.status(400).json({ success: false, message: "name wajib diisi" });
      }
      const subject = await Subject.create({ name, description });
      return res.status(201).json({ success: true, data: subject });
    } catch (err) {
      console.error("subjectController.create:", err.message);
      return res.status(400).json({ success: false, message: err.message });
    }
  },

  // PUT /api/subjects/:id
  async update(req, res) {
    try {
      const subject = await Subject.findByPk(req.params.id);
      if (!subject) {
        return res.status(404).json({ success: false, message: "Subject tidak ditemukan" });
      }
      await subject.update({ name: req.body.name, description: req.body.description });
      return res.json({ success: true, data: subject });
    } catch (err) {
      console.error("subjectController.update:", err.message);
      return res.status(400).json({ success: false, message: err.message });
    }
  },

  // DELETE /api/subjects/:id
  async remove(req, res) {
    try {
      const subject = await Subject.findByPk(req.params.id);
      if (!subject) {
        return res.status(404).json({ success: false, message: "Subject tidak ditemukan" });
      }
      await subject.destroy(); // Content terkait ikut CASCADE
      return res.json({ success: true, message: "Subject dihapus" });
    } catch (err) {
      console.error("subjectController.remove:", err.message);
      return res.status(500).json({ success: false, message: "Gagal menghapus subject" });
    }
  },
};

module.exports = subjectController;