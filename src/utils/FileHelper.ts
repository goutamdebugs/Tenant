import fs from 'fs/promises';
import path from 'path';

export class FileHelper {

    /**
     * Saves a file buffer to the local disk.
     *
     * @param fileBuffer - The file buffer received from Multer memory storage.
     * @param originalFilename - The original name of the uploaded file.
     * @returns A relative file path that can be stored in the database.
     *          Example: /uploads/1720412345678-profile-image.jpg
     */
    static async saveBufferToDisk(
        fileBuffer: Buffer,
        originalFilename: string
    ): Promise<string> {
        try {

            // Step 1: Define the uploads directory inside the project root.
            // process.cwd() returns the current working directory where the server is running.
            const uploadDirectory = path.join(process.cwd(), 'uploads');

            // Step 2: Create the uploads directory if it does not already exist.
            // The 'recursive' option prevents errors if the directory already exists.
            await fs.mkdir(uploadDirectory, { recursive: true });

            // Step 3: Clean the original filename by replacing spaces with hyphens.
            // This helps create URL-friendly file names.
            const cleanFileName = originalFilename.replace(/\s+/g, '-');

            // Step 4: Generate a unique filename using the current timestamp.
            // Example:
            // Original: my image.png
            // Saved As: 1720412345678-my-image.png
            const uniqueFileName = `${Date.now()}-${cleanFileName}`;

            // Step 5: Create the absolute path where the file will be stored.
            const savePath = path.join(uploadDirectory, uniqueFileName);

            // Step 6: Write the buffer data to the file system.
            await fs.writeFile(savePath, fileBuffer);

            // Step 7: Return the relative path for storing in the database.
            // Example: /uploads/1720412345678-my-image.png
            return `/uploads/${uniqueFileName}`;

        } catch (error: any) {

            console.error('Error while saving file:', error);

            // Throw a custom error so the service/controller can handle it.
            throw new Error(`Failed to save file to disk: ${error.message}`);
        }
    }
}