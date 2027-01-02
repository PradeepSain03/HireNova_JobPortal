import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft,
    CalendarClock,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Eye,
    FileText,
    GraduationCap,
    Languages,
    Loader2,
    Mail,
    Phone,
    Search,
    UserRound,
    Video,
    X,
    XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { cn } from '@/lib/utils';
import useApi from '@/hooks/useApi';
import { APPLICATION_API_END_POINT } from '@/utils/constant';

const INTERVIEW_STATUS_STYLES = {
    scheduled: 'bg-info/10 text-info',
    completed: 'bg-success/10 text-success',
    cancelled: 'bg-destructive/10 text-destructive',
};

const INTERVIEW_MODES = ['Video Call', 'Phone Call', 'In Person'];

const STATUS_FILTER_OPTIONS = [
    { value: 'all', label: 'All Statuses' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'completed', label: 'Completed' },
];

const MODE_FILTER_OPTIONS = [
    { value: 'all', label: 'All Modes' },
    ...INTERVIEW_MODES.map((mode) => ({ value: mode, label: mode })),
];

const PAGE_SIZE = 6;

const getInterviewStatus = (interview) => {
    if (!interview?.scheduledAt) return '';
    const storedStatus = String(interview.status || '').trim().toLowerCase();
    if (storedStatus === 'cancelled') return 'cancelled';
    if (storedStatus === 'completed') return 'completed';
    const scheduledTime = new Date(interview.scheduledAt).getTime();
    if (!Number.isNaN(scheduledTime) && scheduledTime <= Date.now()) return 'completed';
    return 'scheduled';
};

const getApplicantName = (applicant) => {
    const name = [applicant?.fullname, applicant?.lastName].filter(Boolean).join(' ').trim();
    return name || 'Candidate';
};

const getInitials = (name = '') => (
    name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('') || 'C'
);

const multiValue = (value) => {
    if (Array.isArray(value)) return value.map((item) => String(item || '').trim()).filter(Boolean);
    if (!value) return [];
    return String(value).split(',').map((item) => item.trim()).filter(Boolean);
};

const getResumeList = (applicant, application) => {
    const selectedResume = application?.resume;
    if (selectedResume?.url) return [selectedResume];
    const savedResumes = Array.isArray(applicant?.profile?.resumes) ? applicant.profile.resumes : [];
    if (savedResumes.length > 0) return savedResumes;
    if (applicant?.profile?.resume) {
        return [{
            url: applicant.profile.resume,
            originalName: applicant.profile.resumeOriginalName || 'Resume',
        }];
    }
    return [];
};

const normalizeUrl = (value = '') => {
    const url = String(value || '').trim();
    if (!url) return '';
    return /^(https?:\/\/|mailto:|tel:)/i.test(url) ? url : `https://${url}`;
};

const isWebLink = (value = '') => /^(https?:\/\/|www\.)/i.test(String(value).trim());

const truncateLink = (value = '', maxWords = 10, maxChars = 70) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    const words = raw.split(/\s+/);
    let result = words.length > maxWords
        ? `${words.slice(0, maxWords).join(' ')}...`
        : raw;
    if (result.length > maxChars) {
        result = `${result.slice(0, maxChars).trimEnd()}...`;
    }
    return result;
};

const formatInterviewDate = (value) => {
    if (!value) return 'Date not set';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date not set';
    return date.toLocaleString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
};

const formatDate = (value) => {
    if (!value) return 'Not specified';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Not specified' : date.toLocaleDateString();
};

const getPageNumbers = (currentPage, totalPages) => {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    return Array.from({ length: 5 }, (_, index) => start + index);
};

const DetailField = ({ label, value, children, className = '' }) => {
    const isEmpty = Array.isArray(value)
        ? value.length === 0
        : value === null || value === undefined || String(value).trim() === '';

    return (
        <div className={cn('min-w-0', className)}>
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words text-sm text-foreground">
                {children || (!isEmpty ? (Array.isArray(value) ? value.join(', ') : value) : (
                    <span className="text-muted-foreground">Not specified</span>
                ))}
            </dd>
        </div>
    );
};

const EmployerInterviews = () => {
    const api = useApi();
    const [candidates, setCandidates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [cancellingId, setCancellingId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [modeFilter, setModeFilter] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedApplicationId, setSelectedApplicationId] = useState('');
    const viewedRequestsRef = useRef(new Set());

    const selectedCandidate = candidates.find((item) => item._id === selectedApplicationId) || null;

    // The first time the candidate profile is opened, mark a pending application as viewed.
    useEffect(() => {
        if (!selectedApplicationId) return;
        const applicationId = String(selectedApplicationId);
        if (viewedRequestsRef.current.has(applicationId)) return;
        viewedRequestsRef.current.add(applicationId);

        const markViewed = async () => {
            try {
                const res = await api.post(`${APPLICATION_API_END_POINT}/view/${applicationId}`);
                if (res.data?.success && res.data.updated) {
                    setCandidates((current) => current.map((item) => (
                        item._id === applicationId
                            ? {
                                ...item,
                                status: res.data.status || 'viewed',
                                viewedAt: res.data.viewedAt || item.viewedAt || null,
                            }
                            : item
                    )));
                }
            } catch (viewError) {
                viewedRequestsRef.current.delete(applicationId);
            }
        };

        markViewed();
    }, [api, selectedApplicationId]);

    const filteredCandidates = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return candidates
            .filter((item) => {
                const applicant = item?.applicant || {};
                const interviewStatus = getInterviewStatus(item?.interview);
                if (statusFilter !== 'all' && interviewStatus !== statusFilter) return false;
                if (modeFilter !== 'all' && item?.interview?.mode !== modeFilter) return false;
                if (!query) return true;

                const name = getApplicantName(applicant).toLowerCase();
                const email = String(applicant.email || '').toLowerCase();
                const jobTitle = String(item?.job?.title || '').toLowerCase();
                const location = String(item?.interview?.location || '').toLowerCase();
                return name.includes(query)
                    || email.includes(query)
                    || jobTitle.includes(query)
                    || location.includes(query);
            })
            .sort((first, second) => {
                const firstStatus = getInterviewStatus(first?.interview);
                const secondStatus = getInterviewStatus(second?.interview);
                if (firstStatus !== secondStatus) return firstStatus === 'scheduled' ? -1 : 1;
                const firstTime = new Date(first?.interview?.scheduledAt || 0).getTime();
                const secondTime = new Date(second?.interview?.scheduledAt || 0).getTime();
                return firstStatus === 'completed' ? secondTime - firstTime : firstTime - secondTime;
            });
    }, [candidates, searchQuery, statusFilter, modeFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredCandidates.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedCandidates = filteredCandidates.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );
    const startItem = filteredCandidates.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const endItem = Math.min(safePage * PAGE_SIZE, filteredCandidates.length);
    const hasActiveFilters = Boolean(searchQuery.trim())
        || statusFilter !== 'all'
        || modeFilter !== 'all';

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, modeFilter]);

    const clearFilters = () => {
        setSearchQuery('');
        setStatusFilter('all');
        setModeFilter('all');
        setCurrentPage(1);
    };

    const handleCancelInterview = async (applicationId) => {
        if (!applicationId || cancellingId) return;
        try {
            setCancellingId(applicationId);
            const res = await api.post(`${APPLICATION_API_END_POINT}/interview/${applicationId}/cancel`);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to cancel interview.');
            setCandidates((current) => current.filter((item) => item._id !== applicationId));
            setSelectedApplicationId((current) => (current === applicationId ? '' : current));
            toast.success(res.data.message || 'Interview cancelled successfully.');
        } catch (cancelError) {
            toast.error(cancelError.message || 'Unable to cancel interview.');
        } finally {
            setCancellingId('');
        }
    };

    useEffect(() => {
        let cancelled = false;

        const fetchInterviews = async () => {
            try {
                setIsLoading(true);
                setError('');
                const res = await api.get(`${APPLICATION_API_END_POINT}/employer/interviews`);
                if (!res.data?.success) {
                    throw new Error(res.data?.message || 'Unable to load interview candidates.');
                }
                if (cancelled) return;

                const list = Array.isArray(res.data.candidates) ? res.data.candidates : [];
                setCandidates(list);
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load interview candidates.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchInterviews();
        return () => { cancelled = true; };
    }, [api, reloadKey]);

    const renderCandidateDialog = (application) => {
        const applicant = application?.applicant || {};
        const profile = applicant.profile || {};
        const applicantName = getApplicantName(applicant);
        const interview = application?.interview || {};
        const interviewStatus = getInterviewStatus(interview);
        const resumes = getResumeList(applicant, application);
        const screeningAnswers = Array.isArray(application?.screeningAnswers) ? application.screeningAnswers : [];
        const skills = multiValue(profile.skills);
        const languages = multiValue(profile.languages);
        const isCancelling = cancellingId === application?._id;
        const location = String(interview.location || '').trim();

        return (
            <div className="space-y-4">
                <div className="flex flex-col gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:flex-row sm:items-start">
                    <Avatar className="h-16 w-16 shrink-0 border border-border bg-primary/10">
                        {profile.profilePhoto ? <AvatarImage src={profile.profilePhoto} alt="" className="object-cover" /> : null}
                        <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
                            {getInitials(applicantName)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate text-xl font-semibold text-foreground">{applicantName}</h2>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5">
                                <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {applicant.email || 'Not specified'}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {applicant.phoneNumber || 'Not specified'}
                            </span>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                                {application?.job?.title || 'Role not specified'}
                            </span>
                            <span className="text-xs text-muted-foreground">
                                Applied on {formatDate(application?.createdAt)}
                            </span>
                        </div>
                    </div>
                </div>

                <section className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
                            Interview details
                        </h3>
                        <span
                            className={cn(
                                'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
                                INTERVIEW_STATUS_STYLES[interviewStatus],
                            )}
                        >
                            {interviewStatus}
                        </span>
                    </div>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                        <DetailField label="Date & time" value={formatInterviewDate(interview.scheduledAt)} />
                        <DetailField label="Mode" value={interview.mode} />
                        <DetailField label="Meeting link / location" value={location}>
                            {location ? (
                                isWebLink(location) ? (
                                    <a
                                        href={normalizeUrl(location)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                                    >
                                        {location}
                                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    </a>
                                ) : location
                            ) : null}
                        </DetailField>
                        <DetailField label="Notes" value={interview.notes} />
                    </dl>
                    {interviewStatus === 'scheduled' ? (
                        <div className="mt-4 flex justify-end border-t border-primary/15 pt-3">
                            <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                className="gap-1.5"
                                disabled={isCancelling}
                                onClick={() => handleCancelInterview(application._id)}
                            >
                                {isCancelling ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                Cancel Interview
                            </Button>
                        </div>
                    ) : null}
                </section>

                <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
                        Candidate details
                    </h3>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                        <DetailField label="Full name" value={applicantName} />
                        <DetailField label="Email" value={applicant.email} />
                        <DetailField label="Contact number" value={applicant.phoneNumber} />
                        <DetailField label="Current city" value={profile.location} />
                        <DetailField label="Gender" value={multiValue(profile.gender)} />
                        <DetailField label="Languages" value={languages} />
                        <DetailField label="Designation" value={profile.designation} />
                        <DetailField label="Experience" value={profile.experience} />
                        <DetailField label="Current company" value={profile.currentCompany} />
                        <DetailField label="Work mode" value={profile.workMode} />
                        <DetailField label="Skills" value={skills} />
                        <DetailField label="Education" value={profile.education} />
                        <DetailField label="Bio" value={profile.bio} className="sm:col-span-2" />
                    </dl>
                </section>

                <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <GraduationCap className="h-4 w-4 text-primary" aria-hidden="true" />
                        Education details
                    </h3>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                        <DetailField label="College name" value={profile.collegeName} />
                        <DetailField label="Stream" value={profile.stream} />
                        <DetailField label="College start year" value={profile.startYear} />
                        <DetailField label="College end year" value={profile.endYear} />
                    </dl>
                </section>

                <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
                        Resume
                    </h3>
                    {resumes.length > 0 ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                            {resumes.map((resume, index) => (
                                resume?.url ? (
                                    <Button key={`${resume.url}-${index}`} asChild variant="outline" size="sm" className="gap-1.5">
                                        <a href={resume.url} target="_blank" rel="noopener noreferrer">
                                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                            {resume.originalName || `Resume ${index + 1}`}
                                        </a>
                                    </Button>
                                ) : null
                            ))}
                        </div>
                    ) : (
                        <p className="mt-2 text-sm text-muted-foreground">No resume uploaded.</p>
                    )}
                </section>

                {screeningAnswers.length > 0 ? (
                    <section className="rounded-xl border border-border bg-muted/20 p-4">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <Languages className="h-4 w-4 text-primary" aria-hidden="true" />
                            Screening answers
                        </h3>
                        <div className="mt-3 space-y-3">
                            {screeningAnswers.map((entry, answerIndex) => (
                                <div key={`${entry.question}-${answerIndex}`}>
                                    <p className="text-xs font-medium text-muted-foreground">{entry.question}</p>
                                    <p className="mt-0.5 whitespace-pre-line text-sm text-foreground">{entry.answer}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                ) : null}
            </div>
        );
    };

    return (
        <>
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7">
                    <Link
                        to="/employer/dashboard"
                        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back to dashboard
                    </Link>
                    <p className="mt-5 text-sm font-semibold text-primary">Employer interviews</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">Interview Candidates</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        {isLoading
                            ? 'Loading scheduled interviews…'
                            : `${candidates.length} ${candidates.length === 1 ? 'candidate has' : 'candidates have'} a scheduled or completed interview.`}
                    </p>
                </section>

                {error ? (
                    <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-6 text-center">
                        <p className="text-sm text-destructive">{error}</p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-4"
                            onClick={() => setReloadKey((key) => key + 1)}
                        >
                            Try again
                        </Button>
                    </div>
                ) : isLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-12 text-muted-foreground" role="status">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Loading interview candidates…
                    </div>
                ) : candidates.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                        <CalendarClock className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
                        <h2 className="mt-3 text-lg font-semibold">No interviews scheduled</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Shortlist a candidate and schedule an interview to see them here.
                        </p>
                    </div>
                ) : (
                    <>
                        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(2,minmax(0,1fr))]">
                                <div className="relative">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <Input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(event) => setSearchQuery(event.target.value)}
                                        placeholder="Search candidates, email, job, or location…"
                                        className="pl-9 pr-9"
                                        aria-label="Search interview candidates"
                                        autoComplete="off"
                                    />
                                    {searchQuery ? (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery('')}
                                            aria-label="Clear search"
                                            className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                        >
                                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    ) : null}
                                </div>

                                <select
                                    value={statusFilter}
                                    onChange={(event) => setStatusFilter(event.target.value)}
                                    aria-label="Filter interviews by status"
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                    {STATUS_FILTER_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>

                                <select
                                    value={modeFilter}
                                    onChange={(event) => setModeFilter(event.target.value)}
                                    aria-label="Filter interviews by mode"
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                    {MODE_FILTER_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                <p>
                                    Showing <span className="font-semibold text-foreground">{filteredCandidates.length}</span>
                                    {' '}of <span className="font-semibold text-foreground">{candidates.length}</span>
                                    {' '}{candidates.length === 1 ? 'interview' : 'interviews'}
                                </p>
                                {hasActiveFilters ? (
                                    <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                                        Clear filters
                                    </Button>
                                ) : null}
                            </div>
                        </section>

                        {filteredCandidates.length === 0 ? (
                            <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-10 text-center shadow-sm">
                                <Search className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden="true" />
                                <h2 className="mt-3 text-lg font-semibold">No interviews match your filters</h2>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Try a different search phrase or clear the selected filters.
                                </p>
                                {hasActiveFilters ? (
                                    <Button type="button" variant="outline" className="mt-4" onClick={clearFilters}>
                                        Clear filters
                                    </Button>
                                ) : null}
                            </div>
                        ) : (
                            <>
                                <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
                                    <table className="w-full min-w-[1040px] text-left text-sm">
                                        <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                                            <tr>
                                                <th className="px-4 py-3 font-semibold">Candidate</th>
                                                <th className="px-4 py-3 font-semibold">Interview Date</th>
                                                <th className="px-4 py-3 font-semibold">Mode</th>
                                                <th className="px-4 py-3 font-semibold">Link / Location</th>
                                                <th className="px-4 py-3 font-semibold">Status</th>
                                                <th className="px-4 py-3 text-right font-semibold">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {paginatedCandidates.map((item) => {
                                                const applicant = item?.applicant || {};
                                                const applicantName = getApplicantName(applicant);
                                                const role = item?.job?.title || applicant?.profile?.designation || 'Role not specified';
                                                const interview = item?.interview || {};
                                                const interviewStatus = getInterviewStatus(interview);
                                                const location = String(interview.location || '').trim();
                                                const isCancelling = cancellingId === item._id;

                                                return (
                                                    <tr key={item._id} className="align-top">
                                                        <td className="px-4 py-4">
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                <Avatar className="h-10 w-10 shrink-0 border border-border bg-primary/10">
                                                                    {applicant?.profile?.profilePhoto ? (
                                                                        <AvatarImage src={applicant.profile.profilePhoto} alt="" className="object-cover" />
                                                                    ) : null}
                                                                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                                                        {getInitials(applicantName)}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                <div className="min-w-0">
                                                                    <p className="font-semibold text-foreground">{applicantName}</p>
                                                                    <p className="text-xs text-muted-foreground">{role}</p>
                                                                    {applicant?.email ? (
                                                                        <p className="text-xs text-muted-foreground">{applicant.email}</p>
                                                                    ) : null}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-4 text-muted-foreground">
                                                            <span className="inline-flex items-start gap-2">
                                                                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                                                <span>{formatInterviewDate(interview.scheduledAt)}</span>
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-4 text-muted-foreground">
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                                {interview.mode || 'Not specified'}
                                                            </span>
                                                        </td>
                                                        <td className="max-w-[240px] px-4 py-4 text-muted-foreground">
                                                            {location ? (
                                                                isWebLink(location) ? (
                                                                    <a
                                                                        href={normalizeUrl(location)}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        title={location}
                                                                        className="inline-flex max-w-full items-start gap-1 text-primary hover:underline"
                                                                    >
                                                                        <span className="break-words">{truncateLink(location)}</span>
                                                                        <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                                    </a>
                                                                ) : (
                                                                    <span title={location} className="block break-words">
                                                                        {truncateLink(location)}
                                                                    </span>
                                                                )
                                                            ) : (
                                                                'Not specified'
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-4">
                                                            <span
                                                                className={cn(
                                                                    'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
                                                                    INTERVIEW_STATUS_STYLES[interviewStatus],
                                                                )}
                                                            >
                                                                {interviewStatus}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-4">
                                                            <div className="flex items-center justify-end gap-2">
                                                                <Button
                                                                    type="button"
                                                                    variant="outline"
                                                                    size="icon"
                                                                    className="h-8 w-8"
                                                                    title="View details"
                                                                    aria-label={`View details for ${applicantName}`}
                                                                    onClick={() => setSelectedApplicationId(item._id)}
                                                                >
                                                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                                </Button>
                                                                {interviewStatus === 'scheduled' ? (
                                                                    <Button
                                                                        type="button"
                                                                        variant="destructive"
                                                                        size="icon"
                                                                        className="h-8 w-8"
                                                                        title="Cancel interview"
                                                                        aria-label={`Cancel interview for ${applicantName}`}
                                                                        disabled={isCancelling}
                                                                        onClick={() => handleCancelInterview(item._id)}
                                                                    >
                                                                        {isCancelling ? (
                                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                                        ) : (
                                                                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                                                        )}
                                                                    </Button>
                                                                ) : null}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm sm:flex-row">
                                    <p className="text-xs text-muted-foreground">
                                        Showing <span className="font-semibold text-foreground">{startItem}</span>
                                        {' '}–{' '}
                                        <span className="font-semibold text-foreground">{endItem}</span>
                                        {' '}of{' '}
                                        <span className="font-semibold text-foreground">{filteredCandidates.length}</span>
                                        {' '}{filteredCandidates.length === 1 ? 'interview' : 'interviews'}
                                    </p>

                                    {totalPages > 1 ? (
                                        <nav className="flex items-center gap-1.5" aria-label="Interview candidates pagination">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="gap-1"
                                                disabled={safePage <= 1}
                                                onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
                                            >
                                                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                                Previous
                                            </Button>
                                            {getPageNumbers(safePage, totalPages).map((pageNumber) => (
                                                <button
                                                    key={pageNumber}
                                                    type="button"
                                                    onClick={() => setCurrentPage(pageNumber)}
                                                    aria-label={`Go to page ${pageNumber}`}
                                                    aria-current={pageNumber === safePage ? 'page' : undefined}
                                                    className={cn(
                                                        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors',
                                                        pageNumber === safePage
                                                            ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                                    )}
                                                >
                                                    {pageNumber}
                                                </button>
                                            ))}
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="gap-1"
                                                disabled={safePage >= totalPages}
                                                onClick={() => setCurrentPage(Math.min(totalPages, safePage + 1))}
                                            >
                                                Next
                                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                            </Button>
                                        </nav>
                                    ) : null}
                                </div>
                            </>
                        )}
                    </>
                )}
            </main>

            <Dialog
                open={Boolean(selectedCandidate)}
                onOpenChange={(open) => { if (!open) setSelectedApplicationId(''); }}
            >
                <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
                    {selectedCandidate ? (
                        <>
                            <DialogHeader>
                                <DialogTitle>Candidate details</DialogTitle>
                                <DialogDescription>
                                    Candidate profile and interview details.
                                </DialogDescription>
                            </DialogHeader>
                            {renderCandidateDialog(selectedCandidate)}
                        </>
                    ) : null}
                </DialogContent>
            </Dialog>
        </>
    );
};

export default EmployerInterviews;
