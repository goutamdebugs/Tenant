'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add googleId column
    await queryInterface.addColumn('users', 'googleId', {
      type: Sequelize.STRING,
      allowNull: true,
    });

    // Add index for faster lookup
    await queryInterface.addIndex('users', ['googleId'], {
      name: 'users_googleId_index',
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remove index
    await queryInterface.removeIndex('users', 'users_googleId_index');
    // Remove column
    await queryInterface.removeColumn('users', 'googleId');
  },
};