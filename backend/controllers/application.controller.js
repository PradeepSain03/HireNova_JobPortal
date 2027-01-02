import { Application } from "../models/application.model.js";
import { Job } from "../models/job.model.js";
import { JobView } from "../models/jobView.model.js";
import { TalentBookmark } from "../models/talentBookmark.model.js";
import { User } from "../models/user.model.js";
import { getProfileCompletion, getProfileResumes } from "../utils/profileCompletion.js";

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

        // The candidate selects exactly one resume for this application.
        const availableResumes = getProfileResumes(user);
        if (availableResumes.length === 0) {
            return res.status(400).json({
                message: "Please upload a resume before applying for jobs.",
                success: false,
            });
        }

        const rawResume = req.body?.resume;
        const requestedResumeUrl = typeof rawResume === "string"
            ? rawResume.trim()
            : (rawResume && typeof rawResume === "object"
                ? String(rawResume.url || rawResume.resumeUrl || "").trim()
                : "");
        const selectedResume = requestedResumeUrl
            ? availableResumes.find((resume) => String(resume?.url || "").trim() === requestedResumeUrl)
            : availableResumes[0];

        if (!selectedResume?.url) {
            return res.status(400).json({
                message: "Selected resume not found in your profile. Please choose a valid resume.",
                success: false,
            });
        }

        const selectedResumeSnapshot = {
            url: String(selectedResume.url).trim(),
            originalName: String(selectedResume.originalName || selectedResume.name || "Resume").trim().slice(0, 255) || "Resume",
            size: Number.isFinite(Number(selectedResume.size)) ? Number(selectedResume.size) : 0,
            mimeType: typeof selectedResume.mimeType === "string" ? selectedResume.mimeType : "",
        };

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
            resume: selectedResumeSnapshot,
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
const APPLIED_JOBS_DEFAULT_LIMIT = 6;
const APPLIED_JOBS_MAX_LIMIT = 50;
const APPLIED_JOBS_STATUS_FILTERS = [
    'all', 'pending', 'viewed', 'reviewed', 'shortlisted', 'interview', 'accepted', 'rejected', 'blocked',
];
const APPLIED_JOBS_SORT_OPTIONS = [
    'newest', 'oldest', 'job_az', 'job_za', 'company_az', 'company_za',
];

// Candidate-facing status. Internal recruiter state (e.g. bookmarks) is never exposed.
const getUserApplicationStatus = (application) => {
    const status = String(application?.status || 'pending').trim().toLowerCase();
    if (status === 'blocked' || status === 'rejected') return 'rejected';
    if (status === 'accepted') return 'accepted';

    const interviewStatus = getInterviewDisplayStatus(application?.interview);
    if (application?.interview?.scheduledAt && ['scheduled', 'completed'].includes(interviewStatus)) {
        return 'interview';
    }

    if (status === 'shortlisted') return 'shortlisted';
    if (status === 'reviewed') return 'reviewed';
    if (status === 'viewed') return 'viewed';
    return 'pending';
};

