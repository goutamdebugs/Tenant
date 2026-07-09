import { MediaRepo } from "../../repository/media/MediaRepo";
import { FileHelper } from "../../utils/FileHelper";

export class MediaService {
    async uploadMedia(userId: number, fileBuffer: Buffer, originalName: string, mimeType: string) {
        // MimeType dekhe media_type nirdharon kora (photo naki video)
        const mediaType = mimeType.startsWith("video/") ? "video" : "photo";

        //  FileHelper ke call kore file disk-e save kora ebong relative path newa
        const filePath = await FileHelper.saveBufferToDisk(fileBuffer, originalName);

        //  Database-e data pathano
        const mediaData = await MediaRepo.createMedia({
            userId,
            mediaType,
            fileName: originalName,
            filePath,
            createdBy: userId
        });

        return mediaData;
    }

    async getUserGallery(userId: number) {
        return await MediaRepo.getMediaByUserId(userId);
    }
}