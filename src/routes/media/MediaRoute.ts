import express, { Request, Response } from "express";
import { MediaController } from "../../controllers/media/MediaController";
import { uploadMiddleware } from "../../middlewares/uploadMiddleware"; 
import { authMiddleware } from "../../middlewares/authMiddleware";
export class MediaRoute {
  public router: express.Router;
  private controller: MediaController;

  constructor(controller?: MediaController) {
    this.router = express.Router();
    this.controller = controller || new MediaController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    this.setupUploadRoute();
    this.setupGetGalleryRoute();
  }

  // POST /media/upload - Upload Media
  private setupUploadRoute(): void {
    this.router.post("/upload",authMiddleware, uploadMiddleware.single("photo"), async (req: Request, res: Response) => {
      try {
        
        const result = await this.controller.uploadMedia(req, req.file as Express.Multer.File);
        res.status(201).json({
          success: true,
          data: result,
          message: "File upload safol bhabe hoyeche!"
        });
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message || "Failed to upload media"
        });
      }
    });
  }

  // GET /media/gallery - Get User Gallery
  private setupGetGalleryRoute(): void {
    this.router.get("/gallery", authMiddleware,async (req: Request, res: Response) => {
      try {
        const result = await this.controller.getGallery(req);
        res.json({
          success: true,
          data: result,
          message: "Gallery fetched successfully"
        });
      } catch (error: any) {
        const status = this.controller.getStatus() || 500;
        res.status(status).json({
          success: false,
          error: error.message || "Failed to fetch gallery"
        });
      }
    });
  }
}