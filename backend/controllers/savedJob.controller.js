import mongoose from "mongoose";
import { Job } from "../models/job.model.js";
import { SavedJob } from "../models/savedJob.model.js";

const validJobId = (jobId) => mongoose.Types.ObjectId.isValid(jobId);

export const getSavedJobs = async (req, res) => {
    try {
        const userId = req.id;

        const savedJobs = await SavedJob.find({ user: userId })
            .sort({ createdAt: -1 })
            .populate({
                path: "job",
                populate: { path: "company" },
            });

        const availableSavedJobs = savedJobs.filter((savedJob) => Boolean(savedJob.job));
        const jobs = availableSavedJobs.map((savedJob) => savedJob.job);
        const savedJobIds = availableSavedJobs.map((savedJob) => String(savedJob.job?._id || savedJob.job));

        return res.status(200).json({
            message: "Saved jobs fetched successfully.",
            success: true,
            jobs,
            savedJobIds,
            savedJobs: availableSavedJobs,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to fetch saved jobs.",
            success: false,
        });
    }
};

export const saveJobForLater = async (req, res) => {
    try {
        const userId = req.id;
        const jobId = req.params.jobId;

        if (!jobId || !validJobId(jobId)) {
            return res.status(400).json({ message: "Valid job id is required.", success: false });
        }

        const jobExists = await Job.exists({ _id: jobId });
        if (!jobExists) {
            return res.status(404).json({ message: "Job not found.", success: false });
        }

        const existingSavedJob = await SavedJob.findOne({ user: userId, job: jobId });
        if (existingSavedJob) {
            return res.status(200).json({
                message: "Job already saved for later.",
                success: true,
                alreadySaved: true,
                savedJob: existingSavedJob,
            });
        }

        let savedJob;
        try {
            savedJob = await SavedJob.create({ user: userId, job: jobId });
        } catch (error) {
            // Concurrent duplicate saves are still successful.
            if (error?.code !== 11000) throw error;
            savedJob = await SavedJob.findOne({ user: userId, job: jobId });
        }

        return res.status(201).json({
            message: "Job saved for later.",
            success: true,
            savedJob,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to save job for later.",
            success: false,
        });
    }
};

export const removeSavedJob = async (req, res) => {
    try {
        const userId = req.id;
        const jobId = req.params.jobId;

        if (!jobId || !validJobId(jobId)) {
            return res.status(400).json({ message: "Valid job id is required.", success: false });
        }

        await SavedJob.findOneAndDelete({ user: userId, job: jobId });

        return res.status(200).json({
            message: "Job removed from saved jobs.",
            success: true,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to remove saved job.",
            success: false,
        });
    }
};
