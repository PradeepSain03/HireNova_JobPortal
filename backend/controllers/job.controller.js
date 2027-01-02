import {
    Job,
    OPPORTUNITY_TYPES,
    WORK_MODES,
    MAX_SCREENING_QUESTIONS,
    DEFAULT_SCREENING_QUESTION,
} from "../models/job.model.js";
import { Company } from "../models/company.model.js";
import { JobView } from "../models/jobView.model.js";

const MAX_LIST_ITEMS = 30;
const MAX_LIST_ITEM_LENGTH = 80;
const MAX_DESCRIPTION_LENGTH = 5000;
const MAX_SCREENING_QUESTION_LENGTH = 200;

const toStringArray = (value, { maxItems = MAX_LIST_ITEMS, maxLength = MAX_LIST_ITEM_LENGTH } = {}) => {
    let rawItems = [];
    if (Array.isArray(value)) rawItems = value;
    else if (typeof value === "string") rawItems = value.split(/[,\n]/);
    else return [];

    const seen = new Set();
    const output = [];
    for (const item of rawItems) {
        if (typeof item !== "string" && typeof item !== "number") continue;
        const cleaned = String(item).trim().replace(/\s+/g, " ").slice(0, maxLength);
        if (!cleaned) continue;
        const key = cleaned.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        output.push(cleaned);
        if (output.length >= maxItems) break;
    }
    return output;
};

const normalizeOption = (value, allowed, fallback) => {
    const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (!raw) return fallback;
    return allowed.find((option) => option.toLowerCase() === raw) || null;
};

const parseScreeningQuestions = (value) => {
    if (value === undefined || value === null) {
        return { questions: [{ question: DEFAULT_SCREENING_QUESTION, required: true }] };
    }

    const list = Array.isArray(value) ? value : [];
    const seen = new Set();
    const questions = [];

    for (const item of list) {
        const questionSource = typeof item === "string" ? item : item?.question;
        if (typeof questionSource !== "string") continue;
        const question = questionSource.trim().replace(/\s+/g, " ").slice(0, MAX_SCREENING_QUESTION_LENGTH);
        if (!question) continue;
        const key = question.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        questions.push({
            question,
            required: typeof item === "object" && item !== null ? item.required !== false : true,
        });
    }

    if (questions.length > MAX_SCREENING_QUESTIONS) {
        return { error: `You can add up to ${MAX_SCREENING_QUESTIONS} screening questions.` };
    }

    if (questions.length === 0) {
        questions.push({ question: DEFAULT_SCREENING_QUESTION, required: true });
    }

    return { questions };
};

const INTERNSHIP_JOB_TYPES = ["Full Time", "Part Time"];
const INTERNSHIP_START_TYPES = ["Immediately", "Later"];
const STIPEND_TYPES = ["Paid", "Unpaid"];

const normalizeJobType = (value = "") => {
    const raw = typeof value === "string" ? value.trim() : "";
    const key = raw.toLowerCase().replace(/[\s-]+/g, "");
    if (key === "fulltime") return "Full Time";
    if (key === "parttime") return "Part Time";
    if (key === "contract") return "Contract";
    return raw.slice(0, 100);
};

const normalizeCompletionUnit = (value = "") => {
    const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (["h", "hr", "hrs", "hour", "hours"].includes(raw)) return "Hours";
    if (["d", "day", "days"].includes(raw)) return "Days";
    if (["w", "wk", "wks", "week", "weeks"].includes(raw)) return "Weeks";
    return null;
};

const normalizeBudgetUnit = (value = "") => {
    const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (["h", "hr", "hrs", "hour", "hours", "per hour"].includes(raw)) return "Hour";
    if (["d", "day", "days", "per day"].includes(raw)) return "Day";
    if (["w", "wk", "wks", "week", "weeks", "per week"].includes(raw)) return "Week";
    return null;
};

const parseStartWindow = (startType, startFrom, startTo) => {
    const normalizedStartType = normalizeOption(startType, INTERNSHIP_START_TYPES, "Immediately");
    if (normalizedStartType === null) {
        return { error: `Start date type must be one of: ${INTERNSHIP_START_TYPES.join(", ")}.` };
    }
    if (normalizedStartType === "Immediately") {
        return { startType: "Immediately", startFrom: null, startTo: null };
    }
    const from = startFrom ? new Date(startFrom) : null;
    const to = startTo ? new Date(startTo) : null;
    if (!from || Number.isNaN(from.getTime()) || !to || Number.isNaN(to.getTime())) {
        return { error: "Please select a valid start date range (from and to dates)." };
    }
    if (from.getTime() > to.getTime()) {
        return { error: "Start date 'from' must be before or equal to 'to'." };
    }
    return { startType: "Later", startFrom: from, startTo: to };
};

