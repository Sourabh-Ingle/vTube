import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiResponse } from "../utils/ApiResponse.js";


const healthCheckController = asyncHandler( async (req, res, next) => {
        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    "OK",
                    "Health check passed!!!"
                )
            )
    }
)


export { healthCheckController };