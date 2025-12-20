import dotenv from "dotenv";
dotenv.config({
    path:"./src/.env"
});


import { app } from "./app.js";
import connectDB from "./db/index.js";



const port = process.env.PORT ?? 8001;



connectDB()
    .then(() => {
        app.listen(port, () => {
            console.log(`Server is running on PORT :${port}`)
        });
    }).catch((err) => {
        console.log("MongoDB connection error ",err)
    })
 