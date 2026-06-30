'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add stripeCustomerId column to tenants table
     */
    await queryInterface.addColumn('tenants', 'stripeCustomerId', {
      type: Sequelize.STRING,
      allowNull: true,
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Remove stripeCustomerId column if rollback is needed
     */
    await queryInterface.removeColumn('tenants', 'stripeCustomerId');
  }
};