import { MediaRepo } from "../../repository/media/MediaRepo";

export class StreamMediaService {
  public async saveLargeFileInfo(userId: number, originalName: string, filePath: string, mimeType: string) {
    const mediaType = mimeType.startsWith("video/") ? "video" : "document";

    
    return await MediaRepo.createMedia({
      userId,
      mediaType,
      fileName: originalName,
      filePath,
      createdBy: userId
    });
  }
}