export const getAppliedJobs = async (req, res) => {
    try {
        const userId = req.id;
        const rawSearch = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 200) : '';
        const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'all';
        const rawSort = typeof req.query.sort === 'string' ? req.query.sort.trim().toLowerCase() : 'newest';
        const statusFilter = APPLIED_JOBS_STATUS_FILTERS.includes(rawStatus) ? rawStatus : 'all';
        const sortBy = APPLIED_JOBS_SORT_OPTIONS.includes(rawSort) ? rawSort : 'newest';

        const parsePositiveInt = (value, fallback) => {
            const parsed = Number.parseInt(String(value ?? ''), 10);
            return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
        };
        const requestedPage = parsePositiveInt(req.query.page, 1);
        const limit = Math.min(
            parsePositiveInt(req.query.limit, APPLIED_JOBS_DEFAULT_LIMIT),
            APPLIED_JOBS_MAX_LIMIT,
        );

        const [applications, candidate] = await Promise.all([
            Application.find({ applicant: userId })
                .sort({ createdAt: -1 })
                .populate({
                    path: 'job',
                    select: 'title description requirements skills responsibilities internshipStartType internshipStartFrom internshipStartTo internshipDuration stipendType stipend freelanceCategory scopeOfWork completionTime completionTimeUnit freelanceBudget freelanceBudgetUnit salary incentive perks candidatePreferences experienceLevel position location jobType workMode opportunityType screeningQuestions isClosed closedAt createdAt company',
                    populate: {
                        path: 'company',
                        select: 'name description logo location website industry employeeCount',
                    },
                })
                .lean(),
            User.findById(userId).select('-password').lean(),
        ]);

        // Build a safe, candidate-facing shape. Employer bookmarks are never queried or exposed here.
        const normalizedApplications = applications.map((application) => {
            const interview = application?.interview?.scheduledAt
                ? {
                    ...application.interview,
                    status: getInterviewDisplayStatus(application.interview),
                }
                : null;
            const job = application.job && typeof application.job === 'object'
                ? {
                    _id: application.job._id,
                    title: application.job.title || 'Job',
                    location: application.job.location || '',
                    jobType: application.job.jobType || '',
                    workMode: application.job.workMode || '',
                    opportunityType: application.job.opportunityType || 'Job',
                    salary: application.job.salary,
                    description: application.job.description || '',
                    requirements: Array.isArray(application.job.requirements) ? application.job.requirements : [],
                    skills: Array.isArray(application.job.skills) ? application.job.skills : [],
                    responsibilities: application.job.responsibilities || '',
                    internshipStartType: application.job.internshipStartType || 'Immediately',
                    internshipStartFrom: application.job.internshipStartFrom || null,
                    internshipStartTo: application.job.internshipStartTo || null,
                    internshipDuration: application.job.internshipDuration ?? null,
                    stipendType: application.job.stipendType || '',
                    stipend: application.job.stipend ?? 0,
                    freelanceCategory: application.job.freelanceCategory || '',
                    scopeOfWork: application.job.scopeOfWork || '',
                    completionTime: application.job.completionTime ?? null,
                    completionTimeUnit: application.job.completionTimeUnit || '',
                    freelanceBudget: application.job.freelanceBudget ?? 0,
                    freelanceBudgetUnit: application.job.freelanceBudgetUnit || '',
                    experienceLevel: application.job.experienceLevel ?? null,
                    position: application.job.position ?? null,
                    perks: Array.isArray(application.job.perks) ? application.job.perks : [],
                    candidatePreferences: Array.isArray(application.job.candidatePreferences)
                        ? application.job.candidatePreferences
                        : [],
                    incentive: application.job.incentive || '',
                    screeningQuestions: Array.isArray(application.job.screeningQuestions)
                        ? application.job.screeningQuestions
                        : [],
                    isClosed: Boolean(application.job.isClosed),
                    closedAt: application.job.closedAt || null,
                    createdAt: application.job.createdAt,
                    company: application.job.company && typeof application.job.company === 'object'
                        ? {
                            _id: application.job.company._id,
                            name: application.job.company.name || 'Company',
                            description: application.job.company.description || '',
                            logo: application.job.company.logo || '',
                            location: application.job.company.location || '',
                            website: application.job.company.website || '',
                            industry: Array.isArray(application.job.company.industry)
                                ? application.job.company.industry
                                : [],
                            employeeCount: application.job.company.employeeCount || '',
                        }
                        : null,
                }
                : null;

            return {
                _id: application._id,
                status: application.status || 'pending',
                currentStatus: getUserApplicationStatus(application),
                createdAt: application.createdAt,
                updatedAt: application.updatedAt,
                viewedAt: application.viewedAt || null,
                reviewedAt: application.reviewedAt || null,
                resume: normalizeResumeSnapshot(application.resume),
                screeningAnswers: Array.isArray(application.screeningAnswers) ? application.screeningAnswers : [],
                interview,
                job,
            };
        });

        const searchWords = rawSearch.toLowerCase().split(/\s+/).filter(Boolean);
        const filteredApplications = normalizedApplications.filter((application) => {
            if (statusFilter !== 'all' && application.currentStatus !== statusFilter) return false;
            if (searchWords.length === 0) return true;

            const searchableText = [
                application.job?.title,
                application.job?.company?.name,
                application.job?.location,
                application.job?.jobType,
                application.job?.workMode,
                application.job?.opportunityType,
            ].map((value) => String(value || '').toLowerCase()).join(' ');

            return searchWords.every((word) => searchableText.includes(word));
        });

        const compareText = (first, second) => String(first || '').localeCompare(
            String(second || ''),
            undefined,
            { sensitivity: 'base' },
        );
        const getTimestamp = (value) => {
            const timestamp = new Date(value || 0).getTime();
            return Number.isNaN(timestamp) ? 0 : timestamp;
        };

        filteredApplications.sort((first, second) => {
            if (sortBy === 'oldest') {
                return getTimestamp(first.createdAt) - getTimestamp(second.createdAt);
            }
            if (sortBy === 'job_az') {
                return compareText(first.job?.title, second.job?.title)
                    || getTimestamp(second.createdAt) - getTimestamp(first.createdAt);
            }
            if (sortBy === 'job_za') {
                return compareText(second.job?.title, first.job?.title)
                    || getTimestamp(second.createdAt) - getTimestamp(first.createdAt);
            }
            if (sortBy === 'company_az') {
                return compareText(first.job?.company?.name, second.job?.company?.name)
                    || getTimestamp(second.createdAt) - getTimestamp(first.createdAt);
            }
            if (sortBy === 'company_za') {
                return compareText(second.job?.company?.name, first.job?.company?.name)
                    || getTimestamp(second.createdAt) - getTimestamp(first.createdAt);
            }
            return getTimestamp(second.createdAt) - getTimestamp(first.createdAt);
        });

        const totalApplications = filteredApplications.length;
        const totalPages = Math.max(1, Math.ceil(totalApplications / limit));
        const currentPage = Math.min(requestedPage, totalPages);
        const startIndex = (currentPage - 1) * limit;
        const paginatedApplications = filteredApplications.slice(startIndex, startIndex + limit);

        return res.status(200).json({
            success: true,
            application: paginatedApplications,
            applications: paginatedApplications,
            candidate: candidate
                ? {
                    _id: candidate._id,
                    fullname: candidate.fullname || '',
                    lastName: candidate.lastName || '',
                    email: candidate.email || '',
                    phoneNumber: candidate.phoneNumber || '',
                    profile: candidate.profile || {},
                }
                : null,
            pagination: {
                totalApplications,
                totalPages,
                currentPage,
                page: currentPage,
                limit,
                hasNextPage: currentPage < totalPages,
                hasPreviousPage: currentPage > 1,
            },
            filters: {
                search: rawSearch,
                status: statusFilter,
                sort: sortBy,
            },
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to load your applications.',
            success: false,
        });
    }
};
const normalizeResumeSnapshot = (resume) => {
    if (!resume || !resume.url) return null;
    return {
        url: String(resume.url).trim(),
        originalName: String(resume.originalName || resume.name || 'Resume').trim() || 'Resume',
        size: Number.isFinite(Number(resume.size)) ? Number(resume.size) : 0,
        mimeType: typeof resume.mimeType === 'string' ? resume.mimeType : '',
    };
};

