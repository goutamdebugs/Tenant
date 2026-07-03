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

export class UserService {
  constructor(
    private userRepo: UserRepo = new UserRepo(),
    private roleRepo: RoleRepo = new RoleRepo(),
    private tenantRepo: TenantRepo = new TenantRepo()
  ) {}

  public async register(dto: RegisterDto): Promise<ResponseRegisterDto> {
    return await sequelize.transaction(async (transaction) => {
      const tenantExist = await this.tenantRepo.findByName(dto.companyName);
      if (tenantExist) throw new UserFriendlyException("Tenant already exists", 400);

      const userExist = await this.userRepo.findByEmail(dto.email);
      if (userExist) throw new UserFriendlyException("User with this email already exists", 409);

      const role = await this.roleRepo.findByName("Head");
      if (!role) throw new UserFriendlyException("System Error: 'Head' role not configured", 500);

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
      throw new UserFriendlyException(validation.message, 400);
    }

    const existingUser = await this.userRepo.findByEmail(data.email);
    if (existingUser) throw new UserFriendlyException(`User with email "${data.email}" already exists`, 409);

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
    if (!id || id <= 0) throw new UserFriendlyException("Invalid user ID", 400);
    const user = await this.userRepo.findById(id);
    if (!user) throw new UserFriendlyException(`User with ID ${id} not found`, 404);
    return mapper.map(user, User, ResponseUserDto) as ResponseUserDto;
  }

  public async updateUser(id: number, data: UpdateUserDto): Promise<ResponseUserDto> {
    if (!id || id <= 0) throw new UserFriendlyException("Invalid user ID", 400);
    if (!data.name && !data.surname && !data.email && !data.password) {
      throw new UserFriendlyException("At least one field is required", 400);
    }

    const user = await this.userRepo.findById(id);
    if (!user) throw new UserFriendlyException(`User with ID ${id} not found`, 404);

    if (data.email && data.email !== user.email) {
      const existingUser = await this.userRepo.findByEmail(data.email);
      if (existingUser && existingUser.id !== id) {
        throw new UserFriendlyException(`User with email "${data.email}" already exists`, 409);
      }
    }

    if (data.password) {
      data.password = await bcrypt.hash(data.password, 10);
    }

    const updated = await this.userRepo.update(id, data);
    if (!updated) throw new UserFriendlyException("Failed to update user", 500);

    const updatedUser = await this.userRepo.findById(id);
    return mapper.map(updatedUser, User, ResponseUserDto) as ResponseUserDto;
  }

  public async deleteUser(id: number, currentUser: { userId: number; tenantId: number; roles: string[] }) {
    if (!id || id <= 0) throw new UserFriendlyException("Invalid user ID", 400);
    if (!currentUser.roles.includes("Head")) throw new UserFriendlyException("Access Denied: Only Tenant Head can delete users", 403);

    const targetUser = await this.userRepo.findById(id);
    if (!targetUser) throw new UserFriendlyException(`User with ID ${id} not found`, 404);

    if (targetUser.tenantId !== currentUser.tenantId) {
      throw new UserFriendlyException("Access Denied: You cannot delete users from another tenant", 403);
    }

    const deleted = await this.userRepo.delete(id);
    if (!deleted) throw new UserFriendlyException("Failed to delete user", 500);

    await redisClient.del(`tenant:${currentUser.tenantId}:users`);
    return { success: true, message: "User deleted successfully" };
  }

  public async getUsersByTenant(tenantId: number, currentUser: { userId: number; tenantId: number; roles: string[] }): Promise<ResponseUserDto[]> {
    if (!tenantId || tenantId <= 0) throw new UserFriendlyException("Invalid tenant ID", 400);
    if (!currentUser.roles.includes("Head")) throw new UserFriendlyException("Access Denied: Only Tenant Head can view these users", 403);
    if (tenantId !== currentUser.tenantId) throw new UserFriendlyException("Access Denied: You can only view users of your own organization", 403);

    const cacheKey = `tenant:${tenantId}:users`;
    const cachedUsers = await redisClient.get(cacheKey);

    if (cachedUsers) return JSON.parse(cachedUsers) as ResponseUserDto[];

    const users = await this.userRepo.findByTenantId(tenantId);
    const mappedUsers = mapper.mapArray(users, User, ResponseUserDto);

    await redisClient.setEx(cacheKey, 1800, JSON.stringify(mappedUsers));
    return mappedUsers;
  }

  public async authenticateUser(tenantName: string, email: string, password: string): Promise<ResponseUserDto> {
    if (!tenantName || !email || !password) throw new UserFriendlyException("Tenant name, email, and password are required", 400);

    const tenant = await this.tenantRepo.findByName(tenantName);
    if (!tenant) throw new UserFriendlyException("Tenant not found", 404);

    const user = await this.userRepo.findByEmailWithPassword(email);
    if (!user) throw new UserFriendlyException("Invalid email or password", 401);

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) throw new UserFriendlyException("Invalid email or password", 401);

    return mapper.map(user, User, ResponseUserDto) as ResponseUserDto;
  }

  public async signUp(data: signUpDto & { tenantId: number; roleName: string }): Promise<ResponseUserDto> {
    try {
      UserValidator.validateSignUp(data);
    } catch (validation: any) {
      throw new UserFriendlyException(validation.message, 400);
    }

    const existingUser = await this.userRepo.findByEmail(data.email);
    if (existingUser) throw new UserFriendlyException("User mail already exists", 409);

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const newUser = await this.userRepo.create({ ...data, password: hashedPassword });

    const roleToAssign = await this.roleRepo.findByName(data.roleName);
    if (!roleToAssign) throw new UserFriendlyException(`Role "${data.roleName}" not found`, 404);

    await this.userRepo.assignRole(newUser.id, roleToAssign.id);
    newUser.roles = [roleToAssign as any];

    await redisClient.del(`tenant:${data.tenantId}:users`);

    return mapper.map(newUser, User, ResponseUserDto) as ResponseUserDto;
  }
}