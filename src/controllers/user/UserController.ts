import { Controller, Get, Post, Put, Delete, Body, Path, Route, Tags, Header, Security, Request } from "tsoa";
import { UserService } from "../../services/user/UserService";
import { CreateUserDto } from "../../dtos/user/CreateUserDto";
import { UpdateUserDto } from "../../dtos/user/UpdateUserDto";
import { DeleteUserDto } from "../../dtos/user/DeleteUserDto";
import { ResponseUserDto } from "../../dtos/user/ResponseUserDto";
import { LoginDto } from "../../dtos/user/LogInDto";
import { ResponseDto } from "../../dtos/common/ResponseDto";
import { signUpDto } from "../../dtos/user/SignUpDto";
import { RegisterDto } from "../../dtos/auth/RegisterDto";
import { ResponseRegisterDto } from "../../dtos/auth/RegisterResponseDto";
import { AuthRequest } from "../../middlewares/authMiddleware";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
import { Request as ExpressRequest } from "express";
import { JwtUtility } from "../../shared/JwtUtility";

@Route("users")
@Tags("User")
export class UserController extends Controller {
  constructor(private userService: UserService = new UserService()) {
    super();
  }

  @Post("register")
  public async register(@Body() body: RegisterDto): Promise<ResponseDto<ResponseRegisterDto | null>> {
    return await ResponseDto.ReturnResult(() => this.userService.register(body));
  }

  @Post("createuserwithtenant")
  public async createUserWithTenant(@Body() requestBody: CreateUserDto): Promise<ResponseDto<ResponseUserDto | null>> {
    return await ResponseDto.ReturnResult(() => this.userService.createUser(requestBody));
  }

  @Get("getallusers")
  public async getAllUsers(): Promise<ResponseDto<ResponseUserDto[] | null>> {
    return await ResponseDto.ReturnResult(() => this.userService.getAllUsers());
  }

  @Security("jwt")
  @Get("getuserbyid/{id}")
  public async getUserById(@Path() id: number): Promise<ResponseDto<ResponseUserDto | null>> {
    return await ResponseDto.ReturnResult(() => this.userService.getUserById(id));
  }

  @Security("jwt")
  @Put("updateuser/{id}")
  public async updateUser(@Path() id: number, @Body() requestBody: UpdateUserDto): Promise<ResponseDto<ResponseUserDto | null>> {
    return await ResponseDto.ReturnResult(() => this.userService.updateUser(id, requestBody));
  }

  @Security("jwt")
  @Delete("deleteuser/{id}")
  public async deleteUser(@Path() id: number, @Request() req: any): Promise<ResponseDto<DeleteUserDto | null>> {
    return await ResponseDto.ReturnResult(() => this.userService.deleteUser(id, req.user));
  }

  @Get("getusersbytenant")
  @Security("jwt")
  public async getUsersByTenant(@Request() req: AuthRequest, @Header("x-tenant-id") tenantIdHeader: string): Promise<ResponseDto<ResponseUserDto[] | null>> {
    return await ResponseDto.ReturnResult(async () => {
      const tenantId = parseInt(tenantIdHeader);
      if (!tenantId || isNaN(tenantId) || tenantId <= 0) throw new UserFriendlyException("Valid x-tenant-id header is required", 400);
      if (req.user!.tenantId !== tenantId) throw new UserFriendlyException("You can only access users from your tenant", 403);
      
      return await this.userService.getUsersByTenant(tenantId, req.user!);
    });
  }

  @Post("login")
  public async login(
    @Body() requestBody: LoginDto,
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<{ token: string; user: ResponseUserDto } | null>> {
    return await ResponseDto.ReturnResult(async () => {
      const user = await this.userService.authenticateUser(requestBody.tenantName, requestBody.email, requestBody.password);
      
      const sessionReq = req as any;
      const roles = user.roles ? user.roles.map((r: any) => r.name) : [];

      
      if (sessionReq.session) {
        sessionReq.session.userId = user.id;
        sessionReq.session.tenantId = user.tenantId;
        sessionReq.session.roles = roles;
      }

    
      const token = JwtUtility.generateToken({ userId: user.id, tenantId: user.tenantId, roles: roles });
      return { token, user };
    });
  }

  @Post("signup")
  @Security("jwt")
  public async signUp(
    @Request() req: AuthRequest,
    @Body() body: signUpDto & { roleName: string }
  ): Promise<ResponseDto<{ user: ResponseUserDto } | null>> {
    return await ResponseDto.ReturnResult(async () => {
      if (!req.user?.roles.includes('Head')) {
        throw new UserFriendlyException("Access Denied: Only Tenant Head can create users", 403);
      }

      const tenantId = req.user.tenantId;
      const data = { ...body, tenantId };
      const user = await this.userService.signUp(data);
      
      return { user };
    });
  }
}