const getSelectedResumeForApplication = (application, applicant) => {
    const snapshot = normalizeResumeSnapshot(application?.resume);
    if (snapshot) return snapshot;

    // Backward compatibility for applications created before resume snapshots.
    const profile = applicant?.profile || {};
    const savedResumes = Array.isArray(profile.resumes) ? profile.resumes : [];
    const firstSaved = savedResumes.find((resume) => resume?.url);
    if (firstSaved) return normalizeResumeSnapshot(firstSaved);
    if (profile.resume) {
        return normalizeResumeSnapshot({
            url: profile.resume,
            originalName: profile.resumeOriginalName || 'Resume',
        });
    }
    return null;
};

const sanitizeRecruiterApplicant = (applicant, selectedResume) => {
    if (!applicant || typeof applicant !== 'object') return applicant;
    const profile = applicant.profile && typeof applicant.profile === 'object'
        ? { ...applicant.profile }
        : {};
    profile.resumes = selectedResume ? [selectedResume] : [];
    profile.resume = selectedResume?.url || '';
    profile.resumeOriginalName = selectedResume?.originalName || '';
    return { ...applicant, profile };
};

const sanitizeRecruiterApplication = (application) => {
    if (!application || typeof application !== 'object') return application;
    const applicant = application.applicant && typeof application.applicant === 'object'
        ? application.applicant
        : null;
    const selectedResume = getSelectedResumeForApplication(application, applicant);
    const sanitized = { ...application, resume: selectedResume };
    if (applicant) sanitized.applicant = sanitizeRecruiterApplicant(applicant, selectedResume);
    return sanitized;
};

