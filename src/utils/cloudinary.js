import { v2 as cloudinary } from "cloudinary";
import fs from "node:fs";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});


export const uploadOnCloudinary = async (localFilePath) => {
    let normalizedPath;
    try {
        if (!localFilePath) {
            return null
        };
        // normalizedPath = path.resolve(localFilePath);
        // if (!fs.existsSync(normalizedPath)) {
        //     console.error("File does not exist:", normalizedPath);
        //     return null;
        // };

       

        const uploadResult = await cloudinary.uploader.upload(
            localFilePath,
            {
                resource_type: "auto"
            }
        );

        console.log(`File uploaded on cloudinary, File src ${uploadResult.url}`);
        // once file is uploaded on cloudinary
        fs.unlinkSync(localFilePath);
        return uploadResult
    } catch (error) {
        fs.unlinkSync(localFilePath);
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