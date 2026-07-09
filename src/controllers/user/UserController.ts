import { Controller, Post, Get, Put, Delete, Body, Path, Route, Tags, Header, Security, Request, Query } from "tsoa";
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
import { Request as ExpressRequest } from "express";
import { JwtUtility } from "../../shared/JwtUtility";
import { LocaleKeys } from "../../constants/LocaleKeys";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
import { FilterUserDto } from "../../dtos/user/FilterUserDto";
import { UserFilterRequestDto } from "../../dtos/user/UserFilterResponseDto";

@Route("users")
@Tags("User")
export class UserController extends Controller {
  constructor(private readonly userService: UserService = new UserService()) {
    super();
  }

  @Post("register")
  public async register(@Body() body: RegisterDto): Promise<ResponseDto<ResponseRegisterDto | null>> {
    const result = await this.userService.register(body);
    return ResponseDto.GetResult(result);
  }

  @Post("createuserwithtenant")
  public async createUserWithTenant(@Body() requestBody: CreateUserDto): Promise<ResponseDto<ResponseUserDto | null>> {
    const result = await this.userService.createUser(requestBody);
    return ResponseDto.GetResult(result);
  }

  @Get("getallusers")
  public async getAllUsers(): Promise<ResponseDto<ResponseUserDto[] | null>> {
    const result = await this.userService.getAllUsers();
    return ResponseDto.GetResult(result);
  }

  @Security("jwt")
  @Get("getuserbyid/{id}")
  public async getUserById(@Path() id: number): Promise<ResponseDto<ResponseUserDto | null>> {
    const result = await this.userService.getUserById(id);
    return ResponseDto.GetResult(result);
  }

  @Security("jwt")
  @Put("updateuser/{id}")
  public async updateUser(
    @Path() id: number,
    @Body() requestBody: UpdateUserDto
  ): Promise<ResponseDto<ResponseUserDto | null>> {
    const result = await this.userService.updateUser(id, requestBody);
    return ResponseDto.GetResult(result);
  }

  @Security("jwt")
  @Delete("deleteuser/{id}")
  public async deleteUser(
    @Path() id: number,
    @Request() req: any
  ): Promise<ResponseDto<DeleteUserDto | null>> {
    const result = await this.userService.deleteUser(id, req.user);
    return ResponseDto.GetResult(result);
  }

  @Get("getusersbytenant")
  @Security("jwt")
  public async getUsersByTenant(
    @Request() req: AuthRequest,
    @Header("x-tenant-id") tenantIdHeader: string
  ): Promise<ResponseDto<ResponseUserDto[] | null>> {
    // parsing and basic validation stay here – it’s request extraction, not business logic
    const tenantId = parseInt(tenantIdHeader);
    if (!tenantId || isNaN(tenantId) || tenantId <= 0)
      throw new UserFriendlyException("Valid x-tenant-id header is required", 400);

    const result = await this.userService.getUsersByTenant(tenantId, req.user!);
    return ResponseDto.GetResult(result);
  }

  @Post("login")
  public async login(
    @Body() requestBody: LoginDto,
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<{ token: string; user: ResponseUserDto } | null>> {
    const user = await this.userService.authenticateUser(
      requestBody.tenantName,
      requestBody.email,
      requestBody.password
    );

    const sessionReq = req as any;
    const roles = user.roles ? user.roles.map((r: any) => r.name) : [];

    // session and token logic remain here – they are response‑side concerns
    if (sessionReq.session) {
      sessionReq.session.userId = user.id;
      sessionReq.session.tenantId = user.tenantId;
      sessionReq.session.roles = roles;

      
      await new Promise<void>((resolve, reject) => {
        sessionReq.session.save((err: any) => {
          if (err) {
            console.error("Session save error:", err);
            reject(new UserFriendlyException("Failed to create session", 500));
          } else {
            resolve();
          }
        });
      });
    }

    const token = JwtUtility.generateToken({
      userId: user.id,
      tenantId: user.tenantId,
      roles,
    });

    return ResponseDto.GetResult({ token, user });
  }

  @Post("logout")
  @Security("jwt")
  public async logout(
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<null>> {
    const sessionReq = req as any;

    
    if (sessionReq.session) {
      sessionReq.session.destroy((err: any) => {
        if (err) console.error("Session destruction error:", err);
      });
    }

    
    if (req.res) {
      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax" as const,
      };
      req.res.clearCookie("accessToken", cookieOptions);
      req.res.clearCookie("connect.sid", cookieOptions);
    }

    return ResponseDto.GetResult(null);
  }

  @Post("signup")
  @Security("jwt")
  public async signUp(
    @Request() req: AuthRequest,
    @Body() body: signUpDto & { roleName: string }
  ): Promise<ResponseDto<{ user: ResponseUserDto } | null>> {
    if (!req.user?.roles.includes("Head")) {
      throw new UserFriendlyException(LocaleKeys.USER.ACCESS_DENIED_HEAD, 403);
    }

    const tenantId = req.user.tenantId;
    const data = { ...body, tenantId };
    const user = await this.userService.signUp(data);

    return ResponseDto.GetResult({ user });
  }
 
   
  @Get("getusersbytenantpagination")
  @Security("jwt")
  public async getUsersByTenantPagination(
    @Request() req: AuthRequest,
    @Header("x-tenant-id") tenantIdHeader: string,
    @Query() page: number = 1,
    @Query() limit: number = 10,
    @Query() sortBy: string = "createdAt",
    @Query() sortOrder: "ASC" | "DESC" = "DESC",
    @Query() search: string = "",
    @Query() role: string = "",
    @Query() from: string = "",
    @Query() to: string = ""
  ): Promise<ResponseDto<any>> {
    return await ResponseDto.ReturnResult(async () => {
      const tenantId = parseInt(tenantIdHeader);
      
      if (!tenantId || isNaN(tenantId) || tenantId <= 0) {
        throw new UserFriendlyException("Valid x-tenant-id header is required", 400);
      }

      const filterDto: UserFilterRequestDto = {
        tenantId,
        page,
        limit: Math.min(limit, 100),
        sortBy,
        sortOrder,
        search: search || undefined,
        role: role || undefined,
        from: from || undefined,
        to: to || undefined
      };
   
      const result = await this.userService.getUsersByTenantPagination(
        req.user!,
        filterDto
      );
      return ResponseDto.GetResult(result)
      // return result;
    });


  }}