import { Controller, Post, Get, Put, Delete, Body, Path, Route, Tags, Security, Request } from "tsoa";
import { ResponseDto } from "../../dtos/common/ResponseDto";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
import { PolicyRepo } from "../../repository/abac/PolicyRepo";
import { ResourceRepo } from "../../repository/resource/ResourceRepo";
import { CreatePolicyDto } from "../../dtos/abac/CreatePolicyDto";
import { ResponsePolicyDto } from "../../dtos/abac/ResponsePolicyDto";
import { CreateResourceDto } from "../../dtos/resource/CreateResourceDto";
import { ResponseResourceDto } from "../../dtos/resource/ResponseResourceDto";
import { AuthRequest } from "../../middlewares/authMiddleware";

@Route("abac")
@Tags("ABAC")
export class ABACController extends Controller {
  constructor(
    private readonly policyRepo: PolicyRepo = new PolicyRepo(),
    private readonly resourceRepo: ResourceRepo = new ResourceRepo()
  ) {
    super();
  }

  // ============================================================================
  // Policy Management
  // ============================================================================

  @Post("policies")
  @Security("jwt")
  public async createPolicy(
    @Body() body: CreatePolicyDto,
    @Request() req: AuthRequest
  ): Promise<ResponseDto<ResponsePolicyDto>> {
    if (!req.user) {
      throw new UserFriendlyException('Unauthorized', 401);
    }
     if (!req.user || !req.user.roles.includes('Head')) {
    throw new UserFriendlyException('Only Head can create policies', 403);
  }


    const policy = await this.policyRepo.createPolicy({
      ...body,
      tenantId: req.user.tenantId,
      createdBy: req.user.userId
    });

    return ResponseDto.GetResult(policy);
  }

  @Get("policies")
  @Security("jwt")
  public async getPolicies(
    @Request() req: AuthRequest
  ): Promise<ResponseDto<ResponsePolicyDto[]>> {
    if (!req.user) {
      throw new UserFriendlyException('Unauthorized', 401);
    }

    const policies = await this.policyRepo.findByTenant(req.user.tenantId);
    return ResponseDto.GetResult(policies);
  }

  @Put("policies/{id}")
  @Security("jwt")
  public async updatePolicy(
    @Path() id: number,
    @Body() body: Partial<CreatePolicyDto>,
    @Request() req: AuthRequest
  ): Promise<ResponseDto<string|null>> {
    if (!req.user) {
      throw new UserFriendlyException('Unauthorized', 401);
    }

    await this.policyRepo.updatePolicy(id, body);
    return ResponseDto.GetResult('Policy updated successfully');
  }

  @Delete("policies/{id}")
  @Security("jwt")
  public async deletePolicy(
    @Path() id: number,
    @Request() req: AuthRequest
  ): Promise<ResponseDto<string|null>> {
    if (!req.user) {
      throw new UserFriendlyException('Unauthorized', 401);
    }

    await this.policyRepo.delete(id);
    return ResponseDto.GetResult('Policy deleted successfully');
  }

  // ============================================================================
  // Resource Management
  // ============================================================================

  @Post("resources")
  @Security("jwt")
  public async createResource(
    @Body() body: CreateResourceDto,
    @Request() req: AuthRequest
  ): Promise<ResponseDto<ResponseResourceDto>> {
    if (!req.user) {
      throw new UserFriendlyException('Unauthorized', 401);
    }

    const resource = await this.resourceRepo.createResource({
      ...body,
      tenantId: req.user.tenantId
    });

    return ResponseDto.GetResult(resource);
  }

  @Get("resources")
  @Security("jwt")
  public async getResources(
    @Request() req: AuthRequest
  ): Promise<ResponseDto<ResponseResourceDto[]>> {
    if (!req.user) {
      throw new UserFriendlyException('Unauthorized', 401);
    }

    const resources = await this.resourceRepo.findByTenant(req.user.tenantId);
    return ResponseDto.GetResult(resources);
  }
}