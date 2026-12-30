import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    BadgeCheck,
    Briefcase,
    Building,
    Building2,
    CalendarDays,
    Check,
    Clock,
    Gift,
    GraduationCap,
    IndianRupee,
    Laptop,
    ListChecks,
    Loader2,
    MapPin,
    MessageSquare,
    Plus,
    ShieldCheck,
    Sparkles,
    Trash2,
    Users,
    Wifi,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import TagInput from '../shared/TagInput';
import useApi from '@/hooks/useApi';
import { COMPANY_API_END_POINT, JOB_API_END_POINT } from '@/utils/constant';
import { cn } from '@/lib/utils';

const DEFAULT_QUESTION = 'What is your availability to join?';
const MAX_SCREENING_QUESTIONS = 5;
const MAX_SKILLS = 15;
const MAX_PREFERENCES = 10;
const MAX_PERKS = 15;

const OPPORTUNITY_TYPES = [
    { value: 'Job', label: 'Job', caption: 'Full-time or part-time role', icon: Briefcase },
    { value: 'Internship', label: 'Internship', caption: 'Learn while you work', icon: GraduationCap },
    { value: 'Freelance', label: 'Freelance', caption: 'Project or contract work', icon: Laptop },
];

const JOB_TYPES = ['Full Time', 'Part Time', 'Contract'];
const INTERNSHIP_JOB_TYPES = ['Part Time', 'Full Time'];
const INTERNSHIP_START_TYPES = ['Immediately', 'Later'];
const INTERNSHIP_DURATIONS = ['1', '2', '3', '4', '5', '6'];
const STIPEND_TYPES = ['Paid', 'Unpaid'];

const FREELANCE_CATEGORIES = [
    'Web Development',
    'Mobile App Development',
    'UI/UX Design',
    'Graphic Design',
    'Content Writing',
    'Digital Marketing',
    'Video Editing',
    'Data Analytics',
    'SEO',
    'Consulting',
];

const COMPLETION_TIME_UNITS = ['Hours', 'Days', 'Weeks'];

const BUDGET_UNITS = [
    { value: 'Hour', label: 'Per hour' },
    { value: 'Day', label: 'Per day' },
    { value: 'Week', label: 'Per week' },
];

const WORK_MODES = [
    { value: 'In Office', icon: Building2, caption: 'Work from office' },
    { value: 'Hybrid', icon: Building, caption: 'Mix of office & remote' },
    { value: 'Remote', icon: Wifi, caption: 'Work from anywhere' },
];

const SKILL_SUGGESTIONS = [
    'React',
    'JavaScript',
    'TypeScript',
    'Node.js',
    'MongoDB',
    'SQL',
    'Python',
    'Java',
    'Communication',
    'Problem solving',
    'Figma',
    'Excel',
];

const PREFERENCE_SUGGESTIONS = [
    'Immediate joiner',
    'Portfolio required',
    'Willing to relocate',
    'Own laptop',
    'Freshers welcome',
    'Flexible with shifts',
];

const PERK_OPTIONS = [
    '5 days work week',
    'Health insurance',
    'Life insurance',
    'Paid time off',
    'Provident fund',
    'Flexible hours',
    'Work from home allowance',
    'Learning & development',
    'Performance bonus',
    'Free meals',
];

const INTERNSHIP_PERK_OPTIONS = [
    'Certificate',
    'Flexible hours',
    'Letter of recommendation',
    '5 days a week',
    'Free snacks & beverages',
    'Pre-placement offer',
    'Mentorship',
    'Learning materials',
];

const todayIsoDate = () => new Date().toISOString().split('T')[0];

