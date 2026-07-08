CREATE OR REPLACE FUNCTION GetTenantDashboard(
    p_tenantId INT
)
RETURNS TABLE(
    TenantId INT,
    TenantName VARCHAR,
    TotalUsers BIGINT,
    ActiveSubscriptions BIGINT,
    TotalPayment NUMERIC
)
LANGUAGE plpgsql
AS
$$
BEGIN
    RETURN QUERY
    SELECT
        p_tenantId,

        (SELECT name
         FROM tenants
         WHERE id = p_tenantId),

        (SELECT COUNT(*)
         FROM users
         WHERE "tenantId" = p_tenantId),

        (SELECT COUNT(*)
         FROM tenant_editions
         WHERE "tenantId" = p_tenantId),

        (SELECT COALESCE(SUM(amount), 0)
         FROM payment_histories
         WHERE "tenantId" = p_tenantId);
END;
$$;