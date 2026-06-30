'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("tenant_editions", "stripeCustomerId");
    await queryInterface.removeColumn("tenant_editions", "stripeCheckoutSessionId");
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn("tenant_editions", "stripeCustomerId", { type: Sequelize.STRING });
    await queryInterface.addColumn("tenant_editions", "stripeCheckoutSessionId", { type: Sequelize.STRING });
  }
};
