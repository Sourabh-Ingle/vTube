import { v2 as cloudinary } from "cloudinary";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

dotenv.config({
    path:"./src/.env"
});



cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});


export const uploadOnCloudinary = async (localFilePath,username,type) => {
   
    try {
        if (!localFilePath) {
            return null
        };
        
        // const normalizedPath = path.resolve(localFilePath);

        const normalizedPath = localFilePath;
        // if (!fs.existsSync(normalizedPath)) {
        //     console.error("File path missing:", normalizedPath);
        //     return null;
        // }

        const publicId = `users/${username}/${type}/${type}`;
        const uploadResult = await cloudinary.uploader.upload(
            normalizedPath,
            {
                resource_type: "auto",
                // public_id: type,
                folder: `user/${username}/${type}`,
                overwrite: true,
                invalidate: true
            }
        );

        console.log(`File uploaded on cloudinary, File src ${uploadResult.url}`);
        // once file is uploaded on cloudinary
        fs.unlinkSync(normalizedPath);
        return uploadResult
    } catch (error) {
        const normalizedPath = path.resolve(localFilePath);
        if (fs.existsSync(normalizedPath)) {
            fs.unlinkSync(normalizedPath);
            console.log("Cleaned up local file");
        } 
        return null
    }
}

export const deleteFromCloudinary = async (publicId)=> {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        console.log("Deleted from Cloudinary sccessfully!!!", publicId)
    } catch (error) {
        console.log("Error deleting from cloudinary!!! ", error);
        return null
    }
}