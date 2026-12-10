import { User } from "../models/user.model.js";
import { Job } from "../models/job.model.js";
import { AreaOfInterest } from "../models/areasOfInterest.model.js";
import { Skill } from "../models/skill.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import path from "path";
import getDataUri from "../utils/datauri.js";
import cloudinary from "../utils/cloudinary.js";

const trimValue = (value) => (value === null || value === undefined ? "" : String(value).trim());

const parseSkills = (skills) => {
    if (!skills) return [];
    if (Array.isArray(skills)) return skills.map((skill) => trimValue(skill)).filter(Boolean);
    return String(skills).split(",").map((skill) => skill.trim()).filter(Boolean);
};

const CURRENTLY_LOOKING_FOR_OPTIONS = ['Internship', 'Job'];
const WORK_MODE_OPTIONS = ['In-Office', 'Work From Home', 'Hybrid'];

const OPTIONAL_PROFILE_FIELDS = [
    'address',
    'education',
    'experience',
    'currentCompany',
    'designation',
    'linkedin',
    'portfolio',
    'dateOfBirth',
    'userType',
    'studentClass',
    'collegeName',
    'stream',
    'startYear',
    'endYear',
    'breakReason',
    'breakDuration',
    'currentlyLookingFor',
    'workMode',
];

export const register = async (req, res) => {
    try {
        const { fullname, email, phoneNumber, password, role, bio, skills, location } = req.body;

        if (!fullname || !email || !phoneNumber || !password || !role) {
            return res.status(400).json({
                message: "Something is missing",
                success: false
            });
        };

        const file = req.file;

        // A profile picture is optional; only hit Cloudinary when a file was actually sent.
        let profilePhoto = "";
        if (file) {
            const fileUri = getDataUri(file);
            const cloudResponse = await cloudinary.uploader.upload(fileUri.content, {
                folder: "jobportal/profile-photos",
            });
            profilePhoto = cloudResponse.secure_url;
        }

        const user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({
                message: 'User already exist with this email.',
                success: false,
            })
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const profile = {
            profilePhoto,
            skills: parseSkills(skills),
            location: trimValue(location),
            gender: parseSkills(req.body.gender),
            languages: parseSkills(req.body.languages),
        };

        if (bio !== undefined) profile.bio = trimValue(bio);
        for (const field of OPTIONAL_PROFILE_FIELDS) {
            if (req.body[field] !== undefined && req.body[field] !== null) {
                profile[field] = trimValue(req.body[field]);
            }
        }

        const createdUser = await User.create({
            fullname,
            lastName: trimValue(req.body.lastName),
            email,
            phoneNumber,
            password: hashedPassword,
            role,
            profile,
        });

        // Auto-login so the new user can immediately fill in / update their profile page.
        const token = await jwt.sign({ userId: createdUser._id }, process.env.SECRET_KEY, { expiresIn: '1d' });

        const safeUser = {
            _id: createdUser._id,
            fullname: createdUser.fullname,
            lastName: createdUser.lastName || "",
            email: createdUser.email,
            phoneNumber: createdUser.phoneNumber,
            role: createdUser.role,
            profile: createdUser.profile,
        }

        return res.status(201).cookie("token", token, { maxAge: 1 * 24 * 60 * 60 * 1000, httpsOnly: true, sameSite: 'strict' }).json({
            message: "Account created successfully.",
            success: true,
            user: safeUser,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to create account.",
            success: false,
        });
    }
}
export const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;
        
        if (!email || !password || !role) {
            return res.status(400).json({
                message: "Something is missing",
                success: false
            });
        };
        let user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({
                message: "Incorrect email or password.",
                success: false,
            })
        }
        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) {
            return res.status(400).json({
                message: "Incorrect email or password.",
                success: false,
            })
        };
        // check role is correct or not
        if (role !== user.role) {
            return res.status(400).json({
                message: "Account doesn't exist with current role.",
                success: false
            })
        };

        const tokenData = {
            userId: user._id
        }
        const token = await jwt.sign(tokenData, process.env.SECRET_KEY, { expiresIn: '1d' });

        user = {
            _id: user._id,
            fullname: user.fullname,
            lastName: user.lastName || "",
            email: user.email,
            phoneNumber: user.phoneNumber,
            role: user.role,
            profile: user.profile
        }

        return res.status(200).cookie("token", token, { maxAge: 1 * 24 * 60 * 60 * 1000, httpsOnly: true, sameSite: 'strict' }).json({
            message: `Welcome back ${user.fullname}`,
            user,
            success: true
        })
    } catch (error) {
        console.log(error);
    }
}
export const logout = async (req, res) => {
    try {
        return res.status(200).cookie("token", "", { maxAge: 0 }).json({
            message: "Logged out successfully.",
            success: true
        })
    } catch (error) {
        console.log(error);
    }
}
const getUploadedFile = (req, fieldName) => {
    if (req.files?.[fieldName]?.[0]) return req.files[fieldName][0];
    if (req.file?.fieldname === fieldName) return req.file;
    return undefined;
};

