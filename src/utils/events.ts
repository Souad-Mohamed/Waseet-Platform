import { EventEmitter } from "events";
import { deleteFile, getFile } from "./s3.config";
import { userRepository } from "../DB/repositories/user.repository";
import userModel from "../DB/models/user.model";

export const eventEmitter = new EventEmitter();

eventEmitter.on("uploadProfileImage", async (data) => {
  const { phone, oldKey, newKey, expiresIn } = data;
  const _userModel = new userRepository(userModel);
  setTimeout(async () => {
    try {
      await getFile({ Key: newKey });
      await _userModel.findOneAndUpdate(
        { phone },
        { $unset: { tempProfileImage: "" } }
      );
      //delete old file from S3
      if (oldKey) {
        await deleteFile({ Key: oldKey });
      }
      console.log("success");
    } catch (error: any) {
      console.log({ error });
      if (error?.Code === "NoSuchKey") {
        if (!oldKey) {
          await _userModel.findOneAndUpdate(
            { phone },
            { $unset: { profileImage: "" } }
          );
        } else {
          await _userModel.findOneAndUpdate(
            { phone },
            { $set: { profileImage: oldKey }, $unset: { tempProfileImage: "" } }
          );
        }
      }
    }
  }, expiresIn * 1000); // TIMEOUT HERE IN MILLESECOUNDS (TIMEOUT*1000 >>>>TO BE IN SECOUNDS )
});