const sanitizeRecruiterBookmark = (bookmark) => {
    if (!bookmark || typeof bookmark !== 'object') return bookmark;
    const applicant = bookmark.applicant && typeof bookmark.applicant === 'object'
        ? bookmark.applicant
        : null;
    const application = bookmark.application && typeof bookmark.application === 'object'
        ? bookmark.application
        : {};
    const selectedResume = getSelectedResumeForApplication(application, applicant);
    return {
        ...bookmark,
        resume: selectedResume,
        application: bookmark.application && typeof bookmark.application === 'object'
            ? { ...bookmark.application, resume: selectedResume }
            : bookmark.application,
        applicant: sanitizeRecruiterApplicant(applicant, selectedResume),
    };
};

// admin dekhega kitna user ne apply kiya hai
export const getApplicants = async (req,res) => {
    try {
        const jobId = req.params.id;
        const job = await Job.findById(jobId).populate({
            path:'applications',
            options:{sort:{createdAt:-1}},
            populate:{
                path:'applicant',
                select:'-password'
            }
        });
        if(!job){
            return res.status(404).json({
                message:'Job not found.',
                success:false
            })
        };

        const savedBookmarks = req.id
            ? await TalentBookmark.find({ employer: req.id }).select('applicant').lean()
            : [];
        const savedApplicantIds = savedBookmarks.map((bookmark) => String(bookmark.applicant));

        // Recruiters only receive the resume selected for this application.
        const plainJob = typeof job.toObject === 'function' ? job.toObject() : job;
        const sanitizedJob = {
            ...plainJob,
            applications: Array.isArray(plainJob.applications)
                ? plainJob.applications.map((application) => sanitizeRecruiterApplication(application))
                : [],
        };

        return res.status(200).json({
            job: sanitizedJob, 
            savedApplicantIds,
            success:true,
            succees:true
        });
    } catch (error) {
        console.log(error);
    }
}

const ALLOWED_APPLICATION_STATUSES = ['pending', 'viewed', 'reviewed', 'shortlisted', 'accepted', 'rejected', 'blocked'];
const ALLOWED_INTERVIEW_MODES = ['Video Call', 'Phone Call', 'In Person'];

const getInterviewDisplayStatus = (interview) => {
    if (!interview?.scheduledAt) return null;
    const storedStatus = String(interview.status || '').trim().toLowerCase();
    if (storedStatus === 'cancelled') return 'cancelled';
    if (storedStatus === 'completed') return 'completed';
    const scheduledTime = new Date(interview.scheduledAt).getTime();
    if (!Number.isNaN(scheduledTime) && scheduledTime <= Date.now()) return 'completed';
    return 'scheduled';
};

const withInterviewStatus = (application) => {
    if (!application?.interview) return application;
    return {
        ...application,
        interview: {
            ...application.interview,
            status: getInterviewDisplayStatus(application.interview),
        },
    };
};

const isEmployerJobOwner = async (application, employerId) => {
    const job = await Job.findById(application.job).select('created_by').lean();
    return Boolean(job && String(job.created_by) === String(employerId));
};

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

        const normalizedStatus = String(status).trim().toLowerCase();
        if (!ALLOWED_APPLICATION_STATUSES.includes(normalizedStatus)) {
            return res.status(400).json({
                message: 'Invalid application status.',
                success: false
            });
        }

        // find the application by applicantion id
        const application = await Application.findOne({_id:applicationId});
        if(!application){
            return res.status(404).json({
                message:"Application not found.",
                success:false
            })
        };

        if (normalizedStatus === 'reviewed') {
            // Reviewing is a one-time action; once saved it cannot be undone.
            if (application.reviewedAt) {
                return res.status(200).json({
                    message: "Application is already marked as reviewed.",
                    success: true,
                    status: application.status,
                    reviewedAt: application.reviewedAt
                });
            }
            application.reviewedAt = new Date();
        }

        // update the status
        application.status = normalizedStatus;
        await application.save();

        return res.status(200).json({
            message:"Status updated successfully.",
            success:true,
            status: application.status,
            reviewedAt: application.reviewedAt || null
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || "Unable to update status.",
            success: false
        });
    }
}