const MAX_RESUMES = 3;
const MAX_RESUME_SIZE = 5 * 1024 * 1024;
const RESUME_DOWNLOAD_URL_TTL_SECONDS = 10 * 365 * 24 * 60 * 60;

// Cloudinary raw public IDs need the original extension for correct type/download headers.
const getResumePublicId = (originalName = "") => {
    const extension = path.extname(originalName || "").toLowerCase();
    return `${randomUUID()}${extension}`;
};

// Cloudinary accounts can block PDF/ZIP CDN delivery; its signed download API still returns the original file.
const getResumeDownloadUrl = (cloudResponse) => {
    if (!cloudResponse?.public_id) return cloudResponse?.secure_url || cloudResponse?.url || "";

    return cloudinary.utils.private_download_url(
        cloudResponse.public_id,
        cloudResponse.format || "",
        {
            resource_type: cloudResponse.resource_type || "raw",
            type: cloudResponse.type || "upload",
            expires_at: Math.round(Date.now() / 1000) + RESUME_DOWNLOAD_URL_TTL_SECONDS,
        },
    );
};

const getProfileResumes = (user) => {
    const savedResumes = Array.isArray(user?.profile?.resumes) ? user.profile.resumes : [];

    if (savedResumes.length > 0) return savedResumes;
    if (user?.profile?.resume) {
        return [{
            url: user.profile.resume,
            originalName: user.profile.resumeOriginalName || "Resume",
        }];
    }
    return [];
};

const toPublicUser = (user) => ({
    _id: user._id,
    fullname: user.fullname,
    lastName: user.lastName || "",
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    profile: user.profile,
});

