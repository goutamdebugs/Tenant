import { Request as ExpressRequest } from "express";
import { Controller, Get, Post, Put, Delete, Body, Path, Route, Tags, Security, Request } from "tsoa";
import { TenantService } from "../../services/tenant/TenantService";
import { CreateTenantDto } from "../../dtos/tenent/CreateTenantDto";
import { UpdateTenantDto } from "../../dtos/tenent/UpdateTenantDto";
import { DeleteTenantDto } from "../../dtos/tenent/DeleteTenantDto";
import { TenantResponseDto } from "../../dtos/tenent/TenantResponseDto";
import { ResponseDto } from "../../dtos/common/ResponseDto";

@Route("tenants")
@Tags("Tenant")
export class TenantController extends Controller {

  constructor(private tenantService: TenantService = new TenantService()) {
    super();
  }

  @Post("tenantCreate")
  @Security("jwt")
  public async createTenant(
    @Body() requestBody: CreateTenantDto
  ): Promise<ResponseDto<TenantResponseDto | null>> {
    return await ResponseDto.ReturnResult(() => this.tenantService.createTenant(requestBody));
  }

  @Get("getAllTenant")
  @Security("jwt")
  public async getAllTenants(): Promise<ResponseDto<TenantResponseDto[] | null>> {
    return await ResponseDto.ReturnResult(() => this.tenantService.getAllTenants());
  }

  @Get("myTenant")
  @Security("jwt")
  public async getCurrentTenant(
    @Request() req: ExpressRequest
  ): Promise<ResponseDto<TenantResponseDto | null>> {
    return await ResponseDto.ReturnResult(() => {
      const currentUser = (req as any).user;
      return this.tenantService.getTenantById(currentUser.tenantId);
    });
  }

  @Get("getTenantById/{id}")
  @Security("jwt")
  public async getTenantById(
    @Path() id: number
  ): Promise<ResponseDto<TenantResponseDto | null>> {
    return await ResponseDto.ReturnResult(() => this.tenantService.getTenantById(id));
  }
  
  @Get("getTenantByName/{name}")
  @Security("jwt")
  public async getTenantByName(
    @Path() name: string
  ): Promise<ResponseDto<TenantResponseDto | null>> {
    return await ResponseDto.ReturnResult(() => this.tenantService.getTenantByName(name));
  }

  @Put("updateTenant/{id}")
  @Security("jwt")
  public async updateTenant(
    @Path() id: number,
    @Body() requestBody: UpdateTenantDto
  ): Promise<ResponseDto<TenantResponseDto | null>> {
    return await ResponseDto.ReturnResult(() => this.tenantService.updateTenant(id, requestBody));
  }

  @Delete("deleteTenant/{id}")
  @Security("jwt")
  public async deleteTenant(
    @Path() id: number
  ): Promise<ResponseDto<DeleteTenantDto | null>> {
    return await ResponseDto.ReturnResult(() => this.tenantService.deleteTenant(id));
  }
}