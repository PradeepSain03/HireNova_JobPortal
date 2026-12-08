import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    fullname: {
        type: String,
        required: true
    },
    lastName: {
        type: String,
        default: ""
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    phoneNumber: {
        type: String,
        required: true
    },
    password:{
        type:String,
        required:true,
    },
    role:{
        type:String,
        enum:['student','recruiter'],
        required:true
    },
    profile:{
        bio:{type:String},
        skills:[{type:String}],
        resume:{type:String}, // Legacy URL to first resume file
        resumeOriginalName:{type:String},
        resumes:[{
            url:{type:String},
            originalName:{type:String},
            size:{type:Number},
            mimeType:{type:String}
        }],
        company:{type:mongoose.Schema.Types.ObjectId, ref:'Company'}, 
        profilePhoto:{
            type:String,
            default:""
        },
        // Optional personal details collected on the profile page.
        location:{type:String},
        address:{type:String},
        education:{type:String},
        experience:{type:String},
        currentCompany:{type:String},
        designation:{type:String},
        linkedin:{type:String},
        portfolio:{type:String},
        dateOfBirth:{type:String},
        gender:[{type:String}],
        languages:[{type:String}],
        userType:{type:String},
        studentClass:{type:String},
        collegeName:{type:String},
        stream:{type:String},
        startYear:{type:String},
        endYear:{type:String},
        breakReason:{type:String},
        breakDuration:{type:String},
        areasOfInterest:[{type:String}],
        currentlyLookingFor:{type:String},
        workMode:{type:String}
    },
},{timestamps:true});
export const User = mongoose.model('User', userSchema);