export const updateProfile = async (req, res) => {
    try {
        const userId = req.id; // middleware authentication
        let user = await User.findById(userId);

        if (!user) {
            return res.status(400).json({
                message: "User not found.",
                success: false
            })
        }

        if (!user.profile) user.profile = {};

        // Required personal details. Every other personal detail is optional.
        if (req.body.fullname !== undefined) {
            const name = trimValue(req.body.fullname);
            if (!name) return res.status(400).json({ message: "First name is required.", success: false });
            user.fullname = name;
        }
        if (req.body.lastName !== undefined) {
            user.lastName = req.body.lastName === null ? "" : trimValue(req.body.lastName);
        }
        if (req.body.email !== undefined) {
            const emailAddress = trimValue(req.body.email);
            if (!emailAddress) return res.status(400).json({ message: "Email is required.", success: false });
            user.email = emailAddress;
        }
        if (req.body.phoneNumber !== undefined) {
            const phone = trimValue(req.body.phoneNumber);
            if (!phone) return res.status(400).json({ message: "Contact number is required.", success: false });
            user.phoneNumber = phone;
        }

        // `location` lives inside profile; render/collect it on the profile page.
        if (req.body.location !== undefined) {
            user.profile.location = req.body.location === null ? "" : trimValue(req.body.location);
        }

        if (
            req.body.currentlyLookingFor !== undefined
            && req.body.currentlyLookingFor !== ""
            && !CURRENTLY_LOOKING_FOR_OPTIONS.includes(trimValue(req.body.currentlyLookingFor))
        ) {
            return res.status(400).json({ message: "Please choose Internship or Job.", success: false });
        }
        if (
            req.body.workMode !== undefined
            && req.body.workMode !== ""
            && !WORK_MODE_OPTIONS.includes(trimValue(req.body.workMode))
        ) {
            return res.status(400).json({ message: "Please select In-Office, Work From Home, or Hybrid.", success: false });
        }

        const personalFields = ['bio', ...OPTIONAL_PROFILE_FIELDS];
        for (const field of personalFields) {
            if (req.body[field] !== undefined) {
                user.profile[field] = req.body[field] === null ? "" : trimValue(req.body[field]);
            }
        }

        if (req.body.skills !== undefined) {
            user.profile.skills = req.body.skills === null ? [] : parseSkills(req.body.skills);
        }
        if (req.body.gender !== undefined) {
            user.profile.gender = req.body.gender === null ? [] : parseSkills(req.body.gender);
        }
        if (req.body.languages !== undefined) {
            user.profile.languages = req.body.languages === null ? [] : parseSkills(req.body.languages);
        }
        if (req.body.areasOfInterest !== undefined) {
            const areasOfInterest = req.body.areasOfInterest === null ? [] : parseSkills(req.body.areasOfInterest);
            if (areasOfInterest.length > 5) {
                return res.status(400).json({ message: "You can select up to 5 areas of interest.", success: false });
            }
            user.profile.areasOfInterest = areasOfInterest;
        }

        // Profile picture: accept `profilePhoto`, or legacy `file` when it is an image.
        const legacyFile = getUploadedFile(req, 'file');
        const legacyImage = legacyFile?.mimetype?.startsWith('image/') ? legacyFile : undefined;
        const legacyDocument = legacyFile && !legacyImage ? legacyFile : undefined;

        const profilePhotoFile = getUploadedFile(req, 'profilePhoto') || legacyImage;
        if (profilePhotoFile) {
            const fileUri = getDataUri(profilePhotoFile);
            const cloudResponse = await cloudinary.uploader.upload(fileUri.content, {
                folder: "jobportal/profile-photos",
            });
            user.profile.profilePhoto = cloudResponse.secure_url;
        }

        // Resume: accept `resume`, or legacy `file` when it is not an image.
        const resumeFile = getUploadedFile(req, 'resume') || legacyDocument;
        if (resumeFile) {
            const fileUri = getDataUri(resumeFile);
            const cloudResponse = await cloudinary.uploader.upload(fileUri.content, {
                folder: "jobportal/resumes",
                resource_type: "raw",
                public_id: getResumePublicId(resumeFile.originalname),
            });
            user.profile.resume = getResumeDownloadUrl(cloudResponse);
            user.profile.resumeOriginalName = resumeFile.originalname || "Resume";
        }

        await user.save();

        user = {
            _id: user._id,
            fullname: user.fullname,
            lastName: user.lastName || "",
            email: user.email,
            phoneNumber: user.phoneNumber,
            role: user.role,
            profile: user.profile
        }

        return res.status(200).json({
            message:"Profile updated successfully.",
            user,
            success:true
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to update profile.",
            success: false
        });
    }
}

export const uploadProfileResumes = async (req, res) => {
    try {
        const files = Array.isArray(req.files) ? req.files : [];

        if (files.length === 0) {
            return res.status(400).json({ message: "Upload at least one resume.", success: false });
        }
        if (files.some((file) => file.size > MAX_RESUME_SIZE)) {
            return res.status(400).json({ message: "Each resume must be 5 MB or smaller.", success: false });
        }

        const userId = req.id;
        let user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found.", success: false });
        }
        if (!user.profile) user.profile = {};

        const currentResumes = getProfileResumes(user);
        if (currentResumes.length + files.length > MAX_RESUMES) {
            return res.status(400).json({
                message: `You can have up to ${MAX_RESUMES} resumes. You already have ${currentResumes.length}.`,
                success: false,
            });
        }

        // Cloudinary stores the raw documents in a dedicated resumes folder.
        const uploadedResumes = await Promise.all(files.map(async (file) => {
            const fileUri = getDataUri(file);
            const cloudResponse = await cloudinary.uploader.upload(fileUri.content, {
                folder: "jobportal/resumes",
                resource_type: "raw",
                public_id: getResumePublicId(file.originalname),
            });

            return {
                url: getResumeDownloadUrl(cloudResponse),
                originalName: file.originalname || "Resume",
                size: file.size || 0,
                mimeType: file.mimetype || "",
            };
        }));

        const mergedResumes = [...currentResumes, ...uploadedResumes].slice(0, MAX_RESUMES);
        user.profile.resumes = mergedResumes;

        // Keep legacy resume fields pointing at the first resume.
        if (mergedResumes.length > 0) {
            user.profile.resume = mergedResumes[0].url || user.profile.resume || "";
            user.profile.resumeOriginalName = mergedResumes[0].originalName || user.profile.resumeOriginalName || "Resume";
        }

        await user.save();

        return res.status(201).json({
            message: `${uploadedResumes.length} resume${uploadedResumes.length === 1 ? "" : "s"} uploaded successfully.`,
            success: true,
            user: toPublicUser(user),
            resumes: mergedResumes,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to upload resumes.",
            success: false,
        });
    }
}

