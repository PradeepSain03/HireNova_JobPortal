import { Job } from "../models/job.model.js";

// admin post krega job
export const postJob = async (req, res) => {
    try {
        const { title, description, requirements, salary, location, jobType, experience, position, companyId } = req.body;
        const userId = req.id;

        if (!title || !description || !requirements || !salary || !location || !jobType || !experience || !position || !companyId) {
            return res.status(400).json({
                message: "Somethin is missing.",
                success: false
            })
        };
        const job = await Job.create({
            title,
            description,
            requirements: requirements.split(","),
            salary: Number(salary),
            location,
            jobType,
            experienceLevel: experience,
            position,
            company: companyId,
            created_by: userId
        });
        return res.status(201).json({
            message: "New job created successfully.",
            job,
            success: true
        });
    } catch (error) {
        console.log(error);
    }
}
/* ------------------------------- helpers -------------------------------- */

const JOBS_PAGE_SIZE = 9;

const escapeRegex = (value = "") =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPositiveInteger = (value, fallback) => {
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const buildJobQuery = (keyword = "") => {
    const trimmedKeyword = typeof keyword === "string" ? keyword.trim() : "";
    if (!trimmedKeyword) return {};

    const keywordRegex = { $regex: escapeRegex(trimmedKeyword), $options: "i" };
    return {
        $or: [
            { title: keywordRegex },
            { description: keywordRegex },
            { location: keywordRegex },
        ],
    };
};

/* ------------------------------- student -------------------------------- */

export const getAllJobs = async (req, res) => {
    try {
        const query = buildJobQuery(req.query.keyword || "");

        const paginationRequested =
            req.query.page !== undefined ||
            req.query.limit !== undefined ||
            req.query.paginated === "true";

        /*
         * Backwards-compatible mode for Home / Browse / any other consumer that
         * needs the complete result set. Passing page or limit enables pagination.
         */
        if (!paginationRequested) {
            const jobs = await Job.find(query).populate({
                path: "company"
            }).sort({ createdAt: -1 });

            return res.status(200).json({
                jobs: jobs || [],
                success: true
            });
        }

        const requestedPage = toPositiveInteger(req.query.page, 1);
        const limit = toPositiveInteger(req.query.limit, JOBS_PAGE_SIZE);

        const totalJobs = await Job.countDocuments(query);
        const totalPages = Math.max(1, Math.ceil(totalJobs / limit));
        const currentPage = Math.min(requestedPage, totalPages);
        const skip = (currentPage - 1) * limit;

        const jobs = await Job.find(query).populate({
            path: "company"
        }).sort({ createdAt: -1 }).skip(skip).limit(limit);

        const pagination = {
            totalJobs,
            totalPages,
            currentPage,
            page: currentPage,
            limit,
            hasNextPage: currentPage < totalPages,
            hasPreviousPage: currentPage > 1,
        };

        return res.status(200).json({
            jobs: jobs || [],
            success: true,
            pagination,
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Failed to fetch jobs.",
            success: false,
        })
    }
}
// student
export const getJobById = async (req, res) => {
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId).populate({
            path:"applications"
        });
        if (!job) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({ job, success: true });
    } catch (error) {
        console.log(error);
    }
}
// admin kitne job create kra hai abhi tk
export const getAdminJobs = async (req, res) => {
    try {
        const adminId = req.id;
        const jobs = await Job.find({ created_by: adminId }).populate({
            path:'company',
            createdAt:-1
        });
        if (!jobs) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };
        return res.status(200).json({
            jobs,
            success: true
        })
    } catch (error) {
        console.log(error);
    }
}
