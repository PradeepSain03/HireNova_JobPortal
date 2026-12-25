import { Application } from "../models/application.model.js";
import { Job } from "../models/job.model.js";
import { User } from "../models/user.model.js";
import { getProfileCompletion } from "../utils/profileCompletion.js";

export const applyJob = async (req, res) => {
    try {
        const userId = req.id;
        const jobId = req.params.id;
        if (!jobId) {
            return res.status(400).json({
                message: "Job id is required.",
                success: false
            })
        };

        // A job application is allowed only after all profile requirements are complete.
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                message: "User not found",
                success: false
            });
        }

        const profileCompletion = getProfileCompletion(user);
        if (!profileCompletion.isComplete) {
            return res.status(400).json({
                message: "Please complete your profile before applying for jobs.",
                success: false,
                profileCompletion,
                missingFields: profileCompletion.missingFields,
            });
        }

        // check if the user has already applied for the job
        const existingApplication = await Application.findOne({ job: jobId, applicant: userId });

        if (existingApplication) {
            return res.status(400).json({
                message: "You have already applied for this jobs",
                success: false
            });
        }

        // check if the jobs exists
        const job = await Job.findById(jobId);
        if (!job) {
            return res.status(404).json({
                message: "Job not found",
                success: false
            })
        }

        // Validate screening question answers against the job's questions.
        const rawAnswers = Array.isArray(req.body?.screeningAnswers) ? req.body.screeningAnswers : [];
        const answerMap = new Map();
        for (const item of rawAnswers) {
            if (!item || typeof item !== "object") continue;
            const questionKey = typeof item.question === "string" ? item.question.trim().toLowerCase() : "";
            if (!questionKey || answerMap.has(questionKey)) continue;
            const rawAnswer = typeof item.answer === "string"
                ? item.answer
                : (typeof item.answer === "number" ? String(item.answer) : "");
            answerMap.set(questionKey, rawAnswer.trim().slice(0, 1000));
        }

        const jobQuestions = Array.isArray(job.screeningQuestions) ? job.screeningQuestions : [];
        const screeningAnswers = [];
        for (const questionItem of jobQuestions) {
            const question = typeof questionItem?.question === "string" ? questionItem.question.trim() : "";
            if (!question) continue;
            const answer = answerMap.get(question.toLowerCase()) || "";
            if (questionItem.required !== false && !answer) {
                return res.status(400).json({
                    message: `Please answer the screening question: "${question}"`,
                    success: false,
                    missingQuestion: question
                });
            }
            if (answer) screeningAnswers.push({ question, answer });
        }

        // create a new application
        const newApplication = await Application.create({
            job: jobId,
            applicant: userId,
            screeningAnswers,
        });

        job.applications.push(newApplication._id);
        await job.save();
        return res.status(201).json({
            message:"Job applied successfully.",
            success:true
        })
    } catch (error) {
        console.log(error);
    }
};
export const getAppliedJobs = async (req,res) => {
    try {
        const userId = req.id;
        const application = await Application.find({applicant:userId}).sort({createdAt:-1}).populate({
            path:'job',
            options:{sort:{createdAt:-1}},
            populate:{
                path:'company',
                options:{sort:{createdAt:-1}},
            }
        });
        if(!application){
            return res.status(404).json({
                message:"No Applications",
                success:false
            })
        };
        return res.status(200).json({
            application,
            success:true
        })
    } catch (error) {
        console.log(error);
    }
}
// admin dekhega kitna user ne apply kiya hai
export const getApplicants = async (req,res) => {
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId).populate({
            path:'applications',
            options:{sort:{createdAt:-1}},
            populate:{
                path:'applicant'
            }
        });
        if(!job){
            return res.status(404).json({
                message:'Job not found.',
                success:false
            })
        };
        return res.status(200).json({
            job, 
            success:true,
            succees:true
        });
    } catch (error) {
        console.log(error);
    }
}
export const updateStatus = async (req,res) => {
    try {
        const {status} = req.body;
        const applicationId = req.params.id;
        if(!status){
            return res.status(400).json({
                message:'status is required',
                success:false
            })
        };

        // find the application by applicantion id
        const application = await Application.findOne({_id:applicationId});
        if(!application){
            return res.status(404).json({
                message:"Application not found.",
                success:false
            })
        };

        // update the status
        application.status = status.toLowerCase();
        await application.save();

        return res.status(200).json({
            message:"Status updated successfully.",
            success:true
        });

    } catch (error) {
        console.log(error);
    }
}