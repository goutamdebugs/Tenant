import multer from 'multer';
import { Request } from 'express';

const storage = multer.memoryStorage();


const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
        cb(null, true);
    } else {
        cb(new Error('Only image and video files are allowed!'));
    }
};


const limits = {
    fileSize: 10 * 1024 * 1024 // 10 MB
};

export const uploadMiddleware = multer({
    storage,
    fileFilter,
    limits
});