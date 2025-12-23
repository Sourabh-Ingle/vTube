import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.models.js";
import { asyncHandler } from "../utils/asyncHandler.js";


export const verifyJWT = asyncHandler(async (req, res, next) => {
    const token = req.cookies.accessToken || req.header("Authentication")?.replace("Bearer ","")

    if (!token) {
        throw new ApiError(404, "Unauthorised!!!");
    };

    try {
        const decodedtoken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        
        const user = await User.findById(decodedtoken._id).select("-password -refreshToken");
        if (!user) {
            throw new ApiError(404, "Unauthorised User!!!");
        };

        req.user = user;
        next();

    } catch (error) {
        throw new ApiError(404,"Invalid access token!!!")
    }
})