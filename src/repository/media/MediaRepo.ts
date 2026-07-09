import UserMedia, { IUserMediaAttribute } from "../../db/models/UserMedia";

export class MediaRepo {
    // Database e media record save korar jonno
    static async createMedia(mediaData: IUserMediaAttribute): Promise<UserMedia> {
        return await UserMedia.create(mediaData as any);
    }

    // Kono nirdisto user-er shob media khuje ber korar jonno
    static async getMediaByUserId(userId: number): Promise<UserMedia[]> {
        return await UserMedia.findAll({
            where: { userId }
        });
    }

    // Media ID diye nirdisto kono file khuje ber korar jonno (e.g., delete ba download er somoy)
    static async getMediaById(id: number): Promise<UserMedia | null> {
        return await UserMedia.findByPk(id);
    }
}