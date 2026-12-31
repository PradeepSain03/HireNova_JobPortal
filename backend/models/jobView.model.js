import mongoose from "mongoose";

const jobViewSchema = new mongoose.Schema(
    {
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true,
            index: true,
        },
    },
    { timestamps: true }
);

// Supports dashboard statistics that group views by job and date range.
jobViewSchema.index({ job: 1, createdAt: 1 });

export const JobView = mongoose.model("JobView", jobViewSchema);
