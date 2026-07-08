// migrations/20260707072038-get_payment_history.js

module.exports = {
  /**
   * Create PostgreSQL function: getPaymentWithHistory
   * This function returns payment history summary for a specific tenant
   * Returns: TenantId, TenantName, TotalPayments, TotalAmount
   */
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION getPaymentWithHistory(
          p_tenantId INT
      )
      RETURNS TABLE(
          TenantId INT,
          TenantName VARCHAR,
          TotalPayments BIGINT,
          TotalAmount NUMERIC
      )
      LANGUAGE plpgsql
      AS
      $$
      BEGIN
          RETURN QUERY
          SELECT
              t.id,
              t.name,
              COUNT(ph.id)::BIGINT,
              COALESCE(SUM(ph.amount), 0)
          FROM tenants t
          LEFT JOIN payment_histories ph
              ON ph."tenantId" = t.id
          WHERE t.id = p_tenantId
          GROUP BY t.id, t.name;
      END;
      $$;
    `);

    console.log(' Function "getPaymentWithHistory" created successfully');
  },

  /**
   * Drop the function if rollback is needed
   */
  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      DROP FUNCTION IF EXISTS getPaymentWithHistory(INT);
    `);

    console.log(' Function "getPaymentWithHistory" dropped successfully');
  }
};