import multer from "multer";
import path from "path";

// Multer diskStorage automatically streams incoming file chunks directly to the disk
const largeFileStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Save heavy files in a dedicated sub-folder or same uploads folder
    cb(null, path.join(process.cwd(), "uploads"));
  },
  filename: (req, file, cb) => {
    const cleanFileName = file.originalname.replace(/\s+/g, "-");
    const uniqueName = `large-${Date.now()}-${cleanFileName}`;
    cb(null, uniqueName);
  }
});

export const streamUploadMiddleware = multer({
  storage: largeFileStorage,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500 MB limit for large files
  }
});