// admin post krega job
export const postJob = async (req, res) => {
    try {
        const {
            title, description, responsibilities, requirements, skills, salary, location,
            jobType, experience, position, companyId, opportunityType, workMode,
            incentive, perks, candidatePreferences, screeningQuestions,
            internshipStartType, internshipStartFrom, internshipStartTo,
            internshipDuration, stipendType, stipend,
            freelanceCategory, scopeOfWork, completionTime, completionTimeUnit,
            freelanceBudget, freelanceBudgetUnit,
        } = req.body;
        const userId = req.id;

        const normalizedOpportunityType = normalizeOption(opportunityType, OPPORTUNITY_TYPES, "Job");
        if (normalizedOpportunityType === null) {
            return res.status(400).json({
                message: `Opportunity type must be one of: ${OPPORTUNITY_TYPES.join(", ")}.`,
                success: false
            });
        }
        const normalizedWorkMode = normalizeOption(workMode, WORK_MODES, "In Office");
        if (normalizedWorkMode === null) {
            return res.status(400).json({
                message: `Work mode must be one of: ${WORK_MODES.join(", ")}.`,
                success: false
            });
        }

        const cleanTitle = typeof title === "string" ? title.trim().slice(0, 150) : "";
        const cleanLocation = typeof location === "string" ? location.trim().slice(0, 150) : "";
        const skillList = toStringArray(skills !== undefined && skills !== null ? skills : requirements);
        const numericPosition = Number(position);

        if (!cleanTitle || skillList.length === 0 || !cleanLocation || !companyId) {
            return res.status(400).json({
                message: "Something is missing. Please fill all required fields.",
                success: false
            });
        }
        if (!Number.isInteger(numericPosition) || numericPosition < 1) {
            return res.status(400).json({ message: "Number of openings must be at least 1.", success: false });
        }

        const parsedQuestions = parseScreeningQuestions(screeningQuestions);
        if (parsedQuestions.error) {
            return res.status(400).json({ message: parsedQuestions.error, success: false });
        }

        const baseJob = {
            title: cleanTitle,
            requirements: skillList,
            skills: skillList,
            incentive: typeof incentive === "string" ? incentive.trim().slice(0, 200) : "",
            perks: toStringArray(perks),
            candidatePreferences: toStringArray(candidatePreferences, { maxItems: 15, maxLength: 100 }),
            location: cleanLocation,
            opportunityType: normalizedOpportunityType,
            workMode: normalizedWorkMode,
            position: numericPosition,
            screeningQuestions: parsedQuestions.questions,
            company: companyId,
            created_by: userId,
        };

        let jobPayload;

        if (normalizedOpportunityType === "Internship") {
            const cleanResponsibilitiesSource = typeof responsibilities === "string" && responsibilities.trim()
                ? responsibilities
                : description;
            const cleanResponsibilities = typeof cleanResponsibilitiesSource === "string"
                ? cleanResponsibilitiesSource.trim().slice(0, MAX_DESCRIPTION_LENGTH)
                : "";
            if (!cleanResponsibilities) {
                return res.status(400).json({ message: "Please add the intern's responsibilities.", success: false });
            }

            const normalizedInternshipType = normalizeJobType(jobType);
            if (!INTERNSHIP_JOB_TYPES.includes(normalizedInternshipType)) {
                return res.status(400).json({
                    message: `Internship type must be one of: ${INTERNSHIP_JOB_TYPES.join(", ")}.`,
                    success: false
                });
            }

            const parsedStart = parseStartWindow(internshipStartType, internshipStartFrom, internshipStartTo);
            if (parsedStart.error) {
                return res.status(400).json({ message: parsedStart.error, success: false });
            }

            const numericDuration = Number(internshipDuration);
            if (!Number.isInteger(numericDuration) || numericDuration < 1 || numericDuration > 6) {
                return res.status(400).json({ message: "Internship duration must be between 1 and 6 months.", success: false });
            }

            const normalizedStipendType = normalizeOption(stipendType, STIPEND_TYPES, "Unpaid");
            if (normalizedStipendType === null) {
                return res.status(400).json({
                    message: `Stipend type must be one of: ${STIPEND_TYPES.join(", ")}.`,
                    success: false
                });
            }

            let numericStipend = 0;
            if (normalizedStipendType === "Paid") {
                numericStipend = Number(stipend);
                if (!Number.isFinite(numericStipend) || numericStipend <= 0) {
                    return res.status(400).json({ message: "Please enter a valid fixed monthly stipend.", success: false });
                }
                numericStipend = Math.round(numericStipend);
            }

            jobPayload = {
                ...baseJob,
                description: cleanResponsibilities,
                responsibilities: cleanResponsibilities,
                jobType: normalizedInternshipType,
                experienceLevel: 0,
                salary: numericStipend * 12,
                internshipStartType: parsedStart.startType,
                internshipStartFrom: parsedStart.startFrom,
                internshipStartTo: parsedStart.startTo,
                internshipDuration: numericDuration,
                stipendType: normalizedStipendType,
                stipend: numericStipend,
            };
        } else if (normalizedOpportunityType === "Freelance") {
            const cleanScopeSource = typeof scopeOfWork === "string" && scopeOfWork.trim() ? scopeOfWork : description;
            const cleanScope = typeof cleanScopeSource === "string"
                ? cleanScopeSource.trim().slice(0, MAX_DESCRIPTION_LENGTH)
                : "";
            if (!cleanScope) {
                return res.status(400).json({ message: "Please add the scope of work.", success: false });
            }

            const cleanCategory = typeof freelanceCategory === "string" ? freelanceCategory.trim().slice(0, 100) : "";
            if (!cleanCategory) {
                return res.status(400).json({ message: "Please select or enter a freelance job category.", success: false });
            }

            const numericCompletionTime = Number(completionTime);
            if (!Number.isFinite(numericCompletionTime) || numericCompletionTime <= 0) {
                return res.status(400).json({ message: "Please enter a valid job completion time.", success: false });
            }
            const normalizedCompletionUnit = normalizeCompletionUnit(completionTimeUnit);
            if (!normalizedCompletionUnit) {
                return res.status(400).json({ message: "Completion time unit must be Hours, Days or Weeks.", success: false });
            }

            const numericBudget = Number(freelanceBudget);
            if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
                return res.status(400).json({ message: "Please enter a valid freelance job budget.", success: false });
            }
            const normalizedBudgetUnit = normalizeBudgetUnit(freelanceBudgetUnit);
            if (!normalizedBudgetUnit) {
                return res.status(400).json({ message: "Budget unit must be per Hour, Day or Week.", success: false });
            }

            const parsedStart = parseStartWindow(internshipStartType, internshipStartFrom, internshipStartTo);
            if (parsedStart.error) {
                return res.status(400).json({ message: parsedStart.error, success: false });
            }

            jobPayload = {
                ...baseJob,
                description: cleanScope,
                scopeOfWork: cleanScope,
                responsibilities: "",
                freelanceCategory: cleanCategory,
                completionTime: Math.round(numericCompletionTime * 100) / 100,
                completionTimeUnit: normalizedCompletionUnit,
                freelanceBudget: Math.round(numericBudget * 100) / 100,
                freelanceBudgetUnit: normalizedBudgetUnit,
                jobType: "Contract",
                experienceLevel: 0,
                salary: 0,
                internshipStartType: parsedStart.startType,
                internshipStartFrom: parsedStart.startFrom,
                internshipStartTo: parsedStart.startTo,
                stipend: 0,
            };
        } else {
            const cleanDescription = typeof description === "string" ? description.trim().slice(0, MAX_DESCRIPTION_LENGTH) : "";
            if (!cleanDescription) {
                return res.status(400).json({ message: "Please add the job description.", success: false });
            }
            const numericSalary = Number(salary);
            if (!Number.isFinite(numericSalary) || numericSalary < 0) {
                return res.status(400).json({ message: "Please provide a valid CTC.", success: false });
            }
            const numericExperience = Number(experience);
            if (!Number.isFinite(numericExperience) || numericExperience < 0) {
                return res.status(400).json({ message: "Please provide valid minimum experience.", success: false });
            }

            const normalizedJobType = normalizeJobType(jobType);
            if (!normalizedJobType) {
                return res.status(400).json({ message: "Please select a job type.", success: false });
            }

            jobPayload = {
                ...baseJob,
                description: cleanDescription,
                responsibilities: "",
                salary: numericSalary,
                jobType: normalizedJobType,
                experienceLevel: numericExperience,
                stipend: 0,
            };
        }

        const job = await Job.create(jobPayload);
        const successMessage = normalizedOpportunityType === "Internship"
            ? "New internship posted successfully."
            : normalizedOpportunityType === "Freelance"
                ? "New freelance job posted successfully."
                : "New job created successfully.";
        return res.status(201).json({
            message: successMessage,
            job,
            success: true
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Failed to create job.",
            success: false
        });
    }
}
const buildJobPayload = (body = {}, userId) => {
    const {
        title, description, responsibilities, requirements, skills, salary, location,
        jobType, experience, position, companyId, opportunityType, workMode,
        incentive, perks, candidatePreferences, screeningQuestions,
        internshipStartType, internshipStartFrom, internshipStartTo,
        internshipDuration, stipendType, stipend,
        freelanceCategory, scopeOfWork, completionTime, completionTimeUnit,
        freelanceBudget, freelanceBudgetUnit,
    } = body;

    const normalizedOpportunityType = normalizeOption(opportunityType, OPPORTUNITY_TYPES, "Job");
    if (normalizedOpportunityType === null) {
        return { error: `Opportunity type must be one of: ${OPPORTUNITY_TYPES.join(", ")}.` };
    }
    const normalizedWorkMode = normalizeOption(workMode, WORK_MODES, "In Office");
    if (normalizedWorkMode === null) {
        return { error: `Work mode must be one of: ${WORK_MODES.join(", ")}.` };
    }

    const cleanTitle = typeof title === "string" ? title.trim().slice(0, 150) : "";
    const cleanLocation = typeof location === "string" ? location.trim().slice(0, 150) : "";
    const skillList = toStringArray(skills !== undefined && skills !== null ? skills : requirements);
    const numericPosition = Number(position);

    if (!cleanTitle || skillList.length === 0 || !cleanLocation || !companyId) {
        return { error: "Something is missing. Please fill all required fields." };
    }
    if (!Number.isInteger(numericPosition) || numericPosition < 1) {
        return { error: "Number of openings must be at least 1." };
    }

    const parsedQuestions = parseScreeningQuestions(screeningQuestions);
    if (parsedQuestions.error) return { error: parsedQuestions.error };

    const baseJob = {
        title: cleanTitle,
        requirements: skillList,
        skills: skillList,
        incentive: typeof incentive === "string" ? incentive.trim().slice(0, 200) : "",
        perks: toStringArray(perks),
        candidatePreferences: toStringArray(candidatePreferences, { maxItems: 15, maxLength: 100 }),
        location: cleanLocation,
        opportunityType: normalizedOpportunityType,
        workMode: normalizedWorkMode,
        position: numericPosition,
        screeningQuestions: parsedQuestions.questions,
        company: companyId,
        created_by: userId,
    };

    if (normalizedOpportunityType === "Internship") {
        const cleanResponsibilitiesSource = typeof responsibilities === "string" && responsibilities.trim()
            ? responsibilities
            : description;
        const cleanResponsibilities = typeof cleanResponsibilitiesSource === "string"
            ? cleanResponsibilitiesSource.trim().slice(0, MAX_DESCRIPTION_LENGTH)
            : "";
        if (!cleanResponsibilities) {
            return { error: "Please add the intern's responsibilities." };
        }

        const normalizedInternshipType = normalizeJobType(jobType);
        if (!INTERNSHIP_JOB_TYPES.includes(normalizedInternshipType)) {
            return { error: `Internship type must be one of: ${INTERNSHIP_JOB_TYPES.join(", ")}.` };
        }

        const parsedStart = parseStartWindow(internshipStartType, internshipStartFrom, internshipStartTo);
        if (parsedStart.error) return { error: parsedStart.error };

        const numericDuration = Number(internshipDuration);
        if (!Number.isInteger(numericDuration) || numericDuration < 1 || numericDuration > 6) {
            return { error: "Internship duration must be between 1 and 6 months." };
        }

        const normalizedStipendType = normalizeOption(stipendType, STIPEND_TYPES, "Unpaid");
        if (normalizedStipendType === null) {
            return { error: `Stipend type must be one of: ${STIPEND_TYPES.join(", ")}.` };
        }

        let numericStipend = 0;
        if (normalizedStipendType === "Paid") {
            numericStipend = Number(stipend);
            if (!Number.isFinite(numericStipend) || numericStipend <= 0) {
                return { error: "Please enter a valid fixed monthly stipend." };
            }
            numericStipend = Math.round(numericStipend);
        }

        return {
            normalizedOpportunityType,
            jobPayload: {
                ...baseJob,
                description: cleanResponsibilities,
                responsibilities: cleanResponsibilities,
                jobType: normalizedInternshipType,
                experienceLevel: 0,
                salary: numericStipend * 12,
                internshipStartType: parsedStart.startType,
                internshipStartFrom: parsedStart.startFrom,
                internshipStartTo: parsedStart.startTo,
                internshipDuration: numericDuration,
                stipendType: normalizedStipendType,
                stipend: numericStipend,
            },
        };
    }

    if (normalizedOpportunityType === "Freelance") {
        const cleanScopeSource = typeof scopeOfWork === "string" && scopeOfWork.trim() ? scopeOfWork : description;
        const cleanScope = typeof cleanScopeSource === "string"
            ? cleanScopeSource.trim().slice(0, MAX_DESCRIPTION_LENGTH)
            : "";
        if (!cleanScope) return { error: "Please add the scope of work." };

        const cleanCategory = typeof freelanceCategory === "string" ? freelanceCategory.trim().slice(0, 100) : "";
        if (!cleanCategory) {
            return { error: "Please select or enter a freelance job category." };
        }

        const numericCompletionTime = Number(completionTime);
        if (!Number.isFinite(numericCompletionTime) || numericCompletionTime <= 0) {
            return { error: "Please enter a valid job completion time." };
        }
        const normalizedCompletionUnit = normalizeCompletionUnit(completionTimeUnit);
        if (!normalizedCompletionUnit) {
            return { error: "Completion time unit must be Hours, Days or Weeks." };
        }

        const numericBudget = Number(freelanceBudget);
        if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
            return { error: "Please enter a valid freelance job budget." };
        }
        const normalizedBudgetUnit = normalizeBudgetUnit(freelanceBudgetUnit);
        if (!normalizedBudgetUnit) {
            return { error: "Budget unit must be per Hour, Day or Week." };
        }

        const parsedStart = parseStartWindow(internshipStartType, internshipStartFrom, internshipStartTo);
        if (parsedStart.error) return { error: parsedStart.error };

        return {
            normalizedOpportunityType,
            jobPayload: {
                ...baseJob,
                description: cleanScope,
                scopeOfWork: cleanScope,
                responsibilities: "",
                freelanceCategory: cleanCategory,
                completionTime: Math.round(numericCompletionTime * 100) / 100,
                completionTimeUnit: normalizedCompletionUnit,
                freelanceBudget: Math.round(numericBudget * 100) / 100,
                freelanceBudgetUnit: normalizedBudgetUnit,
                jobType: "Contract",
                experienceLevel: 0,
                salary: 0,
                internshipStartType: parsedStart.startType,
                internshipStartFrom: parsedStart.startFrom,
                internshipStartTo: parsedStart.startTo,
                stipend: 0,
            },
        };
    }

    const cleanDescription = typeof description === "string" ? description.trim().slice(0, MAX_DESCRIPTION_LENGTH) : "";
    if (!cleanDescription) return { error: "Please add the job description." };

    const numericSalary = Number(salary);
    if (!Number.isFinite(numericSalary) || numericSalary < 0) {
        return { error: "Please provide a valid CTC." };
    }
    const numericExperience = Number(experience);
    if (!Number.isFinite(numericExperience) || numericExperience < 0) {
        return { error: "Please provide valid minimum experience." };
    }
    const normalizedJobType = normalizeJobType(jobType);
    if (!normalizedJobType) return { error: "Please select a job type." };

    return {
        normalizedOpportunityType,
        jobPayload: {
            ...baseJob,
            description: cleanDescription,
            responsibilities: "",
            salary: numericSalary,
            jobType: normalizedJobType,
            experienceLevel: numericExperience,
            stipend: 0,
        },
    };
};