export const markApplicationViewed = async (req, res) => {
    try {
        const applicationId = req.params.id;
        const application = await Application.findById(applicationId);
        if (!application) {
            return res.status(404).json({
                message: 'Application not found.',
                success: false
            });
        }

        if (!(await isEmployerJobOwner(application, req.id))) {
            return res.status(403).json({
                message: 'You are not allowed to view this candidate.',
                success: false
            });
        }

        // Only the first profile open of a pending application changes the status.
        if (application.status === 'pending' && !application.viewedAt) {
            application.status = 'viewed';
            application.viewedAt = new Date();
            await application.save();

            return res.status(200).json({
                message: 'Candidate marked as viewed.',
                success: true,
                updated: true,
                status: application.status,
                viewedAt: application.viewedAt
            });
        }

        return res.status(200).json({
            success: true,
            updated: false,
            status: application.status,
            viewedAt: application.viewedAt || null
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to mark candidate as viewed.',
            success: false
        });
    }
};

export const scheduleInterview = async (req, res) => {
    try {
        const applicationId = req.params.id;
        const {
            scheduledAt,
            mode,
            location,
            notes,
        } = req.body || {};

        if (!scheduledAt) {
            return res.status(400).json({
                message: 'Interview date and time is required.',
                success: false
            });
        }

        const parsedDate = new Date(scheduledAt);
        if (Number.isNaN(parsedDate.getTime())) {
            return res.status(400).json({
                message: 'Please provide a valid interview date and time.',
                success: false
            });
        }

        const normalizedMode = String(mode || '').trim();
        if (!normalizedMode || !ALLOWED_INTERVIEW_MODES.includes(normalizedMode)) {
            return res.status(400).json({
                message: 'Interview mode is required and must be a valid option.',
                success: false
            });
        }

        const normalizedLocation = String(location || '').trim();
        if (!normalizedLocation) {
            return res.status(400).json({
                message: 'Meeting link, location, or phone number is required.',
                success: false
            });
        }
        if (normalizedLocation.length > 300) {
            return res.status(400).json({
                message: 'Meeting link, location, or phone number must be 300 characters or fewer.',
                success: false
            });
        }

        const normalizedNotes = String(notes || '').trim();
        if (!normalizedNotes) {
            return res.status(400).json({
                message: 'Interview notes are required.',
                success: false
            });
        }
        if (normalizedNotes.length > 1000) {
            return res.status(400).json({
                message: 'Interview notes must be 1000 characters or fewer.',
                success: false
            });
        }

        const application = await Application.findById(applicationId);
        if (!application) {
            return res.status(404).json({
                message: 'Application not found.',
                success: false
            });
        }

        if (!(await isEmployerJobOwner(application, req.id))) {
            return res.status(403).json({
                message: 'You are not allowed to schedule interviews for this job.',
                success: false
            });
        }

        if (application.status !== 'shortlisted') {
            return res.status(400).json({
                message: 'Shortlist the candidate before scheduling an interview.',
                success: false
            });
        }

        const previousInterviewStatus = getInterviewDisplayStatus(application.interview);
        const isRescheduling = Boolean(application.interview?.scheduledAt) && previousInterviewStatus !== 'cancelled';

        application.interview = {
            scheduledAt: parsedDate,
            mode: normalizedMode,
            location: normalizedLocation,
            notes: normalizedNotes,
            status: 'scheduled',
            rescheduledAt: isRescheduling ? new Date() : null,
            cancelledAt: null
        };
        await application.save();

        return res.status(200).json({
            message: 'Interview scheduled successfully.',
            success: true,
            interview: withInterviewStatus(application.toObject()).interview
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to schedule interview.',
            success: false
        });
    }
}

