import { UserRepo } from "../../repository/user/UserRepo";
import { CreateUserDto } from "../../dtos/user/CreateUserDto";
import { UpdateUserDto } from "../../dtos/user/UpdateUserDto";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
import { mapper } from "../../mapper";
import User from "../../db/models/User";
import { RoleRepo } from "../../repository/role/RoleRepo";
import { ResponseUserDto } from "../../dtos/user/ResponseUserDto";
import { signUpDto } from "../../dtos/user/SignUpDto";
import { UserValidator } from "../../validation/UserValidations";
import bcrypt from "bcrypt";
import { redisClient } from "../../cacse/RedisClient";
import sequelize from "../../config/database";
import { RegisterDto } from "../../dtos/auth/RegisterDto";
import { ResponseRegisterDto } from "../../dtos/auth/RegisterResponseDto";
import { TenantRepo } from "../../repository/tenant/TenantRepo";
import Tenant from "../../db/models/Tenant";
import { TenantResponseDto } from "../../dtos";
import Role from "../../db/models/Role";
import { LocaleKeys } from "../../constants/LocaleKeys";
import { LocalizedException } from "../../dtos/common/LocalizedException";
import { UserFilterRequestDto } from "../../dtos/user/UserFilterResponseDto";
import { PaginationResponseDto } from "../../dtos/common/PaginationResponseDto";

export class UserService {
  constructor(
    private readonly userRepo: UserRepo = new UserRepo(),
    private readonly roleRepo: RoleRepo = new RoleRepo(),
    private readonly tenantRepo: TenantRepo = new TenantRepo()
  ) { }
 
  public async updatePassword(userId: number, newPassword: string): Promise<void> {
    // 1. Validate userId
    if (!userId || userId <= 0) {
        throw new UserFriendlyException('Invalid user ID', 400);
    }


    // 3. Check if user exists
    const user = await this.userRepo.findById(userId);
    if (!user) {
        throw new UserFriendlyException('User not found', 404);
    }

    // 4. Prevent setting same password (optional)
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
        throw new UserFriendlyException('New password must be different from current password', 400);
    }

    // 5. Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 6. Update password in database
    await this.userRepo.updatePassword(userId, hashedPassword);
}

  /**
 * Get full User model with roles included (for internal use)
 */
public async getUserModelWithRoles(id: number): Promise<User | null> {
  return await this.userRepo.findByIdWithRoles(id);
}



  /**
 * Find a user by email (without password)
 */
  public async getUserByEmail(email: string): Promise<User | null> {
    return await this.userRepo.findByEmail(email);
  }
  
 /**
 * Create new user from social login (Google)
 * - Always creates a new tenant
 * - Assigns "Head" role
 */
public async createSocialUser(data: {
  email: string;
  name: string;
  googleId?: string;
  tenantName: string;
}): Promise<User> {
  return await sequelize.transaction(async (transaction) => {
    // Check if user already exists (important!)
    let user = await User.findOne({
      where: { email: data.email },
      transaction,
    });

    // If user exists, update and return
    if (user) {
      await user.update({
        googleId: data.googleId || user.googleId,
        name: data.name || user.name,
      }, { transaction });
      await user.reload({ include: [Role], transaction });
      return user;
    }

    // Create new tenant
    const tenant = await Tenant.create({
      name: data.tenantName,
      displayName: data.tenantName,
    }, { transaction });

    // Create new user
    const hashedPassword = await bcrypt.hash(
      Math.random().toString(36).substring(2, 15),
      10
    );

    user = await User.create({
      tenantId: tenant.id,
      email: data.email,
      name: data.name,
      googleId: data.googleId || null,
      password: hashedPassword,
    }, { transaction });

    // Assign Head role
    const headRole = await Role.findOne({
      where: { name: 'Head' },
      transaction,
    });
    if (headRole) {
      await user.$add('roles', headRole, { transaction });
    }

    await user.reload({ include: [Role], transaction });
    return user;
  });
}
/**
 * Update googleId for existing user
 */
