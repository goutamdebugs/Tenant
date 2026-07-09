import { Controller, Get, Post, Route, Tags, UploadedFile, Request, Security } from "tsoa";
import { MediaService } from "../../services/media/MediaService";
import { ResponseDto } from "../../dtos/common/ResponseDto";

@Route("media")
@Tags("Media")
export class MediaController extends Controller {
  constructor(private mediaService: MediaService = new MediaService()) {
    super();
  }

  // Upload Media Handler
  @Security("jwt")
  @Post("upload")
  public async uploadMedia(
    @Request() req: any, 
    @UploadedFile() photo: Express.Multer.File
  ): Promise<ResponseDto<any>> {
    
    // Extract user ID from the request object (populated by auth middleware)
    const userId = req.user?.id || req.user?.userId;

    // Validate if the user is authenticated and ID exists
    // This prevents the "userId cannot be null" database error
    if (!userId) {
      this.setStatus(401);
      throw new Error("Unauthorized request. User ID is missing from the token.");
    }

    // Validate if a file was provided in the request
    if (!photo) {
      this.setStatus(400);
      throw new Error("No image or video file was provided!");
    }

    // Proceed with uploading the media using the service layer
    return await ResponseDto.ReturnResult(async () => {
      return await this.mediaService.uploadMedia(
        userId,
        photo.buffer,
        photo.originalname,
        photo.mimetype
      );
    });
  }

  // Get User Gallery Handler
  @Security("jwt")
  @Get("gallery")
  public async getGallery(
    @Request() req: any 
  ): Promise<ResponseDto<any>> {
    
    // Extract user ID from the request object
    const userId = req.user?.id || req.user?.userId;

    // Validate if the user is authenticated and ID exists
    if (!userId) {
      this.setStatus(401);
      throw new Error("Unauthorized request. User ID is missing from the token.");
    }

    // Fetch the gallery data using the service layer
    return await ResponseDto.ReturnResult(async () => {
      return await this.mediaService.getUserGallery(userId);
    });
  }

  
}