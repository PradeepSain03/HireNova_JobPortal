import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft,
    Bookmark,
    Briefcase,
    CalendarDays,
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
    Trash2,
    UserRound,
    X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { cn } from '@/lib/utils';
import useApi from '@/hooks/useApi';
import { APPLICATION_API_END_POINT } from '@/utils/constant';

const PAGE_SIZE = 4;

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest saved first' },
    { value: 'oldest', label: 'Oldest saved first' },
    { value: 'az', label: 'Name A–Z' },
    { value: 'za', label: 'Name Z–A' },
];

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

const getResumeList = (applicant, context) => {
    const selectedResume = context?.resume || context?.application?.resume;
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

const formatDate = (value) => {
    if (!value) return 'Recently';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Recently';
    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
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

const EmployerTalentBookmarks = () => {
    const api = useApi();
    const [bookmarks, setBookmarks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);
    const [removingId, setRemovingId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [jobFilter, setJobFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedBookmarkId, setSelectedBookmarkId] = useState('');
    const viewedRequestsRef = useRef(new Set());

    const selectedBookmark = bookmarks.find((item) => item._id === selectedBookmarkId) || null;

    // The first time the candidate profile is opened, mark a pending application as viewed.
    useEffect(() => {
        if (!selectedBookmark) return;
        const rawApplication = selectedBookmark.application;
        const applicationId = String(
            (rawApplication && typeof rawApplication === 'object' ? rawApplication._id : rawApplication) || '',
        );
        if (!applicationId || viewedRequestsRef.current.has(applicationId)) return;
        viewedRequestsRef.current.add(applicationId);

        const markViewed = async () => {
            try {
                const res = await api.post(`${APPLICATION_API_END_POINT}/view/${applicationId}`);
                if (res.data?.success && res.data.updated) {
                    setBookmarks((current) => current.map((item) => (
                        item._id === selectedBookmark._id
                            ? {
                                ...item,
                                application: rawApplication && typeof rawApplication === 'object'
                                    ? {
                                        ...rawApplication,
                                        status: res.data.status || 'viewed',
                                        viewedAt: res.data.viewedAt || null,
                                    }
                                    : item.application,
                            }
                            : item
                    )));
                }
            } catch (viewError) {
                viewedRequestsRef.current.delete(applicationId);
            }
        };

        markViewed();
    }, [api, selectedBookmark]);

    const jobFilterOptions = useMemo(() => {
        const titles = new Set(
            bookmarks.map((bookmark) => bookmark?.job?.title || 'Role not specified'),
        );
        return Array.from(titles).sort((first, second) => first.localeCompare(second));
    }, [bookmarks]);

    const filteredBookmarks = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return bookmarks
            .filter((bookmark) => {
                const jobTitle = bookmark?.job?.title || 'Role not specified';
                if (jobFilter !== 'all' && jobTitle !== jobFilter) return false;
                if (!query) return true;

                const applicant = bookmark?.applicant || {};
                const profile = applicant.profile || {};
                const searchable = [
                    getApplicantName(applicant),
                    applicant.email,
                    applicant.phoneNumber,
                    profile.designation,
                    profile.currentCompany,
                    profile.location,
                    profile.experience,
                    jobTitle,
                    multiValue(profile.skills).join(' '),
                ].map((value) => String(value || '').toLowerCase()).join(' ');
                return searchable.includes(query);
            })
            .sort((first, second) => {
                if (sortBy === 'newest') {
                    return new Date(second.createdAt || 0) - new Date(first.createdAt || 0);
                }
                if (sortBy === 'oldest') {
                    return new Date(first.createdAt || 0) - new Date(second.createdAt || 0);
                }
                const firstName = getApplicantName(first.applicant).toLowerCase();
                const secondName = getApplicantName(second.applicant).toLowerCase();
                if (sortBy === 'az') return firstName.localeCompare(secondName);
                if (sortBy === 'za') return secondName.localeCompare(firstName);
                return 0;
            });
    }, [bookmarks, searchQuery, jobFilter, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredBookmarks.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedBookmarks = filteredBookmarks.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );
    const startItem = filteredBookmarks.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const endItem = Math.min(safePage * PAGE_SIZE, filteredBookmarks.length);
    const hasActiveFilters = Boolean(searchQuery.trim())
        || jobFilter !== 'all'
        || sortBy !== 'newest';

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, jobFilter, sortBy]);

    const clearFilters = () => {
        setSearchQuery('');
        setJobFilter('all');
        setSortBy('newest');
        setCurrentPage(1);
    };

    useEffect(() => {
        let cancelled = false;

        const fetchBookmarks = async () => {
            try {
                setIsLoading(true);
                setError('');
                const res = await api.get(`${APPLICATION_API_END_POINT}/employer/bookmarks`);
                if (!res.data?.success) {
                    throw new Error(res.data?.message || 'Unable to load Talent Bookmarks.');
                }
                if (cancelled) return;
                setBookmarks(Array.isArray(res.data.bookmarks) ? res.data.bookmarks : []);
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load Talent Bookmarks.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchBookmarks();
        return () => { cancelled = true; };
    }, [api, reloadKey]);

    const handleRemove = async (bookmarkId) => {
        if (!bookmarkId || removingId) return;
        try {
            setRemovingId(bookmarkId);
            const res = await api.delete(`${APPLICATION_API_END_POINT}/employer/bookmarks/${bookmarkId}`);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to remove saved candidate.');
            setBookmarks((current) => current.filter((item) => item._id !== bookmarkId));
            setSelectedBookmarkId((current) => (current === bookmarkId ? '' : current));
            toast.success(res.data.message || 'Candidate removed from Talent Bookmarks.');
        } catch (removeError) {
            toast.error(removeError.message || 'Unable to remove saved candidate.');
        } finally {
            setRemovingId('');
        }
    };

    const renderCandidateDetails = (bookmark) => {
        const applicant = bookmark?.applicant || {};
        const profile = applicant.profile || {};
        const applicantName = getApplicantName(applicant);
        const application = bookmark?.application && typeof bookmark.application === 'object'
            ? bookmark.application
            : {};
        const resumes = getResumeList(applicant, bookmark);
        const screeningAnswers = Array.isArray(application.screeningAnswers) ? application.screeningAnswers : [];
        const skills = multiValue(profile.skills);
        const areasOfInterest = multiValue(profile.areasOfInterest);
        const languages = multiValue(profile.languages);
        const gender = multiValue(profile.gender);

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
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">
                                <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                                Talent Bookmark
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                                Saved on {formatDate(bookmark.createdAt)}
                            </span>
                        </div>
                    </div>
                </div>

                <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Briefcase className="h-4 w-4 text-primary" aria-hidden="true" />
                        Application context
                    </h3>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                        <DetailField label="Applied role" value={bookmark?.job?.title} />
                        <DetailField label="Job location" value={bookmark?.job?.location} />
                        <DetailField label="Application status" value={application.status} />
                        <DetailField label="Applied on" value={formatDate(application.createdAt)} />
                    </dl>
                </section>

                <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
                        Personal details
                    </h3>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                        <DetailField label="Full name" value={applicantName} />
                        <DetailField label="Email" value={applicant.email} />
                        <DetailField label="Contact number" value={applicant.phoneNumber} />
                        <DetailField label="Date of birth" value={profile.dateOfBirth} />
                        <DetailField label="Gender" value={gender} />
                        <DetailField label="Languages" value={languages} />
                        <DetailField label="Current city" value={profile.location} />
                        <DetailField label="Address" value={profile.address} />
                        <DetailField label="Bio" value={profile.bio} className="sm:col-span-2" />
                    </dl>
                </section>

                <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Briefcase className="h-4 w-4 text-primary" aria-hidden="true" />
                        Professional details
                    </h3>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                        <DetailField label="Profile type" value={profile.userType} />
                        <DetailField label="Experience" value={profile.experience} />
                        <DetailField label="Current company" value={profile.currentCompany} />
                        <DetailField label="Designation" value={profile.designation} />
                        <DetailField label="Work mode" value={profile.workMode} />
                        <DetailField label="Education" value={profile.education} />
                        <DetailField label="Skills" value={skills} />
                        <DetailField label="Areas of interest" value={areasOfInterest} />
                        <DetailField label="LinkedIn" value={profile.linkedin}>
                            {profile.linkedin ? (
                                <a
                                    href={normalizeUrl(profile.linkedin)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                                >
                                    {profile.linkedin}
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                </a>
                            ) : null}
                        </DetailField>
                        <DetailField label="Portfolio" value={profile.portfolio}>
                            {profile.portfolio ? (
                                <a
                                    href={normalizeUrl(profile.portfolio)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 break-all text-primary hover:underline"
                                >
                                    {profile.portfolio}
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                </a>
                            ) : null}
                        </DetailField>
                    </dl>
                </section>

                <section className="rounded-xl border border-border bg-muted/20 p-4">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <GraduationCap className="h-4 w-4 text-primary" aria-hidden="true" />
                        Education details
                    </h3>
                    <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                        <DetailField label="Student class" value={profile.studentClass} />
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
                        to="/employer/jobs"
                        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back to jobs
                    </Link>
                    <p className="mt-5 text-sm font-semibold text-primary">Employer talent</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">Talent Bookmarks</h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Saved candidate profiles you can revisit for current and future roles.
                    </p>
                    {!isLoading && !error ? (
                        <p className="mt-2 text-xs font-medium text-muted-foreground">
                            {bookmarks.length} {bookmarks.length === 1 ? 'saved candidate' : 'saved candidates'}
                        </p>
                    ) : null}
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
                        Loading Talent Bookmarks…
                    </div>
                ) : bookmarks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-sm">
                        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                            <Bookmark className="h-7 w-7" aria-hidden="true" />
                        </span>
                        <h2 className="mt-4 text-lg font-semibold">No saved candidates yet</h2>
                        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
                            Open a job&apos;s applicants and bookmark candidates to keep their details here for future opportunities.
                        </p>
                        <Button asChild className="mt-5 gap-2">
                            <Link to="/employer/jobs">
                                <Briefcase className="h-4 w-4" aria-hidden="true" />
                                Browse jobs
                            </Link>
                        </Button>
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
                                        placeholder="Search name, email, role, skills, or location…"
                                        className="pl-9 pr-9"
                                        aria-label="Search Talent Bookmarks"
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
                                    value={jobFilter}
                                    onChange={(event) => setJobFilter(event.target.value)}
                                    aria-label="Filter Talent Bookmarks by job role"
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                    <option value="all">All Job Roles</option>
                                    {jobFilterOptions.map((title) => (
                                        <option key={title} value={title}>{title}</option>
                                    ))}
                                </select>

                                <select
                                    value={sortBy}
                                    onChange={(event) => setSortBy(event.target.value)}
                                    aria-label="Sort Talent Bookmarks"
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                    {SORT_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                <p>
                                    Showing <span className="font-semibold text-foreground">{filteredBookmarks.length}</span>
                                    {' '}of <span className="font-semibold text-foreground">{bookmarks.length}</span>
                                    {' '}{bookmarks.length === 1 ? 'saved candidate' : 'saved candidates'}
                                </p>
                                {hasActiveFilters ? (
                                    <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                                        Clear filters
                                    </Button>
                                ) : null}
                            </div>
                        </section>

                        {filteredBookmarks.length === 0 ? (
                            <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-10 text-center shadow-sm">
                                <Search className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden="true" />
                                <h2 className="mt-3 text-lg font-semibold">No saved candidates match your filters</h2>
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
                                <ul className="mt-5 grid gap-4 lg:grid-cols-2">
                                    {paginatedBookmarks.map((bookmark) => {
                                        const applicant = bookmark?.applicant || {};
                                        const applicantName = getApplicantName(applicant);
                                        const skills = multiValue(applicant?.profile?.skills);
                                        const isRemoving = removingId === bookmark._id;

                                        return (
                                            <li
                                                key={bookmark._id}
                                                className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                                            >
                                                <div className="flex items-start gap-3">
                                                    <Avatar className="h-12 w-12 shrink-0 border border-border bg-primary/10">
                                                        {applicant?.profile?.profilePhoto ? (
                                                            <AvatarImage src={applicant.profile.profilePhoto} alt="" className="object-cover" />
                                                        ) : null}
                                                        <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                                                            {getInitials(applicantName)}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-base font-semibold text-foreground">{applicantName}</p>
                                                        <p className="truncate text-sm text-muted-foreground">
                                                            {applicant?.profile?.designation || bookmark?.job?.title || 'Candidate'}
                                                        </p>
                                                        {bookmark?.job?.title ? (
                                                            <p className="mt-1 inline-flex max-w-full items-center gap-1.5 text-xs text-muted-foreground">
                                                                <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                                <span className="truncate">{bookmark.job.title}</span>
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                </div>

                                                <div className="mt-4 grid gap-1.5 text-sm text-muted-foreground">
                                                    <span className="flex items-center gap-2">
                                                        <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                        <span className="truncate">{applicant.email || 'Email not specified'}</span>
                                                    </span>
                                                    <span className="flex items-center gap-2">
                                                        <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                        <span className="truncate">{applicant.phoneNumber || 'Contact not specified'}</span>
                                                    </span>
                                                    <span className="flex items-center gap-2 text-xs">
                                                        <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                        Saved on {formatDate(bookmark.createdAt)}
                                                    </span>
                                                </div>

                                                {skills.length > 0 ? (
                                                    <div className="mt-3 flex flex-wrap gap-1.5">
                                                        {skills.slice(0, 5).map((skill, index) => (
                                                            <span
                                                                key={`${skill}-${index}`}
                                                                className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                                                            >
                                                                {skill}
                                                            </span>
                                                        ))}
                                                        {skills.length > 5 ? (
                                                            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                                                                +{skills.length - 5}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                ) : null}

                                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="gap-1.5"
                                                        onClick={() => setSelectedBookmarkId(bookmark._id)}
                                                    >
                                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                        View Details
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                        title="Remove from Talent Bookmarks"
                                                        aria-label={`Remove ${applicantName} from Talent Bookmarks`}
                                                        disabled={isRemoving}
                                                        onClick={() => handleRemove(bookmark._id)}
                                                    >
                                                        {isRemoving ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                        ) : (
                                                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>

                                <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm sm:flex-row">
                                    <p className="text-xs text-muted-foreground">
                                        Showing <span className="font-semibold text-foreground">{startItem}</span>
                                        {' '}–{' '}
                                        <span className="font-semibold text-foreground">{endItem}</span>
                                        {' '}of{' '}
                                        <span className="font-semibold text-foreground">{filteredBookmarks.length}</span>
                                        {' '}{filteredBookmarks.length === 1 ? 'saved candidate' : 'saved candidates'}
                                    </p>

                                    {totalPages > 1 ? (
                                        <nav className="flex items-center gap-1.5" aria-label="Talent Bookmarks pagination">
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
                open={Boolean(selectedBookmark)}
                onOpenChange={(open) => { if (!open) setSelectedBookmarkId(''); }}
            >
                <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
                    {selectedBookmark ? (
                        <>
                            <DialogHeader>
                                <DialogTitle>Candidate details</DialogTitle>
                                <DialogDescription>
                                    Full candidate profile saved in your Talent Bookmarks.
                                </DialogDescription>
                            </DialogHeader>
                            {renderCandidateDetails(selectedBookmark)}
                        </>
                    ) : null}
                </DialogContent>
            </Dialog>
        </>
    );
};

export default EmployerTalentBookmarks;