export const cancelInterview = async (req, res) => {
    try {
        const applicationId = req.params.id;
        const application = await Application.findById(applicationId);
        if (!application) {
            return res.status(404).json({
                message: 'Application not found.',
                success: false
            });
        }

        if (!(await isEmployerJobOwner(application, req.id))) {
            return res.status(403).json({
                message: 'You are not allowed to cancel interviews for this job.',
                success: false
            });
        }

        if (!application.interview?.scheduledAt) {
            return res.status(400).json({
                message: 'No interview is scheduled for this application.',
                success: false
            });
        }

        const currentStatus = getInterviewDisplayStatus(application.interview);
        if (currentStatus === 'cancelled') {
            return res.status(400).json({
                message: 'This interview is already cancelled.',
                success: false
            });
        }
        if (currentStatus === 'completed') {
            return res.status(400).json({
                message: 'Completed interviews cannot be cancelled.',
                success: false
            });
        }

        application.interview.status = 'cancelled';
        application.interview.cancelledAt = new Date();
        await application.save();

        return res.status(200).json({
            message: 'Interview cancelled successfully.',
            success: true,
            interview: withInterviewStatus(application.toObject()).interview
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to cancel interview.',
            success: false
        });
    }
}

/* --------------------------- employer dashboard --------------------------- */

const INTERVIEW_CANDIDATE_POPULATE = [
    {
        path: 'applicant',
        select: '-password',
    },
    {
        path: 'job',
        select: 'title location',
    },
];

const getEmployerJobIds = async (employerId) => {
    const jobs = await Job.find({ created_by: employerId }).select('_id title location isClosed').lean();
    return {
        jobs,
        jobIds: jobs.map((job) => job._id),
    };
};

export const getEmployerDashboard = async (req, res) => {
    try {
        const employerId = req.id;
        const { jobs, jobIds } = await getEmployerJobIds(employerId);

        const activeJobs = jobs.filter((job) => !job.isClosed).length;

        if (jobIds.length === 0) {
            return res.status(200).json({
                success: true,
                stats: {
                    activeJobs,
                    totalCandidates: 0,
                    selected: 0,
                    hired: 0,
                },
                totalInterviews: 0,
                interviewCandidates: [],
            });
        }

        const interviewQuery = {
            job: { $in: jobIds },
            'interview.scheduledAt': { $ne: null },
            'interview.status': { $ne: 'cancelled' },
        };

        const [totalCandidates, selected, hired, totalInterviews, interviewCandidates] = await Promise.all([
            Application.countDocuments({ job: { $in: jobIds } }),
            // Selected includes candidates who are shortlisted or already hired.
            Application.countDocuments({ job: { $in: jobIds }, status: { $in: ['shortlisted', 'accepted'] } }),
            Application.countDocuments({ job: { $in: jobIds }, status: 'accepted' }),
            Application.countDocuments(interviewQuery),
            Application.find(interviewQuery)
                .sort({ 'interview.scheduledAt': 1 })
                .limit(5)
                .populate(INTERVIEW_CANDIDATE_POPULATE)
                .lean(),
        ]);

        return res.status(200).json({
            success: true,
            stats: {
                activeJobs,
                totalCandidates,
                selected,
                hired,
            },
            totalInterviews,
            interviewCandidates: interviewCandidates
                .map(withInterviewStatus)
                .map(sanitizeRecruiterApplication),
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to load employer dashboard.',
            success: false,
        });
    }
};

const STATISTICS_RANGES = ['week', 'month', 'year'];

const startOfLocalDay = (date) => {
    const value = new Date(date);
    value.setHours(0, 0, 0, 0);
    return value;
};

const addDays = (date, days) => {
    const value = new Date(date);
    value.setDate(value.getDate() + days);
    return value;
};

