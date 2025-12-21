import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary ,deleteFromCloudinary} from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";

export const registerUser = asyncHandler(async (req, res) => {

    
    if (!req.body || typeof req.body !== "object") {
        throw new ApiError(400, "All fields are required!!!");
    };

    const { fullname, email, password, username } = req.body;

    let allFields = [fullname, email, password, username];

    if (allFields.some(e=>e.trim()==="")) {
        throw new ApiError(400, "All fields are required!!!");
    };

    // if user already exists
    const existedUser = await User.findOne({
        $or: [{ email }, { username }]
    });

    // if (existedUser) {
    //     throw new ApiError(409, "User with username or email already exist!!!");
    // };

    // specific username or email error
    if (existedUser) {
        if (existedUser.email === email) {
            throw new ApiError(409, "User with this email already exists");
        }

        if (existedUser.username === username) {
            throw new ApiError(409, "User with this username already exists");
        }
    }


    const avatarLocalPath = req.files?.avatar[0]?.path;
    const coverLocalPath = req.files?.coverImage[0]?.path;

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is missing!!!");
    };
    // depends upon business logic where we need coverImage or not
    // if (!coverLocalPath) {
    //     throw new ApiError(400, "CoverImage file if missing!!!");
    // };
    console.log(req.files, "files");
    console.log(avatarLocalPath,"avatarLocalPath")

    let avatar;
    try {
        avatar = await uploadOnCloudinary(avatarLocalPath);
    } catch (error) {
        console.log("Error While uploading avatar : ", error);
        throw new ApiError(500, "Fail to upload Avatar file!!!");

    }

    let coverImage;
    try {
        // if (coverLocalPath) {
            coverImage = await uploadOnCloudinary(coverLocalPath);
        // } 
    } catch (error) {
        console.log("Error While uploading coverImage : ", error);
        throw new ApiError(500, "Fail to upload coverImage file!!!");
    }

    console.log(req.files,"files")
    const user = await User.create({
        username: username.toLowerCase(),
        email,
        password,
        avatar: avatar.url,
        coverImage: coverImage.url || "",
        fullname
    });
   
     
    try {
        const createdUser = await User
            .findById(user._id)
            .select(
                "-password -watchhistory -refreshToken"
            );
        if (!createdUser) {
            throw new ApiError(500, "Something went wrong while rergistering user!!!");

        };

        return res
            .status(201)
            .json(
                new ApiResponse(
                    200,
                    createdUser,
                    "User registered successfully!!!",

                )
            )
    
    } catch (error) {
        console.log("User creation failed!!!");
        if (avatar) {
            await deleteFromCloudinary(avatar.public_id);
        }
        if (coverImage) {
            await deleteFromCloudinary(coverImage);
        }
        throw new ApiError(
            500,
            "Something went wrong while rergistering user and images were deleted!!!"
        );

   }





   
})