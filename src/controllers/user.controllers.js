import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary ,deleteFromCloudinary} from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";

export const generateAccessAndRefreshToken = async (userId) => {
    
    try {
        
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(404, `User with ${userId} not found!!`);
        };

        const accessToken = user.generateAccessToken();

        const refreshTokern = user.generateRefreshToken();

        user.refreshTokern = refreshTokern;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshTokern };
    } catch (error) {
        console.log("Error : ", error);
        throw new ApiError(500,"Something went wrong while generating access and refresh token!!!")
    }
    
}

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


    const avatarLocalPath = req.files?.avatar?.[0]?.path;
    const coverLocalPath = req.files?.coverImage?.[0]?.path;

    if (!avatarLocalPath) {
        throw new ApiError(400, "Avatar file is missing!!!");
    };

    // depends upon business logic where we need coverImage or not
    // if (!coverLocalPath) {
    //     throw new ApiError(400, "CoverImage file if missing!!!");
    // };

    let avatar;
    try {
        avatar = await uploadOnCloudinary(avatarLocalPath, username,"avatar");
    } catch (error) {
        console.log("Error While uploading avatar : ", error);
        throw new ApiError(500, "Fail to upload Avatar file!!!");
    }

    let coverImage;
    try {
        // if (coverLocalPath) {
            coverImage = await uploadOnCloudinary(coverLocalPath,username,"coverImage");
        // } 
    } catch (error) {
        console.log("Error While uploading coverImage : ", error);
        throw new ApiError(500, "Fail to upload coverImage file!!!");
    };


    // const user = await User.create({
    //     username: username.toLowerCase(),
    //     email,
    //     password,
    //     avatar: {
    //         url: avatar.url,
    //         public_id: avatar.public_id

    //     },
    //     coverImage: {
    //         url: coverImage.url || "",
    //         public_id: coverImage.public_id
    //     },
    //     fullname
    // });

    // const createdUser = await User
    //     .findById(user._id)
    //     .select(
    //         "-password -watchhistory -refreshToken"
    //     );
    // if (!createdUser) {
    //     throw new ApiError(500, "Something went wrong while rergistering user!!!");

    // };

    // return res
    //     .status(201)
    //     .json(
    //         new ApiResponse(
    //             200,
    //             createdUser,
    //             "User registered successfully!!!",
    //         )
    //     )
     
    try {
        const user = await User.create({
            username: username.toLowerCase(),
            email,
            password,
            avatar: {
                url: avatar.secure_url,
                public_id: avatar.public_id

            },
            coverImage: {
                url: coverImage.secure_url || "",
                public_id: coverImage.public_id
            },
            fullname
        });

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
            await deleteFromCloudinary(coverImage.public_id);
        }
        throw new ApiError(
            500,
            "Something went wrong while rergistering user and images were deleted!!!"
        );

    }

})


export const loginUser = asyncHandler(async (req, res) => {
    const { username, email, password } = req.body;
    
    if (!email) {
        throw new ApiError(404, "Email is required!!!");
    };

    const user = await User.findOne({ email });

    if (!user) {
        throw new ApiError(401, `Invalid credintials !!! !!!`)
    };
    const isPasswordCorrect = await user.isPasswordCorrect(password);
    
    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid credintials !!!");
    };

    const { accessToken, refreshTokern } = await generateAccessAndRefreshToken(user._id);
    
    const loggedIn = await User.findById(user._id)
        .select("-refreshToken -password -watchhistory");
    
    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
    }
    
    return res
        .status(200)
        .cookie("refreshToken", refreshTokern, options)
        .cookie("accessToken", accessToken, options)
        .json(
            new ApiResponse(
                200,
                { user: loggedIn, accessToken, refreshTokern },
                "User logged in successfully!!!"
            )
        )

});

export const refreshAccessToken = asyncHandler(async (req, res) => {

    const inCommingRefershToken = req.cookies.refreshToken || req.body.refreshToken;

    if (!inCommingRefershToken) {
        throw new ApiError(400, "Refresh Token is required!!!");
    };

    try {
       const decodedToken =  jwt.verify(inCommingRefershToken,
            process.env.REFRESH_TOKEN_SECRET
        );
        const user = await User.findById(decodedToken._id);

        if (!user) {
            throw new ApiError(404, "Invalid refresh Token!!!");
        };

        if (inCommingRefershToken !== user?.refreshToken) {
            throw new ApiError(404, "Invalid refresh Token!!!");
        };
        const options = {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
        };

        const { accessToken, refreshToken: newRefreshToken } = await generateAccessAndRefreshToken(user._id);

        return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", newRefreshToken, options)
            .json(
                new ApiResponse(
                    200,
                    {
                        accessToken,
                        refreshToken: newRefreshToken
                    },
                    "Access Token Refresh successFully!!!"
                )
            );
    } catch (error) {
        throw new ApiError(500,"Something went wrong while validating refresh Token!!!")
    }
})

