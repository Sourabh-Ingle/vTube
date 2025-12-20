import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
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

    const avatar = await uploadOnCloudinary(avatarLocalPath);

    let coverImage = "";

    if (coverLocalPath) {
        coverImage = await uploadOnCloudinary(coverLocalPath);
    }
     
    const user = await User.create({
        username: username.toLowerCase(),
        email,
        password,
        avatar: avatar.url,
        coverImage: coverImage.url || "",
        fullname
    });

    const createduser = await User
        .findById(user._id)
        .select(
            "-password -watchhistory -refreshToken"
        );
    if (!createduser) {
        throw new ApiError(500, "Something went wrong while rergistering user!!!");

    };

    return res
        .status(201)
        .json(
            new ApiResponse(
                200,
                createduser,
                "User registered successfully!!!",
                
            )
        )





   
})