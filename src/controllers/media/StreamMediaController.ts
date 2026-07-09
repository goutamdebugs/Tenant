import { Controller, Post, Get, Route, Tags, UploadedFile, Request, Security, Path } from "tsoa";
import { StreamMediaService } from "../../services/media/StreamMediaService";
import { ResponseDto } from "../../dtos/common/ResponseDto";
import path from "path";
import fs from "fs";
import express from "express";

@Route("stream-media")
@Tags("Stream Media")
export class StreamMediaController extends Controller {
  private streamMediaService = new StreamMediaService();

  // 1. Heavy File Upload Handler
  @Security("jwt")
  @Post("upload-heavy")
  public async uploadLargeFile(
    @Request() req: any,
    @UploadedFile() photo: Express.Multer.File
  ): Promise<ResponseDto<any>> {
    const userId = req.user?.id || req.user?.userId;

    if (!userId) {
      this.setStatus(401);
      throw new Error("Unauthorized request.");
    }

    if (!photo) {
      this.setStatus(400);
      throw new Error("No heavy file provided.");
    }

    const relativePath = `/uploads/${photo.filename}`;

    return await ResponseDto.ReturnResult(async () => {
      return await this.streamMediaService.saveLargeFileInfo(
        userId,
        photo.originalname,
        relativePath,
        photo.mimetype
      );
    });
  }

  // 2. Heavy File Streaming/Reading Handler (Seen or Play mode)
  @Security("jwt")
  @Get("play/{fileName}")
  public async playLargeMedia(
    @Path() fileName: string,
    @Request() req: any
  ): Promise<void> {
    const res = req.res as express.Response; // Extract raw express response object
    const filePath = path.join(process.cwd(), "uploads", fileName);

    // Check if the file physically exists on the disk
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ success: false, message: "File not found on server." });
      return;
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range; // Crucial for video seeking/buffering

    // Determine content type based on extension
    const contentType = fileName.endsWith(".mp4") ? "video/mp4" : "application/octet-stream";

    // If browser requests a specific range (e.g., video seeking)
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = (end - start) + 1;

      // Create a readable stream for that specific byte range
      const fileStream = fs.createReadStream(filePath, { start, end });
      
      const headers = {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunksize,
        "Content-Type": contentType,
      };

      // HTTP 206 means Partial Content - perfect for streaming video chunks
      res.writeHead(206, headers);
      fileStream.pipe(res);
    } else {
      // If no range header is provided, stream the entire file sequentially
      const headers = {
        "Content-Length": fileSize,
        "Content-Type": contentType,
      };
      
      res.writeHead(200, headers);
      fs.createReadStream(filePath).pipe(res);
    }
  }
}