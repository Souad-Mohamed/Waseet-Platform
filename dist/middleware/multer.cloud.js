"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.multercloud = exports.uploadToCloudinary = exports.fileValidation = exports.storageEnum = void 0;
const multer_1 = __importDefault(require("multer"));
const node_os_1 = __importDefault(require("node:os"));
const uuid_1 = require("uuid");
const classError_1 = __importDefault(require("../utils/classError"));
const cloudinary_1 = require("cloudinary");
const streamifier_1 = __importDefault(require("streamifier"));
cloudinary_1.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});
var storageEnum;
(function (storageEnum) {
    storageEnum["disk"] = "disk";
    storageEnum["cloud"] = "cloud";
})(storageEnum || (exports.storageEnum = storageEnum = {}));
exports.fileValidation = {
    image: ["image/png", "image/jpg", "image/jpeg"],
    video: ["video/mp4"]
};
const uploadToCloudinary = (file) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary_1.v2.uploader.upload_stream({
            folder: "chatbot_requests",
            resource_type: file.mimetype.startsWith("video/") ? "video" : "image",
            public_id: `${Date.now()}-${file.originalname.split('.')[0]}`,
        }, (error, result) => {
            if (error) {
                console.error("Cloudinary upload error:", error);
                return reject(error);
            }
            resolve(result.secure_url);
        });
        streamifier_1.default.createReadStream(file.buffer).pipe(uploadStream);
    });
};
exports.uploadToCloudinary = uploadToCloudinary;
const multercloud = ({ fileTypes = exports.fileValidation.image, storeType = storageEnum.cloud, maxSize = 10 }) => {
    const storage = storeType === storageEnum.cloud
        ? multer_1.default.memoryStorage()
        : multer_1.default.diskStorage({
            destination: node_os_1.default.tmpdir(),
            filename(req, file, cb) {
                cb(null, `${(0, uuid_1.v4)()}_${file.originalname}`);
            }
        });
    const fileFilter = (req, file, cb) => {
        if (fileTypes.includes(file.mimetype)) {
            cb(null, true);
        }
        else {
            return cb(new classError_1.default("InValid file type", 400));
        }
    };
    const upload = (0, multer_1.default)({
        storage,
        limits: { fileSize: 1024 * 1024 * maxSize },
        fileFilter
    });
    return upload;
};
exports.multercloud = multercloud;
