import express, { Request, Response } from "express";
import { StreamMediaController } from "../../controllers/media/StreamMediaController";
import { streamUploadMiddleware } from "../../middlewares/streamUploadMiddleware";
import { authMiddleware } from "../../middlewares/authMiddleware";

export class StreamMediaRoute {
  public router: express.Router;
  private controller: StreamMediaController;

  constructor() {
    this.router = express.Router();
    this.controller = new StreamMediaController();
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    // POST /stream-media/upload-heavy
    this.router.post(
      "/upload-heavy",
      authMiddleware,
      streamUploadMiddleware.single("photo"), 
      async (req: Request, res: Response) => {
        try {
          const result = await this.controller.uploadLargeFile(req, req.file as Express.Multer.File);
          res.status(201).json({ success: true, data: result, message: "Heavy file uploaded successfully!" });
        } catch (error: any) {
          const status = this.controller.getStatus() || 500;
          res.status(status).json({ success: false, error: error.message });
        }
      }
    );

    // GET /stream-media/play/:fileName (For playing/viewing heavy videos or files)
    this.router.get(
      "/play/:fileName",
      authMiddleware, // Ensure the user is logged in to view the file
      async (req: Request, res: Response) => {
        try {
          // Pass the file name and request object to the controller
          await this.controller.playLargeMedia(req.params.fileName as string, req);
        } catch (error: any) {
          res.status(500).json({ success: false, error: error.message });
        }
      }
    );
  }
}