import { Sequelize } from "sequelize";
import sequelize from "../../config/database"; 

import Tenant from "./Tenant";
import Edition from "./Edition";
import User from "./User";
import TenantEdition from "./TenantEdition";

import PaymentHistory from "./PaymentHistory"; 
import PaymentStatusLog from "./PaymentStatusLog";
import { AuditLog } from "./AuditLog";
import UserMedia from "./UserMedia";

// Add these exports
import AbacPolicy from './AbacPolicy';
import Resource from './Resource';
// ==========================================
// Existing Associations 
// ==========================================
Tenant.hasMany(User, { foreignKey: "tenantId" });
User.belongsTo(Tenant, { foreignKey: "tenantId" });

Tenant.belongsToMany(Edition, { through: TenantEdition, foreignKey: "tenantId" });
Edition.belongsToMany(Tenant, { through: TenantEdition, foreignKey: "editionId" });


// one to ma
Tenant.hasMany(PaymentHistory, { foreignKey: "tenantId" });
PaymentHistory.belongsTo(Tenant, { foreignKey: "tenantId" });

// edition 
Edition.hasMany(PaymentHistory, { foreignKey: "editionId" });
PaymentHistory.belongsTo(Edition, { foreignKey: "editionId" });

// UserMedia relationship
User.hasMany(UserMedia, { foreignKey: "userId" });
UserMedia.belongsTo(User, { foreignKey: "userId" });
// ==========================================
// Database Object Export
// ==========================================
const db = {
  sequelize,
  Sequelize,
  Tenant,
  Edition,
  User,
  TenantEdition,
  PaymentHistory, 
  PaymentStatusLog,
  AuditLog,
  UserMedia,
   AbacPolicy,  
  Resource, 
};

export default db;