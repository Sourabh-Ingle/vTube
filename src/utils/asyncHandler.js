

const asyncHandler = (requestHandler) => {
    return ((req, res, next) => {
        Promise
            .resolve(requestHandler(req, res))
            .catch((err) => {
                next(err);
            })
    })
};


export { asyncHandler };

// BY USING TRY CATCH
// const asyncHandler = (requestHandler) => {
//     return async (req, res, next) => {
//         try {
//             await requestHandler(req, res, next);
//         } catch (error) {
//             next(error);
//         }
//     };
// };

// export { asyncHandler };