'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('audit_logs', {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      tenant_id: { type: Sequelize.INTEGER, allowNull: false },
      user_id: { type: Sequelize.INTEGER, allowNull: true },
      action: { type: Sequelize.STRING(50), allowNull: false },
      resource: { type: Sequelize.STRING(255), allowNull: false },
      payload: { type: Sequelize.JSONB },
      response_body: { type: Sequelize.JSONB },
      status_code: { type: Sequelize.INTEGER },
      ip_address: { type: Sequelize.STRING(45) },
      user_agent: { type: Sequelize.TEXT },
      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
  },
  down: async (queryInterface) => {
    await queryInterface.dropTable('audit_logs');
  }
};
