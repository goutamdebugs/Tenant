const { faker } = require("@faker-js/faker");
const bcrypt = require("bcrypt");

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      console.log("Starting 1000 demo users seeding...");

      const [roles] = await queryInterface.sequelize.query(
        `SELECT id FROM roles WHERE name = 'User' LIMIT 1;`,
        { transaction }
      );

      if (!roles || roles.length === 0) {
        throw new Error("User role not found. Please run role seeder first.");
      }

      const userRoleId = roles[0].id;
      console.log(`User Role ID: ${userRoleId}`);

      const hashedPassword = await bcrypt.hash("000000", 10);

      const users = [];
      for (let i = 1; i <= 1000; i++) {
        users.push({
          tenantId: 12,
          name: faker.person.firstName(),
          surname: faker.person.lastName(),
          email: faker.internet.email().toLowerCase(),
          password: hashedPassword,
          createdBy: 1,
          updatedBy: 1,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }

      await queryInterface.bulkInsert(
        "users",
        users,
        { transaction }
      );

      console.log(`Inserted ${users.length} users`);

      const [userIds] = await queryInterface.sequelize.query(
        `SELECT id FROM users WHERE "tenantId" = 12 ORDER BY id DESC LIMIT 1000;`,
        { transaction }
      );

      console.log(`Found ${userIds.length} user IDs`);

      const userRoles = userIds.map(user => ({
        userId: user.id,
        roleId: userRoleId,
        createdAt: new Date(),
        updatedAt: new Date()
      }));

      await queryInterface.bulkInsert(
        "user_roles",
        userRoles,
        { transaction }
      );

      console.log(`Successfully assigned roles to ${userRoles.length} users`);

      await transaction.commit();
      console.log("1000 demo users created successfully with User role!");

    } catch (error) {
      console.error("Error in seed:", error);
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      console.log("Rolling back demo users...");

      await queryInterface.sequelize.query(
        `DELETE FROM user_roles WHERE "userId" IN (SELECT id FROM users WHERE "tenantId" = 12);`,
        { transaction }
      );

      await queryInterface.sequelize.query(
        `DELETE FROM users WHERE "tenantId" = 12;`,
        { transaction }
      );

      await transaction.commit();
      console.log("Rollback completed successfully!");

    } catch (error) {
      console.error("Error in rollback:", error);
      await transaction.rollback();
      throw error;
    }
  }
};