"use strict";

/** Mengubah tipe data kolom profile_image dan preferences menjadi TEXT */
module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Ubah tipe data profile_image menjadi TEXT
    await queryInterface.changeColumn("users", "profile_image", {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: null,
    });

    // 2. Ubah tipe data preferences menjadi TEXT
    await queryInterface.changeColumn("users", "preferences", {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: "JSON: { education_level, grade, favorite_subject, difficulty, preferred_content_type, scores }",
    });
  },

  async down(queryInterface, Sequelize) {
    // Kembalikan tipe data ke STRING (VARCHAR) jika sewaktu-waktu dilakukan db:migrate:undo
    await queryInterface.changeColumn("users", "profile_image", {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });

    await queryInterface.changeColumn("users", "preferences", {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });
  },
};