export const updateJob = async (req, res) => {
    try {
        const job = await Job.findOne({ _id: req.params.id, created_by: req.id });
        if (!job) {
            return res.status(404).json({
                message: "Job not found.",
                success: false,
            });
        }

        const built = buildJobPayload(req.body || {}, req.id);
        if (built.error) {
            return res.status(400).json({
                message: built.error,
                success: false,
            });
        }

        Object.assign(job, built.jobPayload);
        await job.save();

        return res.status(200).json({
            message: "Job updated successfully.",
            success: true,
            job,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Failed to update job.",
            success: false,
        });
    }
};

export const closeJob = async (req, res) => {
    try {
        const job = await Job.findOne({ _id: req.params.id, created_by: req.id });
        if (!job) {
            return res.status(404).json({
                message: "Job not found.",
                success: false,
            });
        }
        if (job.isClosed) {
            return res.status(400).json({
                message: "This job is already closed.",
                success: false,
            });
        }

        job.isClosed = true;
        job.closedAt = new Date();
        await job.save();

        return res.status(200).json({
            message: "Job closed successfully.",
            success: true,
            job,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Failed to close job.",
            success: false,
        });
    }
};

/* ------------------------------- helpers -------------------------------- */

const JOBS_PAGE_SIZE = 9;
const INR_PER_LAKH = 100000;

