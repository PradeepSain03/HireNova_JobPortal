import {
    Job,
    OPPORTUNITY_TYPES,
    WORK_MODES,
    MAX_SCREENING_QUESTIONS,
    DEFAULT_SCREENING_QUESTION,
} from "../models/job.model.js";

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

// admin post krega job
export const postJob = async (req, res) => {
    try {
        const {
            title, description, requirements, skills, salary, location, jobType,
            experience, position, companyId, opportunityType, workMode,
            incentive, perks, candidatePreferences, screeningQuestions,
        } = req.body;
        const userId = req.id;

        const cleanTitle = typeof title === "string" ? title.trim().slice(0, 150) : "";
        const cleanDescription = typeof description === "string" ? description.trim().slice(0, MAX_DESCRIPTION_LENGTH) : "";
        const cleanLocation = typeof location === "string" ? location.trim().slice(0, 150) : "";
        const cleanJobType = typeof jobType === "string" ? jobType.trim().slice(0, 100) : "";
        const skillList = toStringArray(skills !== undefined && skills !== null ? skills : requirements);
        const normalizedOpportunityType = normalizeOption(opportunityType, OPPORTUNITY_TYPES, "Job");
        const normalizedWorkMode = normalizeOption(workMode, WORK_MODES, "In Office");
        const numericSalary = Number(salary);
        const numericExperience = Number(experience);
        const numericPosition = Number(position);

        if (!cleanTitle || !cleanDescription || skillList.length === 0 || !cleanLocation || !cleanJobType || !companyId) {
            return res.status(400).json({
                message: "Something is missing. Please fill all required fields.",
                success: false
            });
        }
        if (normalizedOpportunityType === null) {
            return res.status(400).json({
                message: `Opportunity type must be one of: ${OPPORTUNITY_TYPES.join(", ")}.`,
                success: false
            });
        }
        if (normalizedWorkMode === null) {
            return res.status(400).json({
                message: `Work mode must be one of: ${WORK_MODES.join(", ")}.`,
                success: false
            });
        }
        if (!Number.isFinite(numericSalary) || numericSalary < 0) {
            return res.status(400).json({ message: "Please provide a valid CTC.", success: false });
        }
        if (!Number.isFinite(numericExperience) || numericExperience < 0) {
            return res.status(400).json({ message: "Please provide valid minimum experience.", success: false });
        }
        if (!Number.isInteger(numericPosition) || numericPosition < 1) {
            return res.status(400).json({ message: "Number of openings must be at least 1.", success: false });
        }

        const parsedQuestions = parseScreeningQuestions(screeningQuestions);
        if (parsedQuestions.error) {
            return res.status(400).json({ message: parsedQuestions.error, success: false });
        }

        const job = await Job.create({
            title: cleanTitle,
            description: cleanDescription,
            requirements: skillList,
            skills: skillList,
            salary: numericSalary,
            incentive: typeof incentive === "string" ? incentive.trim().slice(0, 200) : "",
            perks: toStringArray(perks),
            candidatePreferences: toStringArray(candidatePreferences, { maxItems: 15, maxLength: 100 }),
            location: cleanLocation,
            jobType: cleanJobType,
            opportunityType: normalizedOpportunityType,
            workMode: normalizedWorkMode,
            experienceLevel: numericExperience,
            position: numericPosition,
            screeningQuestions: parsedQuestions.questions,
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
        return res.status(500).json({
            message: "Failed to create job.",
            success: false
        });
    }
}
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
    const query = {};
    const conditions = [];

    /* Profile / keyword search: one OR group per selected profile. */
    const profileSource =
        queryFilters.profile ??
        queryFilters.keyword ??
        queryFilters.search ??
        queryFilters.title ??
        "";
    const profiles = asTrimmedStringArray(profileSource);
    const searchableFields = ["title", "description", "requirements", "location", "jobType"];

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
            path: 'company',
        }).sort({ createdAt: -1 });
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
