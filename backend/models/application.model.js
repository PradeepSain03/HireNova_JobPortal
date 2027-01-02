import mongoose from "mongoose";

const screeningAnswerSchema = new mongoose.Schema({
    question: {
        type: String,
        required: true
    },
    answer: {
        type: String,
        required: true
    }
}, { _id: false });

const resumeSnapshotSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true
    },
    originalName: {
        type: String,
        default: 'Resume'
    },
    size: {
        type: Number,
        default: 0
    },
    mimeType: {
        type: String,
        default: ''
    }
}, { _id: false });

const interviewSchema = new mongoose.Schema({
    scheduledAt: {
        type: Date,
        required: true
    },
    mode: {
        type: String,
        enum: ['Video Call', 'Phone Call', 'In Person'],
        required: true,
        default: 'Video Call'
    },
    location: {
        type: String,
        default: ''
    },
    notes: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['scheduled', 'completed', 'cancelled'],
        default: 'scheduled'
    },
    rescheduledAt: {
        type: Date,
        default: null
    },
    cancelledAt: {
        type: Date,
        default: null
    }
}, { _id: false });

const applicationSchema = new mongoose.Schema({
    job:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Job',
        required:true
    },
    applicant:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    status:{
        type:String,
        enum:['pending', 'viewed', 'reviewed', 'shortlisted', 'accepted', 'rejected', 'blocked'],
        default:'pending'
    },
    // Set the first time an employer opens this candidate's profile.
    viewedAt: {
        type: Date,
        default: null
    },
    // Once an employer marks an application as reviewed, this timestamp stays set.
    reviewedAt: {
        type: Date,
        default: null
    },
    // Snapshot of the single resume the candidate chose for this application.
    resume: {
        type: resumeSnapshotSchema,
        default: null
    },
    screeningAnswers: [screeningAnswerSchema],
    interview: {
        type: interviewSchema,
        default: null
    }
},{timestamps:true});
export const Application  = mongoose.model("Application", applicationSchema);