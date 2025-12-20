import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
const app = express();

app.use(cors(
    {
        origin: process.env.CORS_ORIGIN,
        credentials: true
    }
));


// common midleware of express
app.use(express.json({limit:"20kb"}));  // 
app.use(express.urlencoded({ limit: "20kb", extended: true }));
app.use(express.static("public"));
// cookie parser
app.use(cookieParser());


// import router
import healthCheckRouter from "./routes/healthCheck.routes.js";
import userRouter from "./routes/user.routes.js";
import { errorHandler } from "./middlewares/error.middlewares.js";

app.use("/api/v1/healthcheck", healthCheckRouter);

// user related routes
app.use("/api/v1/users", userRouter)




// error middleware
app.use(errorHandler);
export { app }
