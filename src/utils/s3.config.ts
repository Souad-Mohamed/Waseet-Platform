import { DeleteObjectCommand, DeleteObjectsCommand, GetObjectCommand, ListObjectsV2Command, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from 'uuid'
import { createReadStream } from 'fs'
import AppError from "./classError";
import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { storageEnum } from "../middleware/multer.cloud";

export const s3Client = () => {
    return new S3Client({
        region: process.env.AWS_REGION!,
        credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY!,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!
        }

    })

}

export const uploadFile = async ({
    storeType = storageEnum.cloud,
    Bucket = process.env.AWS_BUCKET_NAME!,
    path = "general",
    ACL = "private" as ObjectCannedACL,
    file
}: {
    storeType?: storageEnum,
    Bucket?: string,
    ACL?: ObjectCannedACL,
    path: string,
    file: Express.Multer.File
}): Promise<string> => {

    const command = new PutObjectCommand({ //upload one file to s3
        Bucket, //bucket name
        ACL,    //access control list
        Key: `${process.env.APPLICATION_NAME}/${path}/${uuidv4()}_${file.originalname}`, //local path
        Body: storeType === storageEnum.cloud ? file.buffer : createReadStream(file.path), //file buffer or file path
        ContentType: file.mimetype
    })
    await s3Client().send(command)
    if (!command.input.Key) {
        throw new AppError("Failed to upload file to s3", 500)
    }
    return command.input.Key
}


export const uploadLargeFile = async ({  // 5 mb
    storeType = storageEnum.cloud,
    Bucket = process.env.AWS_BUCKET_NAME!,
    path = "general",
    ACL = "private" as ObjectCannedACL,
    file
}: {
    storeType?: storageEnum,
    Bucket?: string,
    ACL?: ObjectCannedACL,
    path: string,
    file: Express.Multer.File
}) => {
    const upload = new Upload({
        client: s3Client(),
        params: {
            Bucket,
            ACL,
            Key: `${process.env.APPLICATION_NAME}/${path}/${uuidv4()}_${file.originalname}`,
            Body: storeType === storageEnum.cloud ? file.buffer : createReadStream(file.path),
            ContentType: file.mimetype
        }
    })
    upload.on("httpUploadProgress", (progress) => {
        console.log(progress);
    });

    const { Key } = await upload.done()
    if (!Key) {
        throw new AppError("Failed to upload file to s3", 500)
    }
    return Key
}




export const uploadFiles = async ({ // upload multiple files
    storeType = storageEnum.cloud,
    Bucket = process.env.AWS_BUCKET_NAME!,
    path = "general",
    ACL = "private" as ObjectCannedACL,
    files,
    useLarge = false
}: {
    storeType?: storageEnum,
    Bucket?: string,
    ACL?: ObjectCannedACL,
    path: string,
    files: Express.Multer.File[],
    useLarge?: boolean
}) => {
    let urls: string[] = []
      for (const file of files) {
      const key=  await uploadFile({
            path: `${process.env.APPLICATION_NAME}/${path}/coverImages${uuidv4()}_${file.originalname}`,
            file
        })
        urls.push(key)
      }
    if (useLarge == true) {
        urls = await Promise.all(files.map(file => uploadLargeFile({ storeType, Bucket, path, ACL, file })))

    }
    urls = await Promise.all(files.map(file => uploadFile({ storeType, Bucket, path, ACL, file })))
    return urls
}

export const createUploadFilrPresignedUrl = async (
    {
        Bucket = process.env.AWS_BUCKET_NAME!,
        path = 'general',
        originalname,
        ContentType,
        expiresIn = 60 * 60
    }: {
        Bucket?: string,
        originalname: string;
        ContentType: string;
        path?: string,
        expiresIn?: number
    }

) => {
    const command = new PutObjectCommand({
        Bucket,
        Key: `${process.env.APPLICATION_NAME}/${path}/${uuidv4()}_${originalname}`,
        ContentType
    }
    )
    const url = await getSignedUrl(s3Client(), command, { expiresIn })
    return { key: command.input.Key as string, url }
}


export const getFile = async (
    { Bucket = process.env.AWS_BUCKET_NAME!,
        Key
    }:
        {
            Bucket?: string,
            Key: string
        }) => {
    const command = new GetObjectCommand({
        Bucket,
        Key
    })
    return await s3Client().send(command)
}

export const createGetFilePresignedUrl = async ({
    Bucket = process.env.AWS_BUCKET_NAME!,
    Key,
    downloadName,
    expiresIn = 60
}: {
    Bucket?: string,
    Key: string,
    downloadName?: string | undefined,
    expiresIn?: number
}) => {
    const command = new GetObjectCommand({
        Bucket,
        Key,
        ResponseContentDisposition: downloadName ? `attachment; filename="${downloadName || Key.split("/").pop()}"` : undefined
    })
    const url = await getSignedUrl(s3Client(), command, { expiresIn })
    return url
}

export const deleteFile = async ({
    Bucket = process.env.AWS_BUCKET_NAME!, 
    Key }:
    { Bucket?: string,
         Key: string }) => {
    const command = new DeleteObjectCommand({
        Bucket,
        Key
    })
    return await s3Client().send(command)
}

export const deleteFiles = async (
    {
        Bucket = process.env.AWS_BUCKET_NAME!,
        urls,
        Quiet = false
    }:
        {
            Bucket?: string,
            urls: string[],
            Quiet?: boolean
        }
): Promise<any> => {
    const command = new DeleteObjectsCommand({
        Bucket,
        Delete: {
            Objects: urls.map((url) => ({ Key: url })),
            Quiet
         }
    })
    return await s3Client().send(command)
}

export const listFiles=async ({
    Bucket=process.env.AWS_BUCKET_NAME!,
    path
}:{
    Bucket?:string,
    path?:string})=>{
    const command  =new ListObjectsV2Command({
        Bucket:process.env.AWS_BUCKET_NAME!,
        Prefix:`${process.env.APPLICATION_NAME}/${path}`  // path بتاع ال folder اللى انا عايزة منه files
    })
    const result=await s3Client().send(command)
    return result
}

// const deleteFolderByPrefix=async({
//     path
// }:{
//     path:string
// })=>{
//     const command=await listFiles({
//         path:'user'
//        })
//        const resp=command.Contents?.map((item)=>item.Key)
//        await deleteFiles({
//         urls:resp as string[]
//        })
//        const result=await s3Client().send(urls)
//     return result
// }    