const buildStatisticsBuckets = (range) => {
    const today = startOfLocalDay(new Date());
    const buckets = [];

    if (range === 'month') {
        // Last 4 weeks, oldest first.
        for (let index = 3; index >= 0; index -= 1) {
            const start = addDays(today, -(index * 7 + 6));
            const end = addDays(start, 7);
            buckets.push({
                label: start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                start,
                end,
                jobViews: 0,
                jobApplied: 0,
            });
        }
        return buckets;
    }

    if (range === 'year') {
        // Last 12 months, oldest first.
        for (let index = 11; index >= 0; index -= 1) {
            const start = new Date(today.getFullYear(), today.getMonth() - index, 1);
            const end = new Date(today.getFullYear(), today.getMonth() - index + 1, 1);
            buckets.push({
                label: start.toLocaleDateString('en-US', { month: 'short' }),
                start,
                end,
                jobViews: 0,
                jobApplied: 0,
            });
        }
        return buckets;
    }

    // Default 'week': last 7 days, oldest first.
    for (let index = 6; index >= 0; index -= 1) {
        const start = addDays(today, -index);
        const end = addDays(start, 1);
        buckets.push({
            label: start.toLocaleDateString('en-US', { weekday: 'short' }),
            start,
            end,
            jobViews: 0,
            jobApplied: 0,
        });
    }
    return buckets;
};

const findBucket = (buckets, dateValue) => {
    const timestamp = new Date(dateValue).getTime();
    if (Number.isNaN(timestamp)) return null;
    return buckets.find((bucket) => (
        timestamp >= bucket.start.getTime() && timestamp < bucket.end.getTime()
    )) || null;
};

export const getEmployerJobStatistics = async (req, res) => {
    try {
        const employerId = req.id;
        const requestedRange = typeof req.query.range === 'string'
            ? req.query.range.trim().toLowerCase()
            : 'week';
        const range = STATISTICS_RANGES.includes(requestedRange) ? requestedRange : 'week';

        const { jobs, jobIds } = await getEmployerJobIds(employerId);
        const buckets = buildStatisticsBuckets(range);

        if (jobIds.length === 0) {
            return res.status(200).json({
                success: true,
                range,
                buckets: buckets.map(({ label, jobViews, jobApplied }) => ({ label, jobViews, jobApplied })),
                totals: { jobViews: 0, jobApplied: 0 },
                topJobs: [],
            });
        }

        const rangeStart = buckets[0].start;
        const rangeEnd = buckets[buckets.length - 1].end;

        const [applications, views, applicationCounts, viewCounts] = await Promise.all([
            Application.find({
                job: { $in: jobIds },
                createdAt: { $gte: rangeStart, $lt: rangeEnd },
            }).select('createdAt').lean(),
            JobView.find({
                job: { $in: jobIds },
                createdAt: { $gte: rangeStart, $lt: rangeEnd },
            }).select('createdAt').lean(),
            Application.aggregate([
                { $match: { job: { $in: jobIds } } },
                { $group: { _id: '$job', count: { $sum: 1 } } },
            ]),
            JobView.aggregate([
                { $match: { job: { $in: jobIds } } },
                { $group: { _id: '$job', count: { $sum: 1 } } },
            ]),
        ]);

        applications.forEach((application) => {
            const bucket = findBucket(buckets, application.createdAt);
            if (bucket) bucket.jobApplied += 1;
        });
        views.forEach((view) => {
            const bucket = findBucket(buckets, view.createdAt);
            if (bucket) bucket.jobViews += 1;
        });

        const totals = buckets.reduce(
            (result, bucket) => ({
                jobViews: result.jobViews + bucket.jobViews,
                jobApplied: result.jobApplied + bucket.jobApplied,
            }),
            { jobViews: 0, jobApplied: 0 },
        );

        const applicationCountMap = new Map(
            applicationCounts.map((item) => [String(item._id), Number(item.count) || 0]),
        );
        const viewCountMap = new Map(
            viewCounts.map((item) => [String(item._id), Number(item.count) || 0]),
        );

        const topJobs = jobs
            .map((job) => {
                const jobId = String(job._id);
                return {
                    _id: job._id,
                    title: job.title || 'Untitled job',
                    location: job.location || 'Location not specified',
                    applicants: applicationCountMap.get(jobId) || 0,
                    viewed: viewCountMap.get(jobId) || 0,
                    status: job.isClosed ? 'closed' : 'active',
                };
            })
            .sort((first, second) => {
                const firstScore = first.viewed + first.applicants;
                const secondScore = second.viewed + second.applicants;
                if (secondScore !== firstScore) return secondScore - firstScore;
                if (second.applicants !== first.applicants) return second.applicants - first.applicants;
                if (second.viewed !== first.viewed) return second.viewed - first.viewed;
                return first.title.localeCompare(second.title);
            })
            .slice(0, 5);

        return res.status(200).json({
            success: true,
            range,
            buckets: buckets.map(({ label, jobViews, jobApplied }) => ({ label, jobViews, jobApplied })),
            totals,
            topJobs,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to load job statistics.',
            success: false,
        });
    }
};