const escapeRegex = (value = "") =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPositiveInteger = (value, fallback) => {
    if (value === undefined || value === null || value === "" || typeof value === "object") return fallback;
    const parsed = Number(value);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const MAX_FILTER_SELECTIONS = 5;
const MAX_FILTER_TEXT_LENGTH = 200;
const MAX_EXPERIENCE_YEARS = 100;
const MAX_SALARY_LAKH = 10;

const asTrimmedString = (value = "") =>
    typeof value === "string" ? value.trim().slice(0, MAX_FILTER_TEXT_LENGTH) : "";

const asTrimmedStringArray = (value = "") => {
    const values = Array.isArray(value) ? value : [value];
    const seen = new Set();
    const output = [];

    for (const item of values) {
        if (typeof item !== "string") continue;
        const cleaned = item.trim().slice(0, MAX_FILTER_TEXT_LENGTH);
        if (!cleaned) continue;

        const key = cleaned.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        output.push(cleaned);

        if (output.length >= MAX_FILTER_SELECTIONS) break;
    }

    return output;
};

const toFiniteNumber = (value) => {
    if (value === undefined || value === null || value === "" || typeof value === "object") return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

const parseExperienceKeyword = (value = "") => {
    if (typeof value !== "string") return null;
    const normalized = value.trim().toLowerCase();
    if (!normalized) return null;

    if (/\b(?:fresher|freshers|no experience|entry.level)\b/.test(normalized)) return 0;
    if (/^\d+$/.test(normalized)) return Number(normalized);

    const patterns = [
        /\b(\d+)\s*\+?\s*(?:years?|yrs?|experience|exp)\b/,
        /\b(?:experience|exp|years?|yrs?|experiencelevel)\s*[:\-]?\s*(\d+)\b/,
    ];

    for (const pattern of patterns) {
        const match = normalized.match(pattern);
        if (match) return Number(match[1]);
    }

    return null;
};

const buildJobQuery = (filters = {}) => {
    /* Backwards compatibility for callers that pass a keyword string. */
    const queryFilters = typeof filters === "string"
        ? { keyword: filters }
        : (filters || {});
    const query = { isClosed: { $ne: true } };
    const conditions = [];

    /* Profile / keyword search: one OR group per selected profile. */
    const profileSource =
        queryFilters.profile ??
        queryFilters.keyword ??
        queryFilters.search ??
        queryFilters.title ??
        "";
    const profiles = asTrimmedStringArray(profileSource);
    const searchableFields = ["title", "description", "requirements", "skills", "location", "jobType", "freelanceCategory"];

    const profileConditions = profiles.map((profile) => {
        const profileWords = profile.split(/\s+/).filter(Boolean);
        const wordConditions = profileWords.map((word) => {
            const wordRegex = { $regex: escapeRegex(word), $options: "i" };
            return {
                $or: searchableFields.map((field) => ({ [field]: wordRegex })),
            };
        });

        return wordConditions.length === 1 ? wordConditions[0] : { $and: wordConditions };
    });

    /* Also let keyword searches match numeric / natural-language experience. */
    const rawKeyword = Array.isArray(profileSource) ? "" : asTrimmedString(profileSource || "");
    const keywordExperience = parseExperienceKeyword(rawKeyword);
    if (keywordExperience !== null && keywordExperience >= 0 && keywordExperience <= MAX_EXPERIENCE_YEARS) {
        profileConditions.push({ experienceLevel: keywordExperience });
    }

    if (profileConditions.length > 0) {
        conditions.push({ $or: profileConditions });
    }

    /* Location: any selected location matches. */
    const locations = asTrimmedStringArray(queryFilters.location);
    const locationConditions = locations.map((location) => ({
        location: { $regex: escapeRegex(location), $options: "i" },
    }));

    if (locationConditions.length > 0) {
        conditions.push({ $or: locationConditions });
    }

    if (conditions.length > 0) query.$and = conditions;

    /* Type of job: Full Time, Part Time, Work From Home, etc. */
    const jobType = asTrimmedString(queryFilters.jobType || queryFilters.type || queryFilters.job_type);
    if (jobType) {
        query.jobType = { $regex: escapeRegex(jobType), $options: "i" };
    }

    /*
     * Salary is stored in INR. `salary` receives a salary ceiling in lakh.
     * 0 / omitted means no filter; values below 10 return jobs at or below
     * the selected salary; 10 returns jobs paying 1,000,000 INR or more.
     */
    const requestedSalaryInLakh = toFiniteNumber(queryFilters.salary ?? 0);
    if (requestedSalaryInLakh !== null && requestedSalaryInLakh > 0 && Number.isInteger(requestedSalaryInLakh)) {
        const salaryInLakh = Math.min(requestedSalaryInLakh, MAX_SALARY_LAKH);
        query.salary = salaryInLakh >= MAX_SALARY_LAKH
            ? { $gte: salaryInLakh * INR_PER_LAKH }
            : { $lte: salaryInLakh * INR_PER_LAKH };
    }

    /* Minimum years of experience. */
    const experienceRaw =
        queryFilters.experience ??
        queryFilters.experienceLevel ??
        queryFilters.minExperience;
    const experience = toFiniteNumber(experienceRaw);
    if (
        experienceRaw !== undefined &&
        experienceRaw !== null &&
        experienceRaw !== "" &&
        experience !== null &&
        Number.isInteger(experience) &&
        experience >= 0
    ) {
        query.experienceLevel = { $gte: Math.min(experience, MAX_EXPERIENCE_YEARS) };
    }

    return query;
};

/* ------------------------------- student -------------------------------- */

export const getAllJobs = async (req, res) => {
    try {
        const query = buildJobQuery(req.query);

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
        const requestedLimit = toPositiveInteger(req.query.limit, JOBS_PAGE_SIZE);
        const limit = Math.min(requestedLimit, JOBS_PAGE_SIZE);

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

/* Autocomplete suggestions for Jobs filters. Returns at most 5 unique values. */
export const getFilterSuggestions = async (req, res) => {
    try {
        const requestedField = asTrimmedString(req.query.field || "profile").toLowerCase();
        if (requestedField !== "profile" && requestedField !== "location") {
            return res.status(400).json({ success: false, message: "Invalid suggestion field." });
        }

        const fieldName = requestedField === "location" ? "location" : "title";
        const keyword = asTrimmedString(req.query.query || req.query.q || req.query.search || "");
        const limit = Math.min(toPositiveInteger(req.query.limit, 5), 5);

        const match = keyword
            ? { [fieldName]: { $regex: escapeRegex(keyword), $options: "i" } }
            : {};

        const values = await Job.distinct(fieldName, match);
        const seen = new Set();
        const suggestions = [];

        for (const value of values) {
            if (typeof value !== "string") continue;
            const suggestion = value.trim();
            if (!suggestion) continue;

            const key = suggestion.toLowerCase();
            if (seen.has(key)) continue;
            seen.add(key);
            suggestions.push(suggestion);
        }

        suggestions.sort((a, b) => a.localeCompare(b));

        return res.status(200).json({
            success: true,
            suggestions: suggestions.slice(0, limit),
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch suggestions.",
        });
    }
}

// student
export const getJobById = async (req, res) => {
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId).populate({
            path:"applications"
        }).populate({
            path:"company"
        });
        if (!job) {
            return res.status(404).json({
                message: "Jobs not found.",
                success: false
            })
        };

        // Track a view so employer dashboard "Job Statistics" can chart views over time.
        // Each viewer is counted only once per job; employers viewing their own job
        // do not inflate candidate views. Tracking failures never break the response.
        const isOwner = req.id && String(job.created_by) === String(req.id);
        if (!isOwner) {
            const fallbackIp = req.ip
                || req.socket?.remoteAddress
                || req.headers?.['x-forwarded-for']
                || 'unknown';
            const viewerKey = req.id ? `user:${req.id}` : `guest:${String(fallbackIp).split(',')[0].trim()}`;

            JobView.findOneAndUpdate(
                { job: job._id, viewerKey },
                {
                    $setOnInsert: {
                        job: job._id,
                        viewer: req.id || null,
                        viewerKey,
                    },
                },
                { upsert: true, new: true, setDefaultsOnInsert: true }
            ).catch((viewError) => {
                console.log("Failed to record job view:", viewError?.message || viewError);
            });
        }

        return res.status(200).json({ job, success: true });
    } catch (error) {
        console.log(error);
    }
}
// admin kitne job create kra hai abhi tk
const ADMIN_JOBS_PAGE_SIZE = 8;
const ADMIN_JOBS_MAX_PAGE_SIZE = 50;
const MIN_ADMIN_SEARCH_CHARS = 3;
const MAX_ADMIN_SEARCH_WORDS = 8;

const splitAdminSearchWords = (value = '') => value
    .split(/[\s,]+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}+#.]+|[^\p{L}\p{N}+#.]+$/gu, ''))
    .filter(Boolean);

const buildAdminJobsFilter = async (adminId, { search = '', type = '' } = {}) => {
    const baseQuery = { created_by: adminId };
    let matchedType = '';

    const rawType = typeof type === 'string' ? type.trim() : '';
    if (rawType && rawType.toLowerCase() !== 'all') {
        const foundType = OPPORTUNITY_TYPES.find((option) => option.toLowerCase() === rawType.toLowerCase());
        if (!foundType) {
            return { error: `Type must be one of: All, ${OPPORTUNITY_TYPES.join(', ')}.` };
        }
        matchedType = foundType;
    }

    const trimmedSearch = typeof search === 'string' ? search.trim().slice(0, 200) : '';
    const words = splitAdminSearchWords(trimmedSearch).slice(0, MAX_ADMIN_SEARCH_WORDS);

    if (words.length === 0) {
        const query = { ...baseQuery };
        if (matchedType) query.opportunityType = matchedType;
        return { query, fallbackQuery: null };
    }

    const wordConditions = await Promise.all(words.map(async (word) => {
        const regex = { $regex: escapeRegex(word), $options: 'i' };
        const matchingCompanies = await Company.find({ name: regex }).select('_id').lean();
        const companyIds = matchingCompanies.map((company) => company._id);

        const fields = [
            { title: regex },
            { location: regex },
            { jobType: regex },
            { workMode: regex },
            { opportunityType: regex },
            { skills: regex },
            { requirements: regex },
            { freelanceCategory: regex },
            { description: regex },
        ];
        if (companyIds.length > 0) fields.push({ company: { $in: companyIds } });

        return { $or: fields };
    }));

    const query = {
        ...baseQuery,
        $and: wordConditions,
    };
    if (matchedType) query.opportunityType = matchedType;

    // If every word together matches nothing, fall back to matching any word
    // so partial / descriptive searches still return relevant jobs.
    let fallbackQuery = null;
    if (words.length > 1) {
        fallbackQuery = {
            ...baseQuery,
            $or: wordConditions,
        };
        if (matchedType) fallbackQuery.opportunityType = matchedType;
    }

    return { query, fallbackQuery };
};

export const getAdminJobs = async (req, res) => {
    try {
        const adminId = req.id;
        const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim() : '';

        if (rawSearch && rawSearch.length < MIN_ADMIN_SEARCH_CHARS) {
            return res.status(400).json({
                message: `Please type at least ${MIN_ADMIN_SEARCH_CHARS} characters to search.`,
                success: false,
            });
        }

        const typeFilter = typeof req.query.type === 'string'
            ? req.query.type
            : (typeof req.query.opportunityType === 'string' ? req.query.opportunityType : '');

        const { query: primaryQuery, fallbackQuery, error: filterError } = await buildAdminJobsFilter(adminId, {
            search: rawSearch,
            type: typeFilter,
        });
        if (filterError) {
            return res.status(400).json({ message: filterError, success: false });
        }

        let query = primaryQuery;
        if (fallbackQuery) {
            const primaryMatches = await Job.countDocuments(primaryQuery);
            if (primaryMatches === 0) query = fallbackQuery;
        }

        const paginationRequested =
            req.query.page !== undefined ||
            req.query.limit !== undefined ||
            req.query.paginated === 'true';

        // Backwards-compatible mode: dashboard/other callers still get all jobs.
        if (!paginationRequested) {
            const jobs = await Job.find(query).populate({
                path: 'company',
            }).sort({ createdAt: -1 });

            return res.status(200).json({
                jobs,
                success: true,
            });
        }

        const requestedPage = toPositiveInteger(req.query.page, 1);
        const requestedLimit = toPositiveInteger(req.query.limit, ADMIN_JOBS_PAGE_SIZE);
        const limit = Math.min(requestedLimit, ADMIN_JOBS_MAX_PAGE_SIZE);

        const [totalJobs, jobs, allEmployerJobs, jobsWithApplicants] = await Promise.all([
            Job.countDocuments(query),
            Job.find(query).populate({
                path: 'company',
            }).sort({ createdAt: -1 }).skip((requestedPage - 1) * limit).limit(limit),
            Job.find({ created_by: adminId }).select('applications').lean(),
            Job.countDocuments({ created_by: adminId, 'applications.0': { $exists: true } }),
        ]);

        const totalPages = Math.max(1, Math.ceil(totalJobs / limit));
        const currentPage = Math.min(requestedPage, totalPages);

        let pageJobs = jobs;
        if (currentPage !== requestedPage) {
            pageJobs = await Job.find(query).populate({
                path: 'company',
            }).sort({ createdAt: -1 }).skip((currentPage - 1) * limit).limit(limit);
        }

        const totalAllJobs = allEmployerJobs.length;
        const totalApplicants = allEmployerJobs.reduce(
            (total, job) => total + (Array.isArray(job.applications) ? job.applications.length : 0),
            0,
        );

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
            jobs: pageJobs || [],
            success: true,
            pagination,
            summary: {
                totalJobs: totalAllJobs,
                totalApplicants,
                jobsWithApplicants,
            },
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: "Failed to fetch employer jobs.",
            success: false,
        });
    }
};
