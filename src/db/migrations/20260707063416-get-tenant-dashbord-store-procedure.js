const fs = require("fs");
const path = require("path");

module.exports = {
  async up(queryInterface) {
    const filePath = path.resolve(
      __dirname,
      "../procedures/get_tenant_dashboard.sql"
    );

    console.log("SQL File:", filePath);

    const sql = fs.readFileSync(filePath, "utf8");

    console.log(sql);

    await queryInterface.sequelize.query(sql);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      DROP FUNCTION IF EXISTS GetTenantDashboard(INT);
    `);
  }
};