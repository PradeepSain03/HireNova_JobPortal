import mongoose from "mongoose";

export const OPPORTUNITY_TYPES = ["Job", "Internship", "Freelance"];
export const WORK_MODES = ["In Office", "Hybrid", "Remote"];
export const MAX_SCREENING_QUESTIONS = 5;
export const DEFAULT_SCREENING_QUESTION = "What is your availability to join?";

const jobSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    requirements: [{
        type: String
    }],
    skills: [{
        type: String
    }],
    responsibilities: {
        type: String,
        default: ""
    },
    // Internship-specific fields (used when opportunityType === "Internship")
    internshipStartType: {
        type: String,
        enum: ["Immediately", "Later"],
        default: "Immediately"
    },
    internshipStartFrom: {
        type: Date,
        default: null
    },
    internshipStartTo: {
        type: Date,
        default: null
    },
    internshipDuration: {
        type: Number,
        min: 1,
        max: 6
    },
    stipendType: {
        type: String,
        enum: ["Paid", "Unpaid"]
    },
    stipend: {
        type: Number,
        min: 0,
        default: 0
    },
    // Freelance-specific fields (used when opportunityType === "Freelance")
    freelanceCategory: {
        type: String,
        default: ""
    },
    scopeOfWork: {
        type: String,
        default: ""
    },
    completionTime: {
        type: Number,
        min: 0
    },
    completionTimeUnit: {
        type: String,
        enum: ["Hours", "Days", "Weeks"]
    },
    freelanceBudget: {
        type: Number,
        min: 0,
        default: 0
    },
    freelanceBudgetUnit: {
        type: String,
        enum: ["Hour", "Day", "Week"]
    },
    salary: {
        type: Number,
        required: true
    },
    incentive: {
        type: String,
        default: ""
    },
    perks: [{
        type: String
    }],
    candidatePreferences: [{
        type: String
    }],
    experienceLevel:{
        type:Number,
        required:true,
    },
    location: {
        type: String,
        required: true
    },
    jobType: {
        type: String,
        required: true
    },
    opportunityType: {
        type: String,
        enum: OPPORTUNITY_TYPES,
        default: "Job"
    },
    workMode: {
        type: String,
        enum: WORK_MODES,
        default: "In Office"
    },
    position: {
        type: Number,
        required: true
    },
    screeningQuestions: [{
        question: {
            type: String,
            required: true
        },
        required: {
            type: Boolean,
            default: true
        }
    }],
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company',
        required: true
    },
    created_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    isClosed: {
        type: Boolean,
        default: false
    },
    closedAt: {
        type: Date,
        default: null
    },
    applications: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Application',
        }
    ]
},{timestamps:true});
export const Job = mongoose.model("Job", jobSchema);