'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('payment_histories', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      tenantId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'tenants', 
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE' // if a Tenant is deleted, all its payment histories will also be deleted
      },
      editionId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'editions', 
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT' // if an Edition is deleted, its payment histories will not be deleted
      },
      amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false
      },
      currency: {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: 'usd'
      },
      paymentStatus: {
        type: Sequelize.ENUM('pending', 'success', 'failed'),
        allowNull: false,
        defaultValue: 'pending'
      },
      stripeCheckoutSessionId: {
        type: Sequelize.STRING,
        allowNull: false
      },
      stripePaymentIntentId: {
        type: Sequelize.STRING,
        allowNull: true
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      deletedAt: {
        type: Sequelize.DATE,
        allowNull: true // Paranoid   
      }
    });
  },

  async down(queryInterface, Sequelize) {
    
    await queryInterface.dropTable('payment_histories');
  }
};