export const deleteProfileResume = async (req, res) => {
    try {
        const userId = req.id; // middleware authentication
        let user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found.", success: false });
        }
        if (!user.profile) user.profile = {};

        const resumeIndex = Number(req.params.index);
        if (!Number.isInteger(resumeIndex) || resumeIndex < 0) {
            return res.status(400).json({ message: "Invalid resume selection.", success: false });
        }

        const currentResumes = getProfileResumes(user);
        if (resumeIndex >= currentResumes.length) {
            return res.status(404).json({ message: "Resume not found.", success: false });
        }

        const remainingResumes = currentResumes.filter((_, index) => index !== resumeIndex);
        user.profile.resumes = remainingResumes;

        // Keep legacy resume fields pointing at the first remaining resume.
        if (remainingResumes.length > 0) {
            user.profile.resume = remainingResumes[0].url || "";
            user.profile.resumeOriginalName = remainingResumes[0].originalName || "Resume";
        } else {
            user.profile.resume = "";
            user.profile.resumeOriginalName = "";
        }

        user.markModified("profile.resumes");
        user.markModified("profile.resume");
        user.markModified("profile.resumeOriginalName");

        await user.save();

        return res.status(200).json({
            message: "Resume removed successfully.",
            success: true,
            user: toPublicUser(user),
            resumes: user.profile.resumes || [],
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to remove resume.",
            success: false,
        });
    }
}

/* ----------------------- profile interest suggestions ----------------------- */

const escapeRegex = (value = "") =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const searchProfileInterests = async (req, res) => {
    try {
        const query = trimValue(req.query.q || req.query.search || req.query.query);
        const matcher = query ? new RegExp(escapeRegex(query), "i") : null;

        const jobFilter = matcher
            ? { requirements: matcher }
            : {};
        const userFilter = matcher
            ? {
                $or: [
                    { "profile.skills": matcher },
                    { "profile.areasOfInterest": matcher },
                ],
            }
            : {};

        const interestFilter = matcher
            ? {
                isActive: true,
                $or: [
                    { name: matcher },
                    { slug: matcher },
                ],
            }
            : { isActive: true };

        const [interestDocs, jobDocs, userDocs] = await Promise.all([
            AreaOfInterest.find(interestFilter).select("name").limit(50).lean(),
            Job.find(jobFilter).select("requirements").limit(50).lean(),
            User.find(userFilter).select("profile.skills profile.areasOfInterest").limit(50).lean(),
        ]);

        const suggestions = [];
        const seen = new Set();

        const addSuggestion = (rawValue) => {
            const value = trimValue(rawValue);
            if (!value) return;
            if (matcher && !matcher.test(value)) return;

            const key = value.toLowerCase();
            if (seen.has(key)) return;

            seen.add(key);
            suggestions.push(value);
        };

        for (const interest of interestDocs) addSuggestion(interest.name);

        for (const job of jobDocs) {
            for (const requirement of job.requirements || []) {
                // Requirements are often stored as comma-separated items.
                String(requirement || "").split(",").forEach(addSuggestion);
            }
        }

        for (const person of userDocs) {
            for (const skill of person.profile?.skills || []) addSuggestion(skill);
            for (const interest of person.profile?.areasOfInterest || []) addSuggestion(interest);
        }

        return res.status(200).json({
            success: true,
            suggestions: suggestions.slice(0, 20),
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to search interests.",
            success: false,
            suggestions: [],
        });
    }
};

export const searchProfileSkills = async (req, res) => {
    try {
        const query = trimValue(req.query.q || req.query.search || req.query.query);
        const matcher = query ? new RegExp(escapeRegex(query), "i") : null;

        const filter = matcher
            ? {
                isActive: true,
                $or: [
                    { name: matcher },
                    { slug: matcher },
                ],
            }
            : { isActive: true };

        const skillDocs = await Skill.find(filter).select("name").limit(50).lean();

        const suggestions = [];
        const seen = new Set();

        for (const skill of skillDocs) {
            const value = trimValue(skill.name);
            if (!value) continue;

            const key = value.toLowerCase();
            if (seen.has(key)) continue;

            seen.add(key);
            suggestions.push(value);
        }

        return res.status(200).json({
            success: true,
            suggestions,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to search skills.",
            success: false,
            suggestions: [],
        });
    }
};
