"use strict";
const { Model } = require("sequelize");
const bcrypt = require("bcrypt");

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.UserInteraction, {
        foreignKey: "user_id",
        as: "interactions",
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      });
    }

    async matchPassword(plainPassword) {
      return bcrypt.compare(plainPassword, this.password);
    }
  }

  User.init(
    {
      id: { 
        type: DataTypes.BIGINT, 
        primaryKey: true, 
        autoIncrement: true 
      },
      name: { 
        type: DataTypes.STRING(200), 
        allowNull: false 
      },
      email: { 
        type: DataTypes.STRING(200), 
        unique: true, 
        allowNull: false 
      },
      password: { 
        type: DataTypes.STRING(255), 
        allowNull: false 
      },
      education_level: { 
        type: DataTypes.ENUM("SD", "SMP", "SMA"), 
        allowNull: false 
      },
      grade: { 
        type: DataTypes.TINYINT, 
        allowNull: false 
      },

      // ◄ BARU: Kolom Foto Profil & Preferences (JSON)
      profile_image: {
        type: DataTypes.TEXT,
        allowNull: true, // Boleh null jika belum upload
        defaultValue: null,
      },
      preferences: {
        type: DataTypes.TEXT,
        allowNull: true, // Boleh null jika belum mengisi kuesioner
        defaultValue: null,
        comment: "JSON: { education_level, grade, favorite_subject, difficulty, preferred_content_type, scores }",
      },

      role: {
        type: DataTypes.ENUM("admin", "user"),
        allowNull: false,
        defaultValue: "user",
      },
      is_active: { 
        type: DataTypes.BOOLEAN, 
        allowNull: false, 
        defaultValue: true 
      },
      created_by: { 
        type: DataTypes.STRING, 
        field: "created_by" 
      },
      updated_by: { 
        type: DataTypes.STRING, 
        field: "updated_by" 
      },
    },
    {
      sequelize,
      modelName: "User",
      tableName: "users",
      timestamps: true,
      underscored: true,
      createdAt: "created_at",
      updated_at: "updated_at",

      hooks: {
        beforeCreate: async (user) => {
          if (user.password) user.password = await bcrypt.hash(user.password, 10);
        },
        beforeUpdate: async (user) => {
          if (user.changed("password")) {
            user.password = await bcrypt.hash(user.password, 10);
          }
        },
      },

      defaultScope: { attributes: { exclude: ["password"] } },
      scopes: { withPassword: { attributes: {} } },
    }
  );

  return User;
};