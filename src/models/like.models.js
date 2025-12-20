import mongoose, { Schema } from "mongoose";

const likeSchema = new Schema(
    // either of video/tweet/comment will be xassigned other are null
    {
        Video: {
            type: Schema.Types.ObjectId,
            ref:"Video"
        },
        comment: {
            type: Schema.Types.ObjectId,
            ref:"Comment"
        },
        tweet: {
            type: Schema.Types.ObjectId,
            ref:"Tweet"
        },
        likedBy: {
            type: Schema.Types.ObjectId,
            ref:"User"
        }
    },
    {
       timestamps: true
    }
);

export const Like = mongoose.mode("Like", likeSchema);