const formatShortDate = (value) => {
    if (!value) return '';
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

const emptyJob = {
    opportunityType: 'Job',
    title: '',
    companyId: '',
    location: '',
    jobType: 'Full Time',
    workMode: 'In Office',
    experience: '0',
    position: '1',
    salaryLpa: '',
    incentive: '',
    description: '',
    // Internship-specific fields
    responsibilities: '',
    internshipStartType: 'Immediately',
    internshipStartFrom: '',
    internshipStartTo: '',
    internshipDuration: '3',
    stipendType: 'Paid',
    stipend: '',
    // Freelance-specific fields
    freelanceCategory: '',
    scopeOfWork: '',
    completionTime: '',
    completionTimeUnit: 'Days',
    freelanceBudget: '',
    freelanceBudgetUnit: 'Hour',
    skills: [],
    candidatePreferences: [],
    perks: [],
    screeningQuestions: [{ question: DEFAULT_QUESTION, required: true }],
};

const toDateInput = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

const jobToForm = (job) => {
    const opportunityType = OPPORTUNITY_TYPES.some((item) => item.value === job?.opportunityType)
        ? job.opportunityType
        : 'Job';
    const workMode = WORK_MODES.some((item) => item.value === job?.workMode)
        ? job.workMode
        : 'In Office';
    const completionTimeUnit = COMPLETION_TIME_UNITS.includes(job?.completionTimeUnit)
        ? job.completionTimeUnit
        : 'Days';
    const freelanceBudgetUnit = BUDGET_UNITS.some((item) => item.value === job?.freelanceBudgetUnit)
        ? job.freelanceBudgetUnit
        : 'Hour';

    return {
        ...emptyJob,
        opportunityType,
        title: job?.title || '',
        companyId: job?.company?._id || job?.company || '',
        location: job?.location || '',
        jobType: job?.jobType || (opportunityType === 'Freelance' ? 'Contract' : 'Full Time'),
        workMode,
        experience: job?.experienceLevel !== undefined && job?.experienceLevel !== null ? String(job.experienceLevel) : '0',
        position: job?.position !== undefined && job?.position !== null ? String(job.position) : '1',
        salaryLpa: job?.salary ? String(Number(job.salary) / 100000) : '',
        incentive: job?.incentive || '',
        description: job?.description || '',
        responsibilities: job?.responsibilities || job?.description || '',
        internshipStartType: job?.internshipStartType === 'Later' ? 'Later' : 'Immediately',
        internshipStartFrom: toDateInput(job?.internshipStartFrom),
        internshipStartTo: toDateInput(job?.internshipStartTo),
        internshipDuration: job?.internshipDuration ? String(job.internshipDuration) : '3',
        stipendType: job?.stipendType === 'Unpaid' ? 'Unpaid' : 'Paid',
        stipend: job?.stipend ? String(job.stipend) : '',
        freelanceCategory: job?.freelanceCategory || '',
        scopeOfWork: job?.scopeOfWork || job?.description || '',
        completionTime: job?.completionTime ? String(job.completionTime) : '',
        completionTimeUnit,
        freelanceBudget: job?.freelanceBudget ? String(job.freelanceBudget) : '',
        freelanceBudgetUnit,
        skills: Array.isArray(job?.skills) && job.skills.length > 0
            ? job.skills
            : (Array.isArray(job?.requirements) ? job.requirements : []),
        candidatePreferences: Array.isArray(job?.candidatePreferences) ? job.candidatePreferences : [],
        perks: Array.isArray(job?.perks) ? job.perks : [],
        screeningQuestions: Array.isArray(job?.screeningQuestions) && job.screeningQuestions.length > 0
            ? job.screeningQuestions.map((item) => ({
                question: item?.question || '',
                required: item?.required !== false,
            }))
            : [{ question: DEFAULT_QUESTION, required: true }],
    };
};

const RequiredMark = () => <span className="text-accent" aria-hidden="true"> *</span>;

const FormSection = ({ icon: Icon, title, description, badge, children }) => (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start gap-3 border-b border-border pb-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-semibold text-foreground sm:text-lg">{title}</h2>
                    {badge}
                </div>
                {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
            </div>
        </div>
        {children}
    </section>
);

FormSection.propTypes = {
    icon: PropTypes.elementType.isRequired,
    title: PropTypes.string.isRequired,
    description: PropTypes.string,
    badge: PropTypes.node,
    children: PropTypes.node,
};

const EmployerPostJob = () => {
    const [searchParams] = useSearchParams();
    const editingJobId = searchParams.get('edit') || '';
    const isEditing = Boolean(editingJobId);
    const [input, setInput] = useState(emptyJob);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isLoadingCompanies, setIsLoadingCompanies] = useState(true);
    const [isLoadingJob, setIsLoadingJob] = useState(isEditing);
    const navigate = useNavigate();
    const api = useApi();

    useEffect(() => {
        let cancelled = false;

        const fetchCompanies = async () => {
            try {
                setIsLoadingCompanies(true);
                const res = await api.get(`${COMPANY_API_END_POINT}/get`);
                if (cancelled) return;
                const nextCompanies = res.data?.success && Array.isArray(res.data.companies) ? res.data.companies : [];
                setCompanies(nextCompanies);
                if (!editingJobId && nextCompanies.length > 0) {
                    setInput((current) => ({ ...current, companyId: current.companyId || nextCompanies[0]._id }));
                }
            } catch (error) {
                if (!cancelled) toast.error(error.message || 'Unable to load companies.');
            } finally {
                if (!cancelled) setIsLoadingCompanies(false);
            }
        };

        fetchCompanies();
        return () => { cancelled = true; };
    }, [api, editingJobId]);

    useEffect(() => {
        let cancelled = false;

        const fetchJob = async () => {
            if (!editingJobId) {
                setInput(emptyJob);
                setIsLoadingJob(false);
                return;
            }
            try {
                setInput(emptyJob);
                setIsLoadingJob(true);
                const res = await api.get(`${JOB_API_END_POINT}/get/${editingJobId}`);
                if (cancelled) return;
                const job = res.data?.job;
                if (!res.data?.success || !job) {
                    throw new Error(res.data?.message || 'Unable to load job details.');
                }
                setInput(jobToForm(job));
            } catch (error) {
                if (!cancelled) {
                    toast.error(error.message || 'Unable to load job details.');
                    navigate('/employer/jobs');
                }
            } finally {
                if (!cancelled) setIsLoadingJob(false);
            }
        };

        fetchJob();
        return () => { cancelled = true; };
    }, [api, editingJobId, navigate]);

    const setField = (name, value) => {
        setInput((current) => ({ ...current, [name]: value }));
    };

    const changeEventHandler = (event) => {
        const { name, value } = event.target;
        setField(name, value);
    };

    const isInternship = input.opportunityType === 'Internship';
    const isFreelance = input.opportunityType === 'Freelance';

    const selectOpportunityType = (value) => {
        setInput((current) => {
            let nextJobType = current.jobType;
            if (value === 'Internship' && !INTERNSHIP_JOB_TYPES.includes(nextJobType)) {
                nextJobType = 'Full Time';
            }
            if (value === 'Freelance') {
                nextJobType = 'Contract';
            }
            if (value === 'Job' && !JOB_TYPES.includes(nextJobType)) {
                nextJobType = 'Full Time';
            }
            return { ...current, opportunityType: value, jobType: nextJobType };
        });
    };

    const updateQuestion = (index, patch) => {
        setInput((current) => ({
            ...current,
            screeningQuestions: current.screeningQuestions.map((item, itemIndex) => (
                itemIndex === index ? { ...item, ...patch } : item
            )),
        }));
    };

    const addQuestion = () => {
        setInput((current) => {
            if (current.screeningQuestions.length >= MAX_SCREENING_QUESTIONS) return current;
            return {
                ...current,
                screeningQuestions: [...current.screeningQuestions, { question: '', required: true }],
            };
        });
    };

    const removeQuestion = (index) => {
        setInput((current) => {
            if (current.screeningQuestions.length <= 1) return current;
            return {
                ...current,
                screeningQuestions: current.screeningQuestions.filter((_, itemIndex) => itemIndex !== index),
            };
        });
    };

    const validateForm = () => {
        if (!input.companyId) return 'Please select a company.';
        if (input.title.trim().length < 2) {
            if (isFreelance) return 'Please enter a freelance job title.';
            return isInternship ? 'Please enter an internship profile.' : 'Please enter a job title.';
        }
        if (!input.location.trim()) return 'Please add the location (or "Remote").';
        if (input.skills.length === 0) return 'Please add at least one required skill.';
        const openings = Number(input.position);
        if (!Number.isInteger(openings) || openings < 1) return 'Number of openings must be at least 1.';
        if (!WORK_MODES.some((mode) => mode.value === input.workMode)) return 'Please select a work mode.';

        if (isInternship || isFreelance) {
            if (!INTERNSHIP_START_TYPES.includes(input.internshipStartType)) {
                return 'Please select when the work starts.';
            }
            if (input.internshipStartType === 'Later') {
                if (!input.internshipStartFrom || !input.internshipStartTo) {
                    return 'Please select both the from and to dates for the start window.';
                }
                if (new Date(input.internshipStartFrom) > new Date(input.internshipStartTo)) {
                    return "Start date 'from' must be before or equal to 'to'.";
                }
            }
        }

        if (isInternship) {
            if (!INTERNSHIP_JOB_TYPES.includes(input.jobType)) return 'Please select an internship type.';
            if (input.responsibilities.trim().length < 10) {
                return "Please add the intern's responsibilities (at least 10 characters).";
            }
            const duration = Number(input.internshipDuration);
            if (!Number.isInteger(duration) || duration < 1 || duration > 6) {
                return 'Internship duration must be between 1 and 6 months.';
            }
            if (!STIPEND_TYPES.includes(input.stipendType)) return 'Please choose paid or unpaid.';
            if (input.stipendType === 'Paid') {
                const stipend = Number(input.stipend);
                if (input.stipend === '' || !Number.isFinite(stipend) || stipend <= 0) {
                    return 'Please enter a valid fixed monthly stipend.';
                }
            }
        } else if (isFreelance) {
            if (input.freelanceCategory.trim().length < 2) return 'Please select or enter a freelance job category.';
            if (input.scopeOfWork.trim().length < 10) {
                return 'Please add the scope of work (at least 10 characters).';
            }
            const completion = Number(input.completionTime);
            if (input.completionTime === '' || !Number.isFinite(completion) || completion <= 0) {
                return 'Please enter a valid job completion time.';
            }
            if (!COMPLETION_TIME_UNITS.includes(input.completionTimeUnit)) {
                return 'Please select a completion time unit (hours, days or weeks).';
            }
            const budget = Number(input.freelanceBudget);
            if (input.freelanceBudget === '' || !Number.isFinite(budget) || budget <= 0) {
                return 'Please enter a valid freelance job budget.';
            }
            if (!BUDGET_UNITS.some((unit) => unit.value === input.freelanceBudgetUnit)) {
                return 'Please select a budget unit (per hour, day or week).';
            }
        } else {
            if (input.description.trim().length < 10) return 'Please add a job description (at least 10 characters).';
            const experience = Number(input.experience);
            if (input.experience === '' || !Number.isFinite(experience) || experience < 0) {
                return 'Please enter valid minimum experience (0 for freshers).';
            }
            const ctc = Number(input.salaryLpa);
            if (input.salaryLpa === '' || !Number.isFinite(ctc) || ctc <= 0) return 'Please enter a valid CTC in LPA.';
            if (!JOB_TYPES.includes(input.jobType)) return 'Please select a job type.';
        }

        if (input.screeningQuestions.length > MAX_SCREENING_QUESTIONS) {
            return `You can add up to ${MAX_SCREENING_QUESTIONS} screening questions.`;
        }
        for (let index = 0; index < input.screeningQuestions.length; index += 1) {
            const question = input.screeningQuestions[index].question.trim();
            if (!question) return `Screening question ${index + 1} cannot be empty.`;
            if (question.length > 200) return `Screening question ${index + 1} is too long.`;
        }
        return '';
    };

    const submitHandler = async (event) => {
        event.preventDefault();
        const validationError = validateForm();
        if (validationError) {
            toast.error(validationError);
            return;
        }

        try {
            setLoading(true);
            const payload = {
                title: input.title.trim(),
                companyId: input.companyId,
                location: input.location.trim(),
                skills: input.skills,
                requirements: input.skills.join(','),
                candidatePreferences: input.candidatePreferences,
                position: Number(input.position),
                jobType: input.jobType,
                opportunityType: input.opportunityType,
                workMode: input.workMode,
                incentive: input.incentive.trim(),
                perks: input.perks,
                screeningQuestions: input.screeningQuestions.map((item) => ({
                    question: item.question.trim(),
                    required: Boolean(item.required),
                })),
            };

            if (isInternship) {
                const stipendAmount = input.stipendType === 'Paid' ? Math.round(Number(input.stipend)) : 0;
                payload.responsibilities = input.responsibilities.trim();
                payload.description = input.responsibilities.trim();
                payload.experience = 0;
                payload.salary = stipendAmount * 12;
                payload.internshipStartType = input.internshipStartType;
                payload.internshipStartFrom = input.internshipStartType === 'Later' ? input.internshipStartFrom : null;
                payload.internshipStartTo = input.internshipStartType === 'Later' ? input.internshipStartTo : null;
                payload.internshipDuration = Number(input.internshipDuration);
                payload.stipendType = input.stipendType;
                payload.stipend = stipendAmount;
            } else if (isFreelance) {
                payload.jobType = 'Contract';
                payload.description = input.scopeOfWork.trim();
                payload.scopeOfWork = input.scopeOfWork.trim();
                payload.freelanceCategory = input.freelanceCategory.trim();
                payload.completionTime = Number(input.completionTime);
                payload.completionTimeUnit = input.completionTimeUnit;
                payload.freelanceBudget = Number(input.freelanceBudget);
                payload.freelanceBudgetUnit = input.freelanceBudgetUnit;
                payload.experience = 0;
                payload.salary = 0;
                payload.incentive = '';
                payload.perks = [];
                payload.internshipStartType = input.internshipStartType;
                payload.internshipStartFrom = input.internshipStartType === 'Later' ? input.internshipStartFrom : null;
                payload.internshipStartTo = input.internshipStartType === 'Later' ? input.internshipStartTo : null;
            } else {
                payload.description = input.description.trim();
                payload.salary = Math.round(Number(input.salaryLpa) * 100000);
                payload.experience = Number(input.experience);
            }

            const res = isEditing
                ? await api.put(`${JOB_API_END_POINT}/update/${editingJobId}`, payload)
                : await api.post(`${JOB_API_END_POINT}/post`, payload);
            if (res.data.success) {
                toast.success(res.data.message || (isEditing
                    ? 'Job updated.'
                    : isInternship ? 'Internship posted.' : isFreelance ? 'Freelance job posted.' : 'Job posted.'));
                navigate('/employer/jobs');
            } else {
                toast.error(res.data.message || (isEditing ? 'Failed to update job' : 'Failed to post job'));
            }
        } catch (error) {
            toast.error(error.message || (isEditing ? 'Failed to update job' : 'Failed to post job'));
        } finally {
            setLoading(false);
        }
    };

    const selectedCompany = companies.find((company) => company._id === input.companyId);
    const annualCtcNumber = Number(input.salaryLpa) * 100000;
    const hasValidCtc = input.salaryLpa !== '' && Number.isFinite(annualCtcNumber) && annualCtcNumber > 0;
    const annualCtcLabel = hasValidCtc
        ? `Annual CTC: ₹${Math.round(annualCtcNumber).toLocaleString('en-IN')}`
        : 'Enter CTC in lakh per annum (e.g. 6 = ₹6,00,000 / year).';
    const selectedWorkMode = WORK_MODES.find((mode) => mode.value === input.workMode);
    const WorkModeIcon = selectedWorkMode?.icon;
    const previewExperience = Number(input.experience);
    const questionsCount = input.screeningQuestions.filter((item) => item.question.trim()).length;
    const stipendNumber = Number(input.stipend);
    const hasValidStipend = input.stipend !== '' && Number.isFinite(stipendNumber) && stipendNumber > 0;
    const completionNumber = Number(input.completionTime);
    const hasValidCompletion = input.completionTime !== '' && Number.isFinite(completionNumber) && completionNumber > 0;
    const completionUnitLower = input.completionTimeUnit.toLowerCase();
    const completionLabel = hasValidCompletion
        ? `${completionNumber} ${completionNumber === 1 ? completionUnitLower.replace(/s$/, '') : completionUnitLower}`
        : 'Not set';
    const freelanceBudgetNumber = Number(input.freelanceBudget);
    const hasValidFreelanceBudget = input.freelanceBudget !== '' && Number.isFinite(freelanceBudgetNumber) && freelanceBudgetNumber > 0;
    const budgetUnitWord = input.freelanceBudgetUnit === 'Hour' ? 'hour' : input.freelanceBudgetUnit === 'Day' ? 'day' : 'week';
    const budgetPreviewLabel = hasValidFreelanceBudget
        ? `₹${Math.round(freelanceBudgetNumber).toLocaleString('en-IN')} / ${budgetUnitWord}`
        : 'Not set';
    const startWindowLabel = input.internshipStartType === 'Immediately'
        ? 'Immediately (within 30 days)'
        : (input.internshipStartFrom || input.internshipStartTo
            ? `${formatShortDate(input.internshipStartFrom) || 'From'} – ${formatShortDate(input.internshipStartTo) || 'To'}`
            : 'Later');

    return (
        <>
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7">
                    <p className="text-sm font-semibold text-primary">Employer hiring</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">
                        {isEditing ? 'Edit a job' : 'Post a job'}
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        {isEditing
                            ? 'Update the role details, pay, perks, and screening questions, then save your changes.'
                            : 'Share the role, pay and perks, and add up to 5 screening questions to find the right candidates faster.'}
                    </p>
                </section>

                {isLoadingJob ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-12 text-sm text-muted-foreground" role="status">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Loading job details…
                    </div>
                ) : null}

                <form onSubmit={submitHandler} noValidate className={isLoadingJob ? 'hidden' : undefined}>
                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
                        <div className="space-y-5">
                            {/* 1. Opportunity type */}
                            <FormSection
                                icon={Sparkles}
                                title="Opportunity type"
                                description="What kind of opportunity are you hiring for?"
                            >
                                <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Opportunity type">
                                    {OPPORTUNITY_TYPES.map((option) => {
                                        const Icon = option.icon;
                                        const active = input.opportunityType === option.value;
                                        return (
                                            <button
                                                key={option.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={active}
                                                onClick={() => selectOpportunityType(option.value)}
                                                className={cn(
                                                    'no-btn-hover flex items-start gap-3 rounded-xl border p-4 text-left transition-all',
                                                    active
                                                        ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary/30'
                                                        : 'border-border bg-background hover:!border-primary/40 hover:!bg-muted/50',
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                                                        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                                                    )}
                                                >
                                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                                        {option.label}
                                                        {active ? <Check className="h-4 w-4 text-primary" aria-hidden="true" /> : null}
                                                    </span>
                                                    <span className="mt-0.5 block text-xs text-muted-foreground">{option.caption}</span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </FormSection>

                            {/* 2. Job / Internship / Freelance details */}
                            <FormSection
                                icon={Briefcase}
                                title={isInternship ? 'Internship details' : isFreelance ? 'Freelance job details' : 'Job details'}
                                description={isInternship
                                    ? 'Tell candidates about the internship profile, type, duration and start date.'
                                    : isFreelance
                                        ? 'Describe the freelance project, required skills and start date.'
                                        : 'Core information candidates see on the job post.'}
                            >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <Label htmlFor="employer-job-title">
                                            {isInternship ? 'Internship profile' : 'Job title'}<RequiredMark />
                                        </Label>
                                        <Input
                                            id="employer-job-title"
                                            name="title"
                                            value={input.title}
                                            onChange={changeEventHandler}
                                            placeholder={isInternship
                                                ? 'e.g. Web Development Intern'
                                                : isFreelance
                                                    ? 'e.g. Landing page designer'
                                                    : 'e.g. Frontend Developer'}
                                            maxLength={150}
                                            className="mt-1.5"
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="employer-job-company">Company<RequiredMark /></Label>
                                        <select
                                            id="employer-job-company"
                                            name="companyId"
                                            value={input.companyId}
                                            onChange={changeEventHandler}
                                            className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            disabled={isLoadingCompanies || companies.length === 0}
                                        >
                                            {companies.length === 0 ? <option value="">No companies</option> : null}
                                            {companies.map((company) => (
                                                <option key={company._id} value={company._id}>{company.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <Label htmlFor="employer-job-location">Location<RequiredMark /></Label>
                                        <Input
                                            id="employer-job-location"
                                            name="location"
                                            value={input.location}
                                            onChange={changeEventHandler}
                                            placeholder="e.g. Bengaluru or Remote"
                                            maxLength={150}
                                            className="mt-1.5"
                                        />
                                    </div>

                                    {isInternship ? (
                                        <div>
                                            <Label id="employer-job-type-label">Internship type<RequiredMark /></Label>
                                            <div
                                                className="mt-1.5 flex flex-wrap gap-2"
                                                role="radiogroup"
                                                aria-labelledby="employer-job-type-label"
                                            >
                                                {INTERNSHIP_JOB_TYPES.map((type) => {
                                                    const active = input.jobType === type;
                                                    return (
                                                        <button
                                                            key={type}
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={active}
                                                            onClick={() => setField('jobType', type)}
                                                            className={cn(
                                                                'no-btn-hover rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                                                                active
                                                                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                                                                    : 'border-border bg-background text-muted-foreground hover:!border-primary/50 hover:!text-primary',
                                                            )}
                                                        >
                                                            {type}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ) : isFreelance ? (
                                        <div>
                                            <Label htmlFor="employer-freelance-category">Freelance job category<RequiredMark /></Label>
                                            <Input
                                                id="employer-freelance-category"
                                                name="freelanceCategory"
                                                list="employer-freelance-category-options"
                                                value={input.freelanceCategory}
                                                onChange={changeEventHandler}
                                                placeholder="e.g. Web Development"
                                                maxLength={100}
                                                className="mt-1.5"
                                            />
                                            <datalist id="employer-freelance-category-options">
                                                {FREELANCE_CATEGORIES.map((category) => (
                                                    <option key={category} value={category} />
                                                ))}
                                            </datalist>
                                            <p className="mt-1.5 text-xs text-muted-foreground">
                                                Pick a suggestion or type your own.
                                            </p>
                                        </div>
                                    ) : (
                                        <div>
                                            <Label htmlFor="employer-job-experience">Minimum experience (years)<RequiredMark /></Label>
                                            <Input
                                                id="employer-job-experience"
                                                type="number"
                                                name="experience"
                                                value={input.experience}
                                                onChange={changeEventHandler}
                                                min="0"
                                                max="50"
                                                step="1"
                                                placeholder="0 for freshers"
                                                className="mt-1.5"
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <Label htmlFor="employer-job-positions">Number of openings<RequiredMark /></Label>
                                        <Input
                                            id="employer-job-positions"
                                            type="number"
                                            name="position"
                                            value={input.position}
                                            onChange={changeEventHandler}
                                            min="1"
                                            step="1"
                                            className="mt-1.5"
                                        />
                                    </div>

                                    {isInternship ? (
                                        <div>
                                            <Label htmlFor="employer-internship-duration">Internship duration<RequiredMark /></Label>
                                            <select
                                                id="employer-internship-duration"
                                                name="internshipDuration"
                                                value={input.internshipDuration}
                                                onChange={changeEventHandler}
                                                className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            >
                                                {INTERNSHIP_DURATIONS.map((months) => (
                                                    <option key={months} value={months}>
                                                        {months} {months === '1' ? 'month' : 'months'}
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="mt-1.5 text-xs text-muted-foreground">Choose between 1 and 6 months.</p>
                                        </div>
                                    ) : isFreelance ? null : (
                                        <div>
                                            <Label id="employer-job-type-label">Job type<RequiredMark /></Label>
                                            <div
                                                className="mt-1.5 flex flex-wrap gap-2"
                                                role="radiogroup"
                                                aria-labelledby="employer-job-type-label"
                                            >
                                                {JOB_TYPES.map((type) => {
                                                    const active = input.jobType === type;
                                                    return (
                                                        <button
                                                            key={type}
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={active}
                                                            onClick={() => setField('jobType', type)}
                                                            className={cn(
                                                                'no-btn-hover rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                                                                active
                                                                    ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                                                                    : 'border-border bg-background text-muted-foreground hover:!border-primary/50 hover:!text-primary',
                                                            )}
                                                        >
                                                            {type}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    <div className="sm:col-span-2">
                                        <Label id="employer-work-mode-label">Work mode<RequiredMark /></Label>
                                        <div
                                            className="mt-1.5 grid gap-2 sm:grid-cols-3"
                                            role="radiogroup"
                                            aria-labelledby="employer-work-mode-label"
                                        >
                                            {WORK_MODES.map((mode) => {
                                                const Icon = mode.icon;
                                                const active = input.workMode === mode.value;
                                                return (
                                                    <button
                                                        key={mode.value}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={active}
                                                        onClick={() => setField('workMode', mode.value)}
                                                        className={cn(
                                                            'no-btn-hover flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-all',
                                                            active
                                                                ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/30'
                                                                : 'border-border bg-background text-muted-foreground hover:!border-primary/40 hover:!text-foreground',
                                                        )}
                                                    >
                                                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                                        <span className="min-w-0">
                                                            <span className="block text-sm font-semibold">{mode.value}</span>
                                                            <span className="block text-[11px] text-muted-foreground">{mode.caption}</span>
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {isInternship || isFreelance ? (
                                        <div className="sm:col-span-2 space-y-3">
                                            <div>
                                                <Label id="employer-internship-start-label">
                                                    {isFreelance ? 'Job start date' : 'Internship start date'}<RequiredMark />
                                                </Label>
                                                <div
                                                    className="mt-1.5 grid gap-2 sm:grid-cols-2"
                                                    role="radiogroup"
                                                    aria-labelledby="employer-internship-start-label"
                                                >
                                                    {[
                                                        { value: 'Immediately', label: 'Immediately', caption: 'Within 30 days' },
                                                        { value: 'Later', label: 'Later', caption: 'Choose a start window' },
                                                    ].map((option) => {
                                                        const active = input.internshipStartType === option.value;
                                                        return (
                                                            <button
                                                                key={option.value}
                                                                type="button"
                                                                role="radio"
                                                                aria-checked={active}
                                                                onClick={() => setField('internshipStartType', option.value)}
                                                                className={cn(
                                                                    'no-btn-hover flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all',
                                                                    active
                                                                        ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/30'
                                                                        : 'border-border bg-background text-muted-foreground hover:!border-primary/40 hover:!text-foreground',
                                                                )}
                                                            >
                                                                <span className="min-w-0">
                                                                    <span className="block text-sm font-semibold">{option.label}</span>
                                                                    <span className="block text-[11px] text-muted-foreground">{option.caption}</span>
                                                                </span>
                                                                {active ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {input.internshipStartType === 'Later' ? (
                                                <div className="grid gap-3 rounded-xl border border-border bg-background p-3 sm:grid-cols-2">
                                                    <div>
                                                        <Label htmlFor="employer-internship-start-from">From date<RequiredMark /></Label>
                                                        <Input
                                                            id="employer-internship-start-from"
                                                            type="date"
                                                            name="internshipStartFrom"
                                                            value={input.internshipStartFrom}
                                                            min={todayIsoDate()}
                                                            onChange={changeEventHandler}
                                                            className="mt-1.5"
                                                        />
                                                    </div>
                                                    <div>
                                                        <Label htmlFor="employer-internship-start-to">To date<RequiredMark /></Label>
                                                        <Input
                                                            id="employer-internship-start-to"
                                                            type="date"
                                                            name="internshipStartTo"
                                                            value={input.internshipStartTo}
                                                            min={input.internshipStartFrom || todayIsoDate()}
                                                            onChange={changeEventHandler}
                                                            className="mt-1.5"
                                                        />
                                                    </div>
                                                    <p className="text-xs text-muted-foreground sm:col-span-2">
                                                        Candidates can start anytime between these two dates.
                                                    </p>
                                                </div>
                                            ) : null}
                                        </div>
                                    ) : null}

                                    <div className="sm:col-span-2">
                                        <Label htmlFor="employer-job-skills">Skills required<RequiredMark /></Label>
                                        <div className="mt-1.5">
                                            <TagInput
                                                id="employer-job-skills"
                                                value={input.skills}
                                                onChange={(value) => setField('skills', value)}
                                                placeholder="e.g. React, SQL, Communication"
                                                suggestions={SKILL_SUGGESTIONS}
                                                maxItems={MAX_SKILLS}
                                                hint="Add the must-have skills. Press Enter or comma after each one."
                                            />
                                        </div>
                                    </div>

                                    {isInternship ? (
                                        <div className="sm:col-span-2">
                                            <div className="flex items-center justify-between gap-3">
                                                <Label htmlFor="employer-job-responsibilities">Intern&apos;s responsibilities<RequiredMark /></Label>
                                                <span className="text-[11px] font-medium text-muted-foreground">
                                                    {input.responsibilities.length}/5000
                                                </span>
                                            </div>
                                            <textarea
                                                id="employer-job-responsibilities"
                                                name="responsibilities"
                                                value={input.responsibilities}
                                                onChange={changeEventHandler}
                                                rows={6}
                                                maxLength={5000}
                                                className="mt-1.5 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                placeholder="Describe what the intern will work on, learn, and be responsible for."
                                            />
                                        </div>
                                    ) : isFreelance ? (
                                        <div className="sm:col-span-2">
                                            <div className="flex items-center justify-between gap-3">
                                                <Label htmlFor="employer-job-scope">Scope of work<RequiredMark /></Label>
                                                <span className="text-[11px] font-medium text-muted-foreground">
                                                    {input.scopeOfWork.length}/5000
                                                </span>
                                            </div>
                                            <textarea
                                                id="employer-job-scope"
                                                name="scopeOfWork"
                                                value={input.scopeOfWork}
                                                onChange={changeEventHandler}
                                                rows={6}
                                                maxLength={5000}
                                                className="mt-1.5 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                placeholder="Describe the deliverables, tasks, milestones and expected outcome of the project."
                                            />
                                        </div>
                                    ) : (
                                        <div className="sm:col-span-2">
                                            <div className="flex items-center justify-between gap-3">
                                                <Label htmlFor="employer-job-description">Job description<RequiredMark /></Label>
                                                <span className="text-[11px] font-medium text-muted-foreground">
                                                    {input.description.length}/5000
                                                </span>
                                            </div>
                                            <textarea
                                                id="employer-job-description"
                                                name="description"
                                                value={input.description}
                                                onChange={changeEventHandler}
                                                rows={6}
                                                maxLength={5000}
                                                className="mt-1.5 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                placeholder="Describe the role, day-to-day responsibilities, team, and what success looks like."
                                            />
                                        </div>
                                    )}

                                    <div className="sm:col-span-2">
                                        <Label htmlFor="employer-job-preferences">Additional candidate preferences</Label>
                                        <div className="mt-1.5">
                                            <TagInput
                                                id="employer-job-preferences"
                                                value={input.candidatePreferences}
                                                onChange={(value) => setField('candidatePreferences', value)}
                                                placeholder="e.g. Immediate joiner, Portfolio required"
                                                suggestions={PREFERENCE_SUGGESTIONS}
                                                maxItems={MAX_PREFERENCES}
                                                hint="Optional. Add preferences that help you shortlist better."
                                            />
                                        </div>
                                    </div>
                                </div>
                            </FormSection>

                            {/* 3. Salary / Stipend / Budget and perks */}
                            <FormSection
                                icon={Gift}
                                title={isFreelance ? 'Freelance budget & timeline' : isInternship ? 'Stipend & perks' : 'Salary & perks'}
                                description={isFreelance
                                    ? 'Set how long the project will take and the budget you are offering.'
                                    : isInternship
                                        ? 'Choose paid or unpaid, add an incentive, and highlight what interns gain.'
                                        : 'Be transparent about pay and benefits to attract better applicants.'}
                            >
                                {isFreelance ? (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <Label htmlFor="employer-completion-time">Job completion time<RequiredMark /></Label>
                                                <div className="mt-1.5 flex gap-2">
                                                    <Input
                                                        id="employer-completion-time"
                                                        type="number"
                                                        name="completionTime"
                                                        value={input.completionTime}
                                                        onChange={changeEventHandler}
                                                        min="1"
                                                        step="1"
                                                        placeholder="e.g. 2"
                                                        className="flex-1"
                                                    />
                                                    <select
                                                        name="completionTimeUnit"
                                                        value={input.completionTimeUnit}
                                                        onChange={changeEventHandler}
                                                        aria-label="Completion time unit"
                                                        className="h-10 w-32 shrink-0 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                    >
                                                        {COMPLETION_TIME_UNITS.map((unit) => (
                                                            <option key={unit} value={unit}>{unit}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <p className="mt-1.5 text-xs text-muted-foreground">
                                                    How long the freelancer has to complete the work.
                                                </p>
                                            </div>

                                            <div>
                                                <Label htmlFor="employer-freelance-budget">Freelance job budget<RequiredMark /></Label>
                                                <div className="mt-1.5 flex gap-2">
                                                    <div className="relative flex-1">
                                                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
                                                        <Input
                                                            id="employer-freelance-budget"
                                                            type="number"
                                                            name="freelanceBudget"
                                                            value={input.freelanceBudget}
                                                            onChange={changeEventHandler}
                                                            min="1"
                                                            step="1"
                                                            placeholder="e.g. 5000"
                                                            className="pl-7"
                                                        />
                                                    </div>
                                                    <select
                                                        name="freelanceBudgetUnit"
                                                        value={input.freelanceBudgetUnit}
                                                        onChange={changeEventHandler}
                                                        aria-label="Budget unit"
                                                        className="h-10 w-32 shrink-0 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                                    >
                                                        {BUDGET_UNITS.map((unit) => (
                                                            <option key={unit.value} value={unit.value}>{unit.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <p className="mt-1.5 text-xs text-muted-foreground">
                                                    Enter the amount and how it is charged.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-3 text-sm">
                                            <span className="font-semibold text-foreground">Preview:</span>
                                            <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-primary ring-1 ring-primary/20">
                                                {budgetPreviewLabel}
                                            </span>
                                            <span className="text-muted-foreground" aria-hidden="true">·</span>
                                            <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-semibold text-secondary ring-1 ring-border">
                                                Completes in {completionLabel}
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {isInternship ? (
                                        <>
                                            <div className="sm:col-span-2">
                                                <Label id="employer-stipend-type-label">Stipend<RequiredMark /></Label>
                                                <div
                                                    className="mt-1.5 grid gap-2 sm:grid-cols-2"
                                                    role="radiogroup"
                                                    aria-labelledby="employer-stipend-type-label"
                                                >
                                                    {STIPEND_TYPES.map((type) => {
                                                        const active = input.stipendType === type;
                                                        return (
                                                            <button
                                                                key={type}
                                                                type="button"
                                                                role="radio"
                                                                aria-checked={active}
                                                                onClick={() => setField('stipendType', type)}
                                                                className={cn(
                                                                    'no-btn-hover flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all',
                                                                    active
                                                                        ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary/30'
                                                                        : 'border-border bg-background text-muted-foreground hover:!border-primary/40 hover:!text-foreground',
                                                                )}
                                                            >
                                                                <span className="min-w-0">
                                                                    <span className="block text-sm font-semibold">{type}</span>
                                                                    <span className="block text-[11px] text-muted-foreground">
                                                                        {type === 'Paid' ? 'Fixed monthly stipend' : 'No stipend provided'}
                                                                    </span>
                                                                </span>
                                                                {active ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>

                                            {input.stipendType === 'Paid' ? (
                                                <div>
                                                    <Label htmlFor="employer-job-stipend">Fixed stipend (per month)<RequiredMark /></Label>
                                                    <div className="relative mt-1.5">
                                                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
                                                        <Input
                                                            id="employer-job-stipend"
                                                            type="number"
                                                            name="stipend"
                                                            value={input.stipend}
                                                            onChange={changeEventHandler}
                                                            min="1"
                                                            step="1"
                                                            placeholder="e.g. 10000"
                                                            className="pl-7 pr-16"
                                                        />
                                                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">/ month</span>
                                                    </div>
                                                    <p className="mt-1.5 text-xs text-muted-foreground">
                                                        {hasValidStipend
                                                            ? `Stipend: ₹${Math.round(stipendNumber).toLocaleString('en-IN')} / month`
                                                            : 'Enter the fixed monthly stipend amount.'}
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/30 p-3.5 text-sm text-muted-foreground">
                                                    <Gift className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                                    <span>This is an unpaid internship. No stipend will be shown to candidates.</span>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div>
                                            <Label htmlFor="employer-job-salary">CTC (in LPA)<RequiredMark /></Label>
                                            <div className="relative mt-1.5">
                                                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">₹</span>
                                                <Input
                                                    id="employer-job-salary"
                                                    type="number"
                                                    name="salaryLpa"
                                                    value={input.salaryLpa}
                                                    onChange={changeEventHandler}
                                                    min="0.1"
                                                    step="0.1"
                                                    placeholder="e.g. 6"
                                                    className="pl-7 pr-14"
                                                />
                                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">LPA</span>
                                            </div>
                                            <p className="mt-1.5 text-xs text-muted-foreground">{annualCtcLabel}</p>
                                        </div>
                                    )}

                                    <div>
                                        <Label htmlFor="employer-job-incentive">Incentive</Label>
                                        <Input
                                            id="employer-job-incentive"
                                            name="incentive"
                                            value={input.incentive}
                                            onChange={changeEventHandler}
                                            placeholder={isInternship ? 'e.g. Performance bonus or PPO' : 'e.g. Up to ₹1L annual performance bonus'}
                                            maxLength={200}
                                            className="mt-1.5"
                                        />
                                        <p className="mt-1.5 text-xs text-muted-foreground">
                                            Optional. Mention bonus, commission, or other variable pay.
                                        </p>
                                    </div>

                                    <div className="sm:col-span-2">
                                        <Label htmlFor="employer-job-perks">Perks & benefits</Label>
                                        <div className="mt-1.5">
                                            <TagInput
                                                id="employer-job-perks"
                                                value={input.perks}
                                                onChange={(value) => setField('perks', value)}
                                                placeholder={isInternship
                                                    ? 'e.g. Certificate, Flexible hours, Letter of recommendation'
                                                    : 'e.g. 5 days work week, Health insurance'}
                                                suggestions={isInternship ? INTERNSHIP_PERK_OPTIONS : PERK_OPTIONS}
                                                maxItems={MAX_PERKS}
                                                hint="Pick from the suggestions or type your own perk, then press Enter."
                                            />
                                        </div>
                                    </div>
                                </div>
                                )}
                            </FormSection>

                            {/* 4. Screening questions */}
                            <FormSection
                                icon={MessageSquare}
                                title="Screening questions"
                                description="Ask candidates up to 5 quick questions when they apply. Availability is added by default."
                                badge={(
                                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                                        <ListChecks className="h-3 w-3" aria-hidden="true" />
                                        {input.screeningQuestions.length}/{MAX_SCREENING_QUESTIONS}
                                    </span>
                                )}
                            >
                                <ol className="space-y-3">
                                    {input.screeningQuestions.map((item, index) => {
                                        const isDefaultQuestion = item.question.trim().toLowerCase() === DEFAULT_QUESTION.toLowerCase();
                                        return (
                                            <li key={index} className="rounded-xl border border-border bg-background p-3">
                                                <div className="flex items-start gap-2.5">
                                                    <span className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                        {index + 1}
                                                    </span>
                                                    <div className="min-w-0 flex-1 space-y-2">
                                                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                                            <Input
                                                                value={item.question}
                                                                onChange={(event) => updateQuestion(index, { question: event.target.value })}
                                                                placeholder="e.g. Are you comfortable with night shifts?"
                                                                maxLength={200}
                                                                aria-label={`Screening question ${index + 1}`}
                                                                className="flex-1"
                                                            />
                                                            {isDefaultQuestion ? (
                                                                <span className="w-fit shrink-0 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                                                                    Default
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                        <div className="flex items-center justify-between gap-4">
                                                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={Boolean(item.required)}
                                                                    onChange={(event) => updateQuestion(index, { required: event.target.checked })}
                                                                    className="h-4 w-4 accent-primary"
                                                                />
                                                                Required to apply
                                                            </label>
                                                            <button
                                                                type="button"
                                                                onClick={() => removeQuestion(index)}
                                                                disabled={input.screeningQuestions.length <= 1}
                                                                className="no-btn-hover inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-destructive transition-colors hover:!bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-40"
                                                                aria-label={`Remove screening question ${index + 1}`}
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                                Remove
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={addQuestion}
                                    disabled={input.screeningQuestions.length >= MAX_SCREENING_QUESTIONS}
                                    className="mt-4 w-full rounded-xl border-dashed hover:!border-primary/50 hover:!bg-primary/10 hover:!text-primary"
                                >
                                    <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                                    {input.screeningQuestions.length >= MAX_SCREENING_QUESTIONS
                                        ? 'Maximum 5 questions reached'
                                        : 'Add screening question'}
                                </Button>
                            </FormSection>

                            <Button
                                type="submit"
                                disabled={loading || isLoadingCompanies || isLoadingJob || companies.length === 0}
                                className="h-11 w-full rounded-xl font-semibold hover:!bg-primary/90"
                            >
                                {loading || isLoadingJob ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                                {isLoadingJob
                                    ? 'Loading job details…'
                                    : loading
                                        ? (isEditing ? 'Updating…' : 'Publishing…')
                                        : (isEditing ? 'Update job' : 'Publish job')}
                            </Button>

                            {companies.length === 0 && !isLoadingCompanies ? (
                                <p className="text-center text-sm text-destructive">
                                    Please register a company first.{' '}
                                    <Link to="/employer/companies" className="font-semibold underline">Create company</Link>
                                </p>
                            ) : null}
                        </div>

                        {/* Live preview / summary */}
                        <aside className="space-y-4 lg:sticky lg:top-24">
                            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-foreground">Live preview</p>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                                        Draft
                                    </span>
                                </div>

                                <div className="mt-4 flex items-start gap-3">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/5 text-primary">
                                        <Building2 className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0">
                                        <h3 className="truncate text-base font-bold text-foreground">
                                            {input.title.trim() || (isInternship
                                                ? 'Your internship profile'
                                                : isFreelance
                                                    ? 'Your freelance job title'
                                                    : 'Your job title')}
                                        </h3>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {selectedCompany?.name || 'Your company'}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                                        {input.opportunityType}
                                    </span>
                                    <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                                        {isInternship
                                            ? `Internship · ${input.jobType}`
                                            : isFreelance
                                                ? 'Freelance · Contract'
                                                : input.jobType}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
                                        {WorkModeIcon ? <WorkModeIcon className="h-3 w-3" aria-hidden="true" /> : null}
                                        {input.workMode}
                                    </span>
                                </div>

                                <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted-foreground">
                                    {(isInternship
                                        ? input.responsibilities.trim()
                                        : isFreelance
                                            ? input.scopeOfWork.trim()
                                            : input.description.trim())
                                        || (isInternship
                                            ? "Your intern's responsibilities will appear here."
                                            : isFreelance
                                                ? 'Your scope of work will appear here.'
                                                : 'Your job description will appear here.')}
                                </p>

                                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
                                    {isInternship ? (
                                        <>
                                            <div className="rounded-xl border border-border bg-background p-2.5">
                                                <dt className="flex items-center gap-1 text-muted-foreground">
                                                    <IndianRupee className="h-3 w-3" aria-hidden="true" />
                                                    Stipend
                                                </dt>
                                                <dd className="mt-1 font-semibold text-foreground">
                                                    {input.stipendType === 'Paid'
                                                        ? (hasValidStipend
                                                            ? `₹${Math.round(stipendNumber).toLocaleString('en-IN')}/mo`
                                                            : 'Not set')
                                                        : 'Unpaid'}
                                                </dd>
                                            </div>
                                            <div className="rounded-xl border border-border bg-background p-2.5">
                                                <dt className="flex items-center gap-1 text-muted-foreground">
                                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                                    Duration
                                                </dt>
                                                <dd className="mt-1 font-semibold text-foreground">
                                                    {input.internshipDuration} {input.internshipDuration === '1' ? 'month' : 'months'}
                                                </dd>
                                            </div>
                                        </>
                                    ) : isFreelance ? (
                                        <>
                                            <div className="rounded-xl border border-border bg-background p-2.5">
                                                <dt className="flex items-center gap-1 text-muted-foreground">
                                                    <IndianRupee className="h-3 w-3" aria-hidden="true" />
                                                    Budget
                                                </dt>
                                                <dd className="mt-1 truncate font-semibold text-foreground">{budgetPreviewLabel}</dd>
                                            </div>
                                            <div className="rounded-xl border border-border bg-background p-2.5">
                                                <dt className="flex items-center gap-1 text-muted-foreground">
                                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                                    Completion time
                                                </dt>
                                                <dd className="mt-1 font-semibold text-foreground">{completionLabel}</dd>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className="rounded-xl border border-border bg-background p-2.5">
                                                <dt className="flex items-center gap-1 text-muted-foreground">
                                                    <IndianRupee className="h-3 w-3" aria-hidden="true" />
                                                    CTC
                                                </dt>
                                                <dd className="mt-1 font-semibold text-foreground">
                                                    {hasValidCtc ? `₹${Number(input.salaryLpa).toFixed(1).replace(/\.0$/, '')} LPA` : 'Not set'}
                                                </dd>
                                            </div>
                                            <div className="rounded-xl border border-border bg-background p-2.5">
                                                <dt className="flex items-center gap-1 text-muted-foreground">
                                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                                    Experience
                                                </dt>
                                                <dd className="mt-1 font-semibold text-foreground">
                                                    {Number.isFinite(previewExperience) && input.experience !== ''
                                                        ? `${previewExperience}+ yrs`
                                                        : 'Not set'}
                                                </dd>
                                            </div>
                                        </>
                                    )}
                                    <div className="rounded-xl border border-border bg-background p-2.5">
                                        <dt className="flex items-center gap-1 text-muted-foreground">
                                            <Users className="h-3 w-3" aria-hidden="true" />
                                            Openings
                                        </dt>
                                        <dd className="mt-1 font-semibold text-foreground">{input.position || '—'}</dd>
                                    </div>
                                    <div className="rounded-xl border border-border bg-background p-2.5">
                                        <dt className="flex items-center gap-1 text-muted-foreground">
                                            <MapPin className="h-3 w-3" aria-hidden="true" />
                                            Location
                                        </dt>
                                        <dd className="mt-1 truncate font-semibold text-foreground">{input.location.trim() || 'Not set'}</dd>
                                    </div>
                                </dl>

                                {isInternship || isFreelance ? (
                                    <div className="mt-2 rounded-xl border border-border bg-background p-2.5 text-xs">
                                        <p className="flex items-center gap-1 text-muted-foreground">
                                            <CalendarDays className="h-3 w-3" aria-hidden="true" />
                                            {isFreelance ? 'Job start date' : 'Start date'}
                                        </p>
                                        <p className="mt-1 font-semibold text-foreground">{startWindowLabel}</p>
                                    </div>
                                ) : null}

                                {input.skills.length > 0 ? (
                                    <div className="mt-4">
                                        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                            <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                            Skills
                                        </p>
                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                            {input.skills.slice(0, 8).map((skill) => (
                                                <span key={skill} className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-foreground">
                                                    {skill}
                                                </span>
                                            ))}
                                            {input.skills.length > 8 ? (
                                                <span className="text-[11px] text-muted-foreground">+{input.skills.length - 8} more</span>
                                            ) : null}
                                        </div>
                                    </div>
                                ) : null}

                                {input.perks.length > 0 ? (
                                    <div className="mt-4">
                                        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                            Perks
                                        </p>
                                        <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                                            {input.perks.slice(0, 4).map((perk) => (
                                                <li key={perk} className="flex items-center gap-1.5">
                                                    <Check className="h-3 w-3 shrink-0 text-success" aria-hidden="true" />
                                                    <span className="truncate">{perk}</span>
                                                </li>
                                            ))}
                                            {input.perks.length > 4 ? (
                                                <li className="text-[11px]">+{input.perks.length - 4} more perks</li>
                                            ) : null}
                                        </ul>
                                    </div>
                                ) : null}

                                <div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs">
                                    <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                        Screening questions
                                    </span>
                                    <span className="font-semibold text-foreground">{questionsCount}</span>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                <div className="flex items-center gap-2">
                                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Users className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <p className="text-sm font-semibold text-foreground">Tips for a strong post</p>
                                </div>
                                <ul className="mt-3 space-y-2 text-xs leading-5 text-muted-foreground">
                                    <li className="flex gap-2">
                                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                                        {isInternship
                                            ? 'Mention a clear start window and duration.'
                                            : isFreelance
                                                ? 'Set a realistic scope, timeline, and budget.'
                                                : 'Keep the title specific, like \u201cReact Developer\u201d.'}
                                    </li>
                                    <li className="flex gap-2">
                                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                                        List only must-have skills to widen your talent pool.
                                    </li>
                                    <li className="flex gap-2">
                                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                                        Use screening questions to filter unqualified applicants.
                                    </li>
                                </ul>
                            </div>
                        </aside>
                    </div>
                </form>
            </main>
        </>
    );
};

export default EmployerPostJob;
