import { Request } from "express";
import multer, { FileFilterCallback } from "multer";
import os from "node:os";
import { v4 as uuidv4 } from "uuid";
import AppError from "../utils/classError";

import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";


cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

export enum storageEnum {
    disk = "disk",
    cloud = "cloud"
}

export const fileValidation = {
    image: ["image/png", "image/jpg", "image/jpeg"],
    video: ["video/mp4"]
};

// ====================== Upload to Cloudinary Function ======================
export const uploadToCloudinary = (file: Express.Multer.File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: "chatbot_requests",                    // ← غيريه لو عايزة folder مختلف
                resource_type: file.mimetype.startsWith("video/") ? "video" : "image",
                public_id: `${Date.now()}-${file.originalname.split('.')[0]}`,
            },
            (error, result) => {
                if (error) {
                    console.error("Cloudinary upload error:", error);
                    return reject(error);
                }
                resolve(result!.secure_url);
            }
        );

        streamifier.createReadStream(file.buffer).pipe(uploadStream);
    });
};

// ====================== Multer Configuration ======================
export const multercloud = ({
    fileTypes = fileValidation.image,
    storeType = storageEnum.cloud,
    maxSize = 10   // بالميجابايت
}: {
    fileTypes?: string[];
    storeType?: storageEnum;
    maxSize?: number;
}) => {

    const storage = storeType === storageEnum.cloud
        ? multer.memoryStorage()
        : multer.diskStorage({
            destination: os.tmpdir(),
            filename(req: Request, file: Express.Multer.File, cb) {
                cb(null, `${uuidv4()}_${file.originalname}`);
            }
        });

    const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
        if (fileTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            return cb(new AppError("InValid file type", 400));
        }
    };

    const upload = multer({
        storage,
        limits: { fileSize: 1024 * 1024 * maxSize },
        fileFilter
    });

    return upload;
};