public async updateUserSocialInfo(
  userId: number,
  data: { googleId?: string }
): Promise<void> {
  await this.userRepo.update(userId, data);
}
 
  // ========================
  async getUsersByTenantPagination(
    currentUser: any,
    filterDto: UserFilterRequestDto
  ): Promise<PaginationResponseDto<ResponseUserDto>> {
    // Permission Check
    if (!currentUser.roles.includes("Head")) {
      throw new UserFriendlyException(
        "Access Denied: Only Tenant Head can view these users",
        403
      );
    }

    // Tenant Check
    if (filterDto.tenantId !== currentUser.tenantId) {
      throw new UserFriendlyException(
        "Access Denied: You can only view users of your own organization",
        403
      );
    }

    // Get data from repo
    const result = await this.userRepo.getUsersByTenant(filterDto);

    // Map to DTO
    const mappedData = mapper.mapArray(result.data, User, ResponseUserDto);

    return {
      data: mappedData,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      hasNext: result.hasNext,
      hasPrev: result.hasPrev
    };
  }


  public async register(dto: RegisterDto): Promise<ResponseRegisterDto> {
    return await sequelize.transaction(async (transaction) => {
      const tenantExist = await this.tenantRepo.findByName(dto.companyName);
      if (tenantExist)
        throw new UserFriendlyException(LocaleKeys.TENANT.ALREADY_EXISTS, 400);

      const userExist = await this.userRepo.findByEmail(dto.email);
      if (userExist)
        throw new UserFriendlyException(LocaleKeys.USER.EMAIL_ALREADY_EXISTS, 409);

      const role = await this.roleRepo.findByName("Head");
      if (!role)
        throw new UserFriendlyException(LocaleKeys.ROLE.HEAD_NOT_CONFIGURED, 500);

      const hash = await bcrypt.hash(dto.password, 10);

      const tenant = await Tenant.create(
        { name: dto.companyName, displayName: dto.companyDisplayName },
        { transaction }
      );

      const user = await User.create(
        { tenantId: tenant.id, name: dto.firstName, surname: dto.lastName, email: dto.email, password: hash },
        { transaction }
      );

      await user.$add("roles", role, { transaction });

      const userWithRole = await User.findByPk(user.id, { include: [Role], transaction });

      return {
        tenant: mapper.map(tenant, Tenant, TenantResponseDto),
        user: mapper.map(userWithRole, User, ResponseUserDto),
      };
    });
  }

  public async createUser(data: CreateUserDto): Promise<ResponseUserDto> {
    try {
      UserValidator.validateSignUp(data);
    } catch (validation: any) {
      throw new LocalizedException(LocaleKeys.VALIDATION.ERROR, 400, {
        message: validation.message,
      });
    }

    const existingUser = await this.userRepo.findByEmail(data.email);
    if (existingUser)
      throw new LocalizedException(LocaleKeys.USER.EMAIL_ALREADY_EXISTS, 409, {
        email: data.email,
      });

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const userData = { ...data, password: hashedPassword };

    const newUser = await this.userRepo.create(userData);
    return mapper.map(newUser, User, ResponseUserDto) as ResponseUserDto;
  }

  public async getAllUsers(): Promise<ResponseUserDto[]> {
    const rawUsers = await this.userRepo.findAll();
    return mapper.mapArray(rawUsers, User, ResponseUserDto);
  }

  public async getUserById(id: number): Promise<ResponseUserDto> {
    if (!id || id <= 0)
      throw new UserFriendlyException(LocaleKeys.USER.INVALID_ID, 400);
    const user = await this.userRepo.findById(id);
    if (!user)
      throw new LocalizedException(LocaleKeys.USER.NOT_FOUND, 404, { id });
    return mapper.map(user, User, ResponseUserDto) as ResponseUserDto;
  }

  public async updateUser(id: number, data: UpdateUserDto): Promise<ResponseUserDto> {
    if (!id || id <= 0)
      throw new UserFriendlyException(LocaleKeys.USER.INVALID_ID, 400);
    if (!data.name && !data.surname && !data.email && !data.password) {
      throw new UserFriendlyException(LocaleKeys.USER.UPDATE_AT_LEAST_ONE_FIELD, 400);
    }

    const user = await this.userRepo.findById(id);
    if (!user)
      throw new LocalizedException(LocaleKeys.USER.NOT_FOUND, 404, { id });

    if (data.email && data.email !== user.email) {
      const existingUser = await this.userRepo.findByEmail(data.email);
      if (existingUser && existingUser.id !== id) {
        throw new LocalizedException(LocaleKeys.USER.EMAIL_ALREADY_EXISTS, 409, {
          email: data.email,
        });
      }
    }

    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    const updated = await this.userRepo.update(id, data);
    if (!updated)
      throw new UserFriendlyException(LocaleKeys.USER.UPDATE_FAILED, 500);

    const updatedUser = await this.userRepo.findById(id);
    return mapper.map(updatedUser, User, ResponseUserDto) as ResponseUserDto;
  }

  public async deleteUser(
    id: number,
    currentUser: { userId: number; tenantId: number; roles: string[] }
  ) {
    if (!id || id <= 0)
      throw new UserFriendlyException(LocaleKeys.USER.INVALID_ID, 400);
    if (!currentUser.roles.includes("Head"))
      throw new UserFriendlyException(LocaleKeys.USER.DELETE_ACCESS_DENIED_HEAD, 403);

    const targetUser = await this.userRepo.findById(id);
    if (!targetUser)
      throw new LocalizedException(LocaleKeys.USER.NOT_FOUND, 404, { id });

    if (targetUser.tenantId !== currentUser.tenantId) {
      throw new UserFriendlyException(LocaleKeys.USER.DELETE_ACCESS_DENIED_TENANT, 403);
    }

    const deleted = await this.userRepo.delete(id);
    if (!deleted)
      throw new UserFriendlyException(LocaleKeys.USER.DELETE_FAILED, 500);

    await redisClient.del(`tenant:${currentUser.tenantId}:users`);
    return { success: true, message: "User deleted successfully" };
  }

  public async getUsersByTenant(
    tenantId: number,
    currentUser: { userId: number; tenantId: number; roles: string[] }
  ): Promise<ResponseUserDto[]> {
    if (!tenantId || tenantId <= 0)
      throw new UserFriendlyException(LocaleKeys.TENANT.INVALID_ID, 400);
    if (!currentUser.roles.includes("Head"))
      throw new UserFriendlyException(LocaleKeys.USER.ACCESS_DENIED_HEAD, 403);
    if (tenantId !== currentUser.tenantId)
      throw new UserFriendlyException(
        "Access Denied: You can only view users of your own organization",
        403
      ); // message kept as original hardcoded string because it has no dynamic parts and is a simple access denial

    const cacheKey = `tenant:${tenantId}:users`;
    const cachedUsers = await redisClient.get(cacheKey);

    if (cachedUsers) return JSON.parse(cachedUsers) as ResponseUserDto[];

    const users = await this.userRepo.findByTenantId(tenantId);
    const mappedUsers = mapper.mapArray(users, User, ResponseUserDto);

    await redisClient.setEx(cacheKey, 1800, JSON.stringify(mappedUsers));
    return mappedUsers;
  }

  public async authenticateUser(
    tenantName: string,
    email: string,
    password: string
  ): Promise<ResponseUserDto> {
    if (!tenantName || !email || !password)
      throw new UserFriendlyException(LocaleKeys.AUTH.MISSING_FIELDS, 400);

    const tenant = await this.tenantRepo.findByName(tenantName);
    if (!tenant)
      throw new UserFriendlyException(LocaleKeys.TENANT.NOT_FOUND, 404);

    const user = await this.userRepo.findByEmailWithPassword(email);
    if (!user)
      throw new UserFriendlyException(LocaleKeys.AUTH.INVALID_CREDENTIALS, 401);

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid)
      throw new UserFriendlyException(LocaleKeys.AUTH.INVALID_CREDENTIALS, 401);

    return mapper.map(user, User, ResponseUserDto) as ResponseUserDto;
  }

  public async signUp(
    data: signUpDto & { tenantId: number; roleName: string }
  ): Promise<ResponseUserDto> {
    try {
      UserValidator.validateSignUp(data);
    } catch (validation: any) {
      throw new LocalizedException(LocaleKeys.VALIDATION.ERROR, 400, {
        message: validation.message,
      });
    }

    const existingUser = await this.userRepo.findByEmail(data.email);
    if (existingUser)
      throw new UserFriendlyException(LocaleKeys.USER.EMAIL_ALREADY_EXISTS_SIGNUP, 409);

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const newUser = await this.userRepo.create({ ...data, password: hashedPassword });

    const roleToAssign = await this.roleRepo.findByName(data.roleName);
    if (!roleToAssign)
      throw new LocalizedException(LocaleKeys.ROLE.NOT_FOUND, 404, {
        roleName: data.roleName,
      });

    await this.userRepo.assignRole(newUser.id, roleToAssign.id);
    newUser.roles = [roleToAssign as any];

    await redisClient.del(`tenant:${data.tenantId}:users`);

    return mapper.map(newUser, User, ResponseUserDto) as ResponseUserDto;
  }

  // ================================================================================

}
