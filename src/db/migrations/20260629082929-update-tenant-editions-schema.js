'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      // ==========================================================
      // Billing Cycle
      // ==========================================================
      await queryInterface.addColumn(
        "tenant_editions",
        "billingCycle",
        {
          type: Sequelize.ENUM(
            "weekly",
            "monthly",
            "yearly"
          ),
          allowNull: false,
          defaultValue: "monthly",
        },
        { transaction }
      );

      // ==========================================================
      // Subscription Status
      // ==========================================================
      await queryInterface.addColumn(
        "tenant_editions",
        "status",
        {
          type: Sequelize.ENUM(
            "pending",
            "trial",
            "active",
            "cancelled",
            "expired"
          ),
          allowNull: false,
          defaultValue: "pending",
        },
        { transaction }
      );

      // ==========================================================
      // Stripe Customer Id
      // ==========================================================
      await queryInterface.addColumn(
        "tenant_editions",
        "stripeCustomerId",
        {
          type: Sequelize.STRING,
          allowNull: true,
        },
        { transaction }
      );

      // ==========================================================
      // Stripe Subscription Id
      // ==========================================================
      await queryInterface.addColumn(
        "tenant_editions",
        "stripeSubscriptionId",
        {
          type: Sequelize.STRING,
          allowNull: true,
        },
        { transaction }
      );

      // ==========================================================
      // Stripe Checkout Session Id
      // ==========================================================
      await queryInterface.addColumn(
        "tenant_editions",
        "stripeCheckoutSessionId",
        {
          type: Sequelize.STRING,
          allowNull: true,
        },
        { transaction }
      );

      // ==========================================================
      // startDate Nullable
      // ==========================================================
      await queryInterface.changeColumn(
        "tenant_editions",
        "startDate",
        {
          type: Sequelize.DATE,
          allowNull: true,
        },
        { transaction }
      );

      // ==========================================================
      // Indexes
      // ==========================================================

      await queryInterface.addIndex(
        "tenant_editions",
        ["tenantId"],
        {
          name: "tenant_editions_tenant_idx",
          transaction,
        }
      );

      await queryInterface.addIndex(
        "tenant_editions",
        ["stripeCustomerId"],
        {
          name: "tenant_editions_customer_idx",
          transaction,
        }
      );

      await queryInterface.addIndex(
        "tenant_editions",
        ["stripeSubscriptionId"],
        {
          name: "tenant_editions_subscription_unique_idx",
          unique: true,
          transaction,
        }
      );

      await queryInterface.addIndex(
        "tenant_editions",
        ["stripeCheckoutSessionId"],
        {
          name: "tenant_editions_checkout_unique_idx",
          unique: true,
          transaction,
        }
      );

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();

    try {

      // ==========================================================
      // Remove Indexes
      // ==========================================================

      await queryInterface.removeIndex(
        "tenant_editions",
        "tenant_editions_tenant_idx",
        { transaction }
      );

      await queryInterface.removeIndex(
        "tenant_editions",
        "tenant_editions_customer_idx",
        { transaction }
      );

      await queryInterface.removeIndex(
        "tenant_editions",
        "tenant_editions_subscription_unique_idx",
        { transaction }
      );

      await queryInterface.removeIndex(
        "tenant_editions",
        "tenant_editions_checkout_unique_idx",
        { transaction }
      );

      // ==========================================================
      // Remove Columns
      // ==========================================================

      await queryInterface.removeColumn(
        "tenant_editions",
        "billingCycle",
        { transaction }
      );

      await queryInterface.removeColumn(
        "tenant_editions",
        "status",
        { transaction }
      );

      await queryInterface.removeColumn(
        "tenant_editions",
        "stripeCustomerId",
        { transaction }
      );

      await queryInterface.removeColumn(
        "tenant_editions",
        "stripeSubscriptionId",
        { transaction }
      );

      await queryInterface.removeColumn(
        "tenant_editions",
        "stripeCheckoutSessionId",
        { transaction }
      );

      // ==========================================================
      // Restore startDate
      // ==========================================================

      await queryInterface.changeColumn(
        "tenant_editions",
        "startDate",
        {
          type: Sequelize.DATE,
          allowNull: false,
        },
        { transaction }
      );

      // ==========================================================
      // Drop ENUM Types (Postgres)
      // ==========================================================

      if (queryInterface.sequelize.options.dialect === "postgres") {

        await queryInterface.sequelize.query(
          'DROP TYPE IF EXISTS "enum_tenant_editions_billingCycle" CASCADE;',
          { transaction }
        );

        await queryInterface.sequelize.query(
          'DROP TYPE IF EXISTS "enum_tenant_editions_status" CASCADE;',
          { transaction }
        );
      }

      await transaction.commit();

    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  },
};