const TALENT_BOOKMARK_POPULATE = [
    {
        path: 'applicant',
        select: '-password',
    },
    {
        path: 'job',
        select: 'title location',
    },
    {
        path: 'application',
        select: 'status screeningAnswers createdAt resume',
    },
];

export const getTalentBookmarks = async (req, res) => {
    try {
        const bookmarks = await TalentBookmark.find({ employer: req.id })
            .sort({ createdAt: -1 })
            .populate(TALENT_BOOKMARK_POPULATE)
            .lean();

        const sanitizedBookmarks = bookmarks.map(sanitizeRecruiterBookmark);

        return res.status(200).json({
            success: true,
            total: sanitizedBookmarks.length,
            bookmarks: sanitizedBookmarks,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to load talent bookmarks.',
            success: false,
        });
    }
};

export const saveTalentBookmark = async (req, res) => {
    try {
        const { applicationId } = req.body || {};
        if (!applicationId) {
            return res.status(400).json({
                message: 'Application id is required.',
                success: false,
            });
        }

        const application = await Application.findById(applicationId);
        if (!application) {
            return res.status(404).json({
                message: 'Application not found.',
                success: false,
            });
        }

        if (!(await isEmployerJobOwner(application, req.id))) {
            return res.status(403).json({
                message: 'You are not allowed to save candidates for this job.',
                success: false,
            });
        }

        let bookmark = await TalentBookmark.findOne({
            employer: req.id,
            applicant: application.applicant,
        });
        let alreadySaved = false;

        if (bookmark) {
            alreadySaved = true;
        } else {
            bookmark = await TalentBookmark.create({
                employer: req.id,
                applicant: application.applicant,
                job: application.job,
                application: application._id,
            });
        }

        const populatedBookmark = await TalentBookmark.findById(bookmark._id)
            .populate(TALENT_BOOKMARK_POPULATE)
            .lean();

        return res.status(alreadySaved ? 200 : 201).json({
            message: alreadySaved
                ? 'Candidate is already saved in Talent Bookmarks.'
                : 'Candidate saved successfully.',
            success: true,
            alreadySaved,
            bookmark: sanitizeRecruiterBookmark(populatedBookmark),
        });
    } catch (error) {
        console.log(error);
        if (error?.code === 11000) {
            return res.status(200).json({
                message: 'Candidate is already saved in Talent Bookmarks.',
                success: true,
                alreadySaved: true,
            });
        }
        return res.status(500).json({
            message: error.message || 'Unable to save candidate.',
            success: false,
        });
    }
};

export const removeTalentBookmark = async (req, res) => {
    try {
        const bookmark = await TalentBookmark.findOneAndDelete({
            _id: req.params.id,
            employer: req.id,
        });
        if (!bookmark) {
            return res.status(404).json({
                message: 'Saved candidate not found.',
                success: false,
            });
        }

        return res.status(200).json({
            message: 'Candidate removed from Talent Bookmarks.',
            success: true,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to remove saved candidate.',
            success: false,
        });
    }
};

export const getEmployerInterviews = async (req, res) => {
    try {
        const employerId = req.id;
        const { jobIds } = await getEmployerJobIds(employerId);

        if (jobIds.length === 0) {
            return res.status(200).json({
                success: true,
                total: 0,
                candidates: [],
            });
        }

        const candidates = await Application.find({
            job: { $in: jobIds },
            'interview.scheduledAt': { $ne: null },
            'interview.status': { $ne: 'cancelled' },
        })
            .sort({ 'interview.scheduledAt': 1 })
            .populate(INTERVIEW_CANDIDATE_POPULATE)
            .lean();

        const candidatesWithStatus = candidates
            .map(withInterviewStatus)
            .map(sanitizeRecruiterApplication);

        return res.status(200).json({
            success: true,
            total: candidatesWithStatus.length,
            candidates: candidatesWithStatus,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            message: error.message || 'Unable to load interview candidates.',
            success: false,
        });
    }
};