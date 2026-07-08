module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("payment_status_logs", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      paymentHistoryId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "payment_histories",
          key: "id",
        },
        onDelete: "CASCADE",
      },
      oldStatus: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      newStatus: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      changedBy: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      changedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
    });

    // Add indexes for better query performance
    await queryInterface.addIndex("payment_status_logs", ["paymentHistoryId"]);
    await queryInterface.addIndex("payment_status_logs", ["changedAt"]);
    await queryInterface.addIndex("payment_status_logs", ["newStatus"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("payment_status_logs");
  },
};