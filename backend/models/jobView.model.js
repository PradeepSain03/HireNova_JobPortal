import mongoose from "mongoose";

const jobViewSchema = new mongoose.Schema(
    {
        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true,
            index: true,
        },
        // Logged-in viewer who opened the job. Null for guests.
        viewer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        // Stable viewer identity so reopening the same job never adds another view.
        viewerKey: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

// Supports dashboard statistics that group views by job and date range.
jobViewSchema.index({ job: 1, createdAt: 1 });

// One view record per viewer per job. Legacy rows without a viewerKey are excluded.
jobViewSchema.index(
    { job: 1, viewerKey: 1 },
    {
        unique: true,
        partialFilterExpression: { viewerKey: { $type: "string" } },
    }
);

export const JobView = mongoose.model("JobView", jobViewSchema);
