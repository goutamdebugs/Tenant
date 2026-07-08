"use strict";

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`

    -- ==========================================================
    -- Drop old trigger/function if exists
    -- ==========================================================

    DROP TRIGGER IF EXISTS payment_status_log_trigger
    ON payment_histories;

    DROP FUNCTION IF EXISTS log_payment_status_change();


    -- ==========================================================
    -- Trigger Function
    -- ==========================================================

    CREATE OR REPLACE FUNCTION log_payment_status_change()
    RETURNS TRIGGER
    AS
    $$
    BEGIN

        ----------------------------------------------------------
        -- Log only when payment status actually changes
        ----------------------------------------------------------

        IF OLD."paymentStatus" IS DISTINCT FROM NEW."paymentStatus" THEN

            INSERT INTO payment_status_logs
            (
                "paymentHistoryId",
                "oldStatus",
                "newStatus",
                "changedBy",
                "changedAt"
            )
            VALUES
            (
                NEW.id,
                OLD."paymentStatus",
                NEW."paymentStatus",
                'system',
                NOW()
            );

            ------------------------------------------------------
            -- Debug Message
            ------------------------------------------------------

            RAISE NOTICE
            'Payment % status changed from % to %',
            NEW.id,
            OLD."paymentStatus",
            NEW."paymentStatus";

        END IF;

        RETURN NEW;

    END;

    $$ LANGUAGE plpgsql;


    -- ==========================================================
    -- Create Trigger
    -- ==========================================================

    CREATE TRIGGER payment_status_log_trigger
    AFTER UPDATE OF "paymentStatus"
    ON payment_histories
    FOR EACH ROW
    EXECUTE FUNCTION log_payment_status_change();

    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`

    DROP TRIGGER IF EXISTS payment_status_log_trigger
    ON payment_histories;

    DROP FUNCTION IF EXISTS log_payment_status_change();

    `);
  },
};