export const logoutUser = asyncHandler(async (req, res) => {
    
    const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: {
                refreshToken: undefined
            }
        },
        { new: true }
    );

    const options = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production"
    };

    return res
        .status(200)
        .clearCookie("accessToken", options)
        .clearCookie("refreshToken", options)
        .json(
            new ApiResponse(
                200,
                {},
                "User loggout successfully !!! "
            )
            
        )
});

export const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    const user = await User.findById(req.user?._id);

    if (!user) {
        throw new ApiError(400, "Invalid access token!!!");
    };
   
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    if (!isPasswordCorrect) {
        throw new ApiError("Invalid Password!!!!");
    }

    user.password = newPassword;
    user.save({ validateBeforeSave: false });

    return res.status(200).json(
        new ApiResponse(
            200,
            {},
            "password change successfully!!!"
        )
    
    )


});

export const getCurrentUser = asyncHandler(async (req, res) => {
    return res.status(200).json(
        new ApiResponse(
            200,
            req.user,
            "Current user details."
        )
    )
});

export const updateUserAccountDetails = asyncHandler(async (req, res) => {
    const { fullname, email } = req.body;
    if (!fullname || !email) {
        throw new ApiError(400, "Email or Fullname is required!!!");
    };
    const user = await User.findByIdAndUpdate
        (
            {
                $set: {
                    fullname,email
                }
            },
            { new: true }
    ).select("-refreshToken -password");
    
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                user,
                "User fields are updated succeccfully!!!"
            )
    )

});
export const updateUserAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path;
    if (!avatarLocalPath) {
        throw new ApiError(400, "File is required!!!");
    };
   
    const avatar = await uploadOnCloudinary(avatarLocalPath, username, "avatar");

    if (!avatar.url) {
        throw new ApiError(500,"Something went wrong while uploading avatar!!!")
    };
    const user = await findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                avatar: avatar.url
            }
        },
        {
            new: true
        }
    ).select("-password -refreshToken");

    return res.status(200).json(new ApiResponse(201,user,"Avatar image uploaded successfully!!!"))
   
});

export const updateUserCoverImage = asyncHandler(async (req, res) => {
    const coverImageLocalPath = req.file?.path;
    if (!coverImageLocalPath) {
        throw new ApiError(401, "Cover Image File required!!!");
    };

    const coverImage = await uploadOnCloudinary(coverImageLocalPath);
    if (!coverImage.url) {
        throw new ApiError(500,"Something went wrong while uploading coverImage!! please try again!! ")
    };

    const user = await findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                coverImage: coverImage.url
            }
        },
        {
            new: true
        }
    ).select("-password -refreshToken");


return res.status(201).json(new ApiResponse(201,user,"coverImage updated successfully!!!"))
    
});

export const getUserChannelProfile = asyncHandler(async (req, res) => {
    const { username } = req.params;
    if (!username.toLowerCase().trim()){
        throw new ApiError(400, "User name is required!!!");
    };

    const channel = await User.aggregate(
        [
            {
                $match: {
                    username: username.toLowerCase().trim()
                }
            },
            {
                $lookup: {
                    from: "subscription",
                    localField: "_id",
                    foreignField: "channel",
                    as: "subscribers"
                }
            },
            {
                $lookup: {
                    from: "subscription",
                    localField: "_id",
                    foreignField: "subscription",
                    as: "subscribeTo"
                }
            },
            {
                $addFields: {
                    subscriberCount: {
                        $size: "$subscribers"
                    },
                    channelSubscribeToCount: {
                        $size: "$subscribeTo"
                    },
                    isSubscribe: {
                        $cond: {
                            if: { $in: [req.user?._id, "subscribers.subscriber"] },
                            then: true,
                            else: false
                        }
                    }
                }
            },
            {
                $project: {
                    username: 1,
                    fullname: 1,
                    email: 1,
                    avatar: 1,
                    coverImage: 1,
                    subscriberCount: 1,
                    channelSubscribeToCount: 1,
                    isSubscribe: 1
                }
            }
        ]
    );

    if(!channel?.length){
        throw new ApiError(404,"Channel not found!!!")
    };

    return res.status(200).json(new ApiResponse(
        200,channel[0],"Channel profile fetched successfully!!!"
    ))

})