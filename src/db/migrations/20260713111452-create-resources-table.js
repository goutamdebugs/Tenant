"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("resources", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },

      tenant_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "tenants",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },

      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },

      type: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },

      classification: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },

      department: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },

      owner_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },

      created_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },

      updated_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },

      deleted_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },

      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },

      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
      },

      deletedAt: {
        allowNull: true,
        type: Sequelize.DATE,
      },
    });

    // Optional indexes
    await queryInterface.addIndex("resources", ["tenant_id"]);
    await queryInterface.addIndex("resources", ["owner_id"]);
    await queryInterface.addIndex("resources", ["classification"]);
    await queryInterface.addIndex("resources", ["department"]);
    await queryInterface.addIndex("resources", ["type"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("resources");
  },
};