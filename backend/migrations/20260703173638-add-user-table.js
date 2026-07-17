"use strict";
/** Tambah kolom profile_image dan preferences ke tabel users */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "profile_image", {
      type:      Sequelize.TEXT,
      allowNull: true,
      defaultValue: null,
    });
    await queryInterface.addColumn("users", "preferences", {
      // Simpan sebagai TEXT (JSON.stringify), kompatibel MySQL tanpa JSON type
      type:      Sequelize.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: "JSON: { education_level, grade, favorite_subject, difficulty, preferred_content_type, scores }",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "profile_image");
    await queryInterface.removeColumn("users", "preferences");
  },
};
