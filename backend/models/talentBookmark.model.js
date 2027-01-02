import mongoose from "mongoose";

const talentBookmarkSchema = new mongoose.Schema({
    employer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    applicant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    job: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Job',
        default: null
    },
    application: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Application',
        required: true
    }
}, { timestamps: true });

// An employer only needs one bookmark per candidate.
talentBookmarkSchema.index({ employer: 1, applicant: 1 }, { unique: true });

export const TalentBookmark = mongoose.model("TalentBookmark", talentBookmarkSchema);
