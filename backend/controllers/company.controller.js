import { Company } from "../models/company.model.js";
import { User } from "../models/user.model.js";
import getDataUri from "../utils/datauri.js";
import cloudinary from "../utils/cloudinary.js";

const trimValue = (value) => (value === null || value === undefined ? "" : String(value).trim());

const EMPLOYEE_COUNT_OPTIONS = ['0-10', '11-50', '51-100', '100-200', '200-500', '500+'];
const MAX_INDUSTRIES = 5;
const MAX_DESCRIPTION_WORDS = 500;

const countWords = (text) => trimValue(text).split(/\s+/).filter(Boolean).length;

// Industry arrives as a JSON array (FormData-friendly) or a comma separated list.
const parseIndustry = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value.map(trimValue).filter(Boolean);
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed.map(trimValue).filter(Boolean);
    } catch {
        // Not JSON - fall back to comma separated values.
    }
    return String(value).split(",").map(trimValue).filter(Boolean);
};

export const registerCompany = async (req, res) => {
    try {
        const { companyName } = req.body;
        if (!companyName) {
            return res.status(400).json({
                message: "Company name is required.",
                success: false
            });
        }
        let company = await Company.findOne({ name: companyName });
        if (company) {
            return res.status(400).json({
                message: "You can't register same company.",
                success: false
            })
        };
        company = await Company.create({
            name: companyName,
            userId: req.id
        });

        return res.status(201).json({
            message: "Company registered successfully.",
            company,
            success: true
        })
    } catch (error) {
        console.log(error);
    }
}
export const getCompany = async (req, res) => {
    try {
        const userId = req.id; // logged in user id
        const companies = await Company.find({ userId });
        if (!companies) {
            return res.status(404).json({
                message: "Companies not found.",
                success: false
            })
        }
        return res.status(200).json({
            companies,
            success:true
        })
    } catch (error) {
        console.log(error);
    }
}

export const getAllCompany = async (req, res) => {
    try {
    
        const companies = await Company.find();
        if (!companies) {
            return res.status(404).json({
                message: "Companies not found.",
                success: false
            })
        }
        return res.status(200).json({
            companies,
            success:true
        })
    } catch (error) {
        console.log(error);
    }
}
// get company by id
export const getCompanyById = async (req, res) => {
    try {
        const companyId = req.params.id;
        const company = await Company.findById(companyId);
        if (!company) {
            return res.status(404).json({
                message: "Company not found.",
                success: false
            })
        }
        return res.status(200).json({
            company,
            success: true
        })
    } catch (error) {
        console.log(error);
    }
}
export const updateCompany = async (req, res) => {
    try {
        const { name, description, website, location } = req.body;

        const updateData = { name, description, website, location };

        // Logo is optional when editing: only upload when a file was sent.
        if (req.file) {
            const fileUri = getDataUri(req.file);
            const cloudResponse = await cloudinary.uploader.upload(fileUri.content, {
                folder: "jobportal/company-logos",
            });
            updateData.logo = cloudResponse.secure_url;
        }

        const company = await Company.findByIdAndUpdate(req.params.id, updateData, { new: true });

        if (!company) {
            return res.status(404).json({
                message: "Company not found.",
                success: false
            })
        }
        return res.status(200).json({
            message: "Company information updated.",
            success: true,
            company,
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to update company.",
            success: false,
        });
    }
}

/* --------------------------- employer onboarding --------------------------- */

// Lightweight check used by the client to gate employer routes: has this
// recruiter finished the two-step company setup?
export const getOnboardingStatus = async (req, res) => {
    try {
        const company = await Company.findOne({ userId: req.id }).sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            onboardingComplete: Boolean(company),
            company: company || null,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to check onboarding status.",
            success: false,
        });
    }
}

export const setupCompanyProfile = async (req, res) => {
    try {
        const userId = req.id;
        const {
            fullname,
            email,
            phoneNumber,
            designation,
            name,
            website,
            description,
            location,
            employeeCount,
        } = req.body;

        const industry = parseIndustry(req.body.industry);

        const requiredFields = {
            fullname: trimValue(fullname),
            email: trimValue(email),
            phoneNumber: trimValue(phoneNumber),
            designation: trimValue(designation),
            name: trimValue(name),
            website: trimValue(website),
            description: trimValue(description),
            location: trimValue(location),
            employeeCount: trimValue(employeeCount),
        };

        const missingField = Object.entries(requiredFields).find(([, value]) => !value);
        if (missingField) {
            return res.status(400).json({
                message: "All fields are required.",
                field: missingField[0],
                success: false,
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requiredFields.email)) {
            return res.status(400).json({ message: "Enter a valid email address.", field: "email", success: false });
        }
        if (!/^\d{10}$/.test(requiredFields.phoneNumber)) {
            return res.status(400).json({ message: "Mobile number must be 10 digits.", field: "phoneNumber", success: false });
        }
        if (industry.length === 0) {
            return res.status(400).json({ message: "Select at least one industry.", field: "industry", success: false });
        }
        if (industry.length > MAX_INDUSTRIES) {
            return res.status(400).json({ message: `Select up to ${MAX_INDUSTRIES} industries.`, field: "industry", success: false });
        }
        if (!EMPLOYEE_COUNT_OPTIONS.includes(requiredFields.employeeCount)) {
            return res.status(400).json({ message: "Choose a valid number of employees.", field: "employeeCount", success: false });
        }
        if (countWords(requiredFields.description) > MAX_DESCRIPTION_WORDS) {
            return res.status(400).json({
                message: `Organization description must be ${MAX_DESCRIPTION_WORDS} words or fewer.`,
                field: "description",
                success: false,
            });
        }
        if (!req.file) {
            return res.status(400).json({ message: "Organization logo is required.", field: "logo", success: false });
        }

        let user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found.", success: false });
        }

        const emailOwner = await User.findOne({ email: requiredFields.email, _id: { $ne: userId } });
        if (emailOwner) {
            return res.status(400).json({ message: "Another account already uses this email.", field: "email", success: false });
        }

        const companyWithName = await Company.findOne({ name: requiredFields.name });
        if (companyWithName && String(companyWithName.userId) !== String(userId)) {
            return res.status(400).json({
                message: "A company with this name already exists.",
                field: "name",
                success: false,
            });
        }

        const fileUri = getDataUri(req.file);
        const cloudResponse = await cloudinary.uploader.upload(fileUri.content, {
            folder: "jobportal/company-logos",
        });

        user.fullname = requiredFields.fullname;
        user.email = requiredFields.email;
        user.phoneNumber = requiredFields.phoneNumber;
        if (!user.profile) user.profile = {};
        user.profile.designation = requiredFields.designation;
        await user.save();

        const companyData = {
            name: requiredFields.name,
            website: requiredFields.website,
            description: requiredFields.description,
            location: requiredFields.location,
            industry,
            employeeCount: requiredFields.employeeCount,
            logo: cloudResponse.secure_url,
            userId,
        };

        const company = companyWithName
            ? await Company.findByIdAndUpdate(companyWithName._id, companyData, { new: true })
            : await Company.create(companyData);

        return res.status(200).json({
            message: "Organization profile saved successfully.",
            success: true,
            user: {
                _id: user._id,
                fullname: user.fullname,
                lastName: user.lastName || "",
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role,
                profile: user.profile,
            },
            company,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to save organization profile.",
            success: false,
        });
    }
}