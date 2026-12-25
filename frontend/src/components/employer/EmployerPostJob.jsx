import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useNavigate } from 'react-router-dom';
import {
    BadgeCheck,
    Briefcase,
    Building,
    Building2,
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
import EmployerNavbar from './EmployerNavbar';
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
    skills: [],
    candidatePreferences: [],
    perks: [],
    screeningQuestions: [{ question: DEFAULT_QUESTION, required: true }],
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
    const [input, setInput] = useState(emptyJob);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isLoadingCompanies, setIsLoadingCompanies] = useState(true);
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
                if (nextCompanies.length > 0) {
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
    }, [api]);

    const setField = (name, value) => {
        setInput((current) => ({ ...current, [name]: value }));
    };

    const changeEventHandler = (event) => {
        const { name, value } = event.target;
        setField(name, value);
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
        if (input.title.trim().length < 2) return 'Please enter a job title.';
        if (!input.location.trim()) return 'Please add the job location (or "Remote").';
        if (input.skills.length === 0) return 'Please add at least one required skill.';
        if (input.description.trim().length < 10) return 'Please add a job description (at least 10 characters).';
        const experience = Number(input.experience);
        if (input.experience === '' || !Number.isFinite(experience) || experience < 0) {
            return 'Please enter valid minimum experience (0 for freshers).';
        }
        const openings = Number(input.position);
        if (!Number.isInteger(openings) || openings < 1) return 'Number of openings must be at least 1.';
        const ctc = Number(input.salaryLpa);
        if (input.salaryLpa === '' || !Number.isFinite(ctc) || ctc <= 0) return 'Please enter a valid CTC in LPA.';
        if (!JOB_TYPES.includes(input.jobType)) return 'Please select a job type.';
        if (!WORK_MODES.some((mode) => mode.value === input.workMode)) return 'Please select a work mode.';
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
            const annualCtc = Math.round(Number(input.salaryLpa) * 100000);
            const payload = {
                title: input.title.trim(),
                companyId: input.companyId,
                location: input.location.trim(),
                description: input.description.trim(),
                skills: input.skills,
                requirements: input.skills.join(','),
                candidatePreferences: input.candidatePreferences,
                experience: Number(input.experience),
                position: Number(input.position),
                jobType: input.jobType,
                opportunityType: input.opportunityType,
                workMode: input.workMode,
                salary: annualCtc,
                incentive: input.incentive.trim(),
                perks: input.perks,
                screeningQuestions: input.screeningQuestions.map((item) => ({
                    question: item.question.trim(),
                    required: Boolean(item.required),
                })),
            };
            const res = await api.post(`${JOB_API_END_POINT}/post`, payload);
            if (res.data.success) {
                toast.success(res.data.message || 'Job posted.');
                navigate('/employer/jobs');
            } else {
                toast.error(res.data.message || 'Failed to post job');
            }
        } catch (error) {
            toast.error(error.message || 'Failed to post job');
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

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7">
                    <p className="text-sm font-semibold text-primary">Employer hiring</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">Post Job, Internship or Freelance job</h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Share the role, pay and perks, and add up to 5 screening questions to find the right candidates faster.
                    </p>
                </section>

                <form onSubmit={submitHandler} noValidate>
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
                                                onClick={() => setField('opportunityType', option.value)}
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

                            {/* 2. Job details */}
                            <FormSection
                                icon={Briefcase}
                                title="Job details"
                                description="Core information candidates see on the job post."
                            >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <Label htmlFor="employer-job-title">Job title<RequiredMark /></Label>
                                        <Input
                                            id="employer-job-title"
                                            name="title"
                                            value={input.title}
                                            onChange={changeEventHandler}
                                            placeholder="e.g. Frontend Developer"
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

                            {/* 3. Salary and perks */}
                            <FormSection
                                icon={Gift}
                                title="Salary & perks"
                                description="Be transparent about pay and benefits to attract better applicants."
                            >
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

                                    <div>
                                        <Label htmlFor="employer-job-incentive">Incentive</Label>
                                        <Input
                                            id="employer-job-incentive"
                                            name="incentive"
                                            value={input.incentive}
                                            onChange={changeEventHandler}
                                            placeholder="e.g. Up to ₹1L annual performance bonus"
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
                                                placeholder="e.g. 5 days work week, Health insurance"
                                                suggestions={PERK_OPTIONS}
                                                maxItems={MAX_PERKS}
                                                hint="Pick from the suggestions or type your own perk, then press Enter."
                                            />
                                        </div>
                                    </div>
                                </div>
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

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <Button
                                    type="submit"
                                    disabled={loading || isLoadingCompanies || companies.length === 0}
                                    className="h-11 flex-1 rounded-xl font-semibold hover:!bg-primary/90"
                                >
                                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                                    {loading ? 'Publishing…' : 'Publish job'}
                                </Button>
                                <Button asChild variant="outline" className="h-11 rounded-xl sm:w-48">
                                    <Link to="/employer/companies">Manage companies</Link>
                                </Button>
                            </div>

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
                                            {input.title.trim() || 'Your job title'}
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
                                        {input.jobType}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary/10 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
                                        {WorkModeIcon ? <WorkModeIcon className="h-3 w-3" aria-hidden="true" /> : null}
                                        {input.workMode}
                                    </span>
                                </div>

                                <p className="mt-3 line-clamp-3 text-xs leading-5 text-muted-foreground">
                                    {input.description.trim() || 'Your job description will appear here.'}
                                </p>

                                <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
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
                                        Keep the title specific, like &ldquo;React Developer&rdquo;.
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
        </div>
    );
};

export default EmployerPostJob;
