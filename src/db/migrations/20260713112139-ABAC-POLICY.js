"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("abac_policies", {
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

      effect: {
        type: Sequelize.STRING(10),
        allowNull: false,
        defaultValue: "ALLOW",
      },

      subject_roles: {
        type: Sequelize.ARRAY(Sequelize.TEXT),
        allowNull: false,
        defaultValue: [],
      },

      resource_type: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },

      resource_department: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },

      action: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },

      is_active: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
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
        type: Sequelize.DATE,
        allowNull: true,
      },
    });

    await queryInterface.addIndex("abac_policies", ["tenant_id"]);
    await queryInterface.addIndex("abac_policies", ["resource_type"]);
    await queryInterface.addIndex("abac_policies", ["resource_department"]);
    await queryInterface.addIndex("abac_policies", ["action"]);
    await queryInterface.addIndex("abac_policies", ["is_active"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("abac_policies");
  },
};