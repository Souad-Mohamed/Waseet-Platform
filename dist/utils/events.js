"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventEmitter = void 0;
const events_1 = require("events");
const s3_config_1 = require("./s3.config");
const user_repository_1 = require("../DB/repositories/user.repository");
const user_model_1 = __importDefault(require("../DB/models/user.model"));
exports.eventEmitter = new events_1.EventEmitter();
exports.eventEmitter.on("uploadProfileImage", async (data) => {
    const { phone, oldKey, newKey, expiresIn } = data;
    const _userModel = new user_repository_1.userRepository(user_model_1.default);
    setTimeout(async () => {
        try {
            await (0, s3_config_1.getFile)({ Key: newKey });
            await _userModel.findOneAndUpdate({ phone }, { $unset: { tempProfileImage: "" } });
            if (oldKey) {
                await (0, s3_config_1.deleteFile)({ Key: oldKey });
            }
            console.log("success");
        }
        catch (error) {
            console.log({ error });
            if (error?.Code === "NoSuchKey") {
                if (!oldKey) {
                    await _userModel.findOneAndUpdate({ phone }, { $unset: { profileImage: "" } });
                }
                else {
                    await _userModel.findOneAndUpdate({ phone }, { $set: { profileImage: oldKey }, $unset: { tempProfileImage: "" } });
                }
            }
        }
    }, expiresIn * 1000);
});
