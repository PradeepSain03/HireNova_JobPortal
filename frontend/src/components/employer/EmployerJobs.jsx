import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import {
    AlertCircle,
    ArrowRight,
    Briefcase,
    Building2,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Eye,
    Loader2,
    MapPin,
    Pencil,
    Plus,
    Search,
    Users,
    X,
    XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { cn } from '@/lib/utils';
import useApi from '@/hooks/useApi';
import { JOB_API_END_POINT } from '@/utils/constant';

const PAGE_SIZE = 8;
const MIN_SEARCH_CHARS = 3;
const typeFilters = ['All', 'Job', 'Internship', 'Freelance'];

const formatDate = (value) => {
    if (!value) return 'Not specified';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? 'Not specified'
        : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const getApplicantCount = (job) => (Array.isArray(job.applications) ? job.applications.length : 0);

const getPageNumbers = (currentPage, totalPages) => {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    return Array.from({ length: 5 }, (_, index) => start + index);
};

const JobAvatar = ({ job }) => (
    <Avatar className="h-10 w-10 shrink-0 rounded-xl border border-border bg-primary/10">
        {job.company?.logo ? (
            <AvatarImage src={job.company.logo} alt="" className="object-cover" />
        ) : null}
        <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
            <Briefcase className="h-[18px] w-[18px]" aria-hidden="true" />
        </AvatarFallback>
    </Avatar>
);

JobAvatar.propTypes = {
    job: PropTypes.shape({
        company: PropTypes.shape({
            logo: PropTypes.string,
        }),
    }).isRequired,
};

const EmployerJobs = () => {
    const api = useApi();
    const [jobs, setJobs] = useState([]);
    const [pagination, setPagination] = useState({
        totalJobs: 0,
        totalPages: 1,
        currentPage: 1,
        limit: PAGE_SIZE,
        hasNextPage: false,
        hasPreviousPage: false,
    });
    const [summary, setSummary] = useState({
        totalJobs: 0,
        totalApplicants: 0,
        jobsWithApplicants: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [error, setError] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('All');
    const [page, setPage] = useState(1);
    const [refreshKey, setRefreshKey] = useState(0);
    const [closingJobId, setClosingJobId] = useState('');

    const searchTooShort = searchInput.trim().length > 0 && searchInput.trim().length < MIN_SEARCH_CHARS;
    const hasActiveFilters = Boolean(debouncedSearch) || typeFilter !== 'All';

    // Debounce typing so the backend is only queried once the user pauses.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
        }, 400);
        return () => clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        // Wait for at least 3 characters before sending a search request.
        if (debouncedSearch && debouncedSearch.length < MIN_SEARCH_CHARS) {
            return undefined;
        }

        let cancelled = false;

        const fetchJobs = async () => {
            try {
                setIsLoading(true);
                setError('');

                const query = { page, limit: PAGE_SIZE };
                if (debouncedSearch) query.search = debouncedSearch;
                if (typeFilter !== 'All') query.type = typeFilter;

                const res = await api.get(`${JOB_API_END_POINT}/getadminjobs`, { query });
                if (cancelled) return;
                if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load jobs.');

                const nextJobs = Array.isArray(res.data.jobs) ? res.data.jobs : [];
                setJobs(nextJobs);
                setPagination(res.data.pagination || {
                    totalJobs: nextJobs.length,
                    totalPages: 1,
                    currentPage: 1,
                    limit: PAGE_SIZE,
                    hasNextPage: false,
                    hasPreviousPage: false,
                });
                setSummary(res.data.summary || {
                    totalJobs: nextJobs.length,
                    totalApplicants: nextJobs.reduce((total, job) => total + getApplicantCount(job), 0),
                    jobsWithApplicants: nextJobs.filter((job) => getApplicantCount(job) > 0).length,
                });
                setHasLoaded(true);
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load jobs.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchJobs();
        return () => { cancelled = true; };
    }, [api, page, debouncedSearch, typeFilter, refreshKey]);

    const stats = [
        {
            label: 'Total jobs',
            value: summary.totalJobs,
            hint: 'Published listings',
            icon: Briefcase,
        },
        {
            label: 'Total applicants',
            value: summary.totalApplicants,
            hint: 'Across all roles',
            icon: Users,
        },
        {
            label: 'Jobs with applicants',
            value: summary.jobsWithApplicants,
            hint: `${Math.max(summary.totalJobs - summary.jobsWithApplicants, 0)} awaiting first applicant`,
            icon: ClipboardList,
        },
    ];

    const handleSearchChange = (event) => {
        setSearchInput(event.target.value);
        setPage(1);
    };

    const clearSearch = () => {
        setSearchInput('');
        setDebouncedSearch('');
        setPage(1);
    };

    const clearFilters = () => {
        setSearchInput('');
        setDebouncedSearch('');
        setTypeFilter('All');
        setPage(1);
    };

    const handleTypeChange = (type) => {
        setTypeFilter(type);
        setPage(1);
    };

    const handleRetry = () => {
        setRefreshKey((key) => key + 1);
    };

    const handleCloseJob = async (job) => {
        if (!job?._id || job.isClosed || closingJobId) return;
        const confirmed = window.confirm(`Close "${job.title || 'this job'}"? Jobseekers will no longer see this job.`);
        if (!confirmed) return;

        try {
            setClosingJobId(job._id);
            const res = await api.patch(`${JOB_API_END_POINT}/${job._id}/close`);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to close job.');
            setJobs((current) => current.map((item) => (
                item._id === job._id
                    ? { ...item, isClosed: true, closedAt: res.data.job?.closedAt || new Date().toISOString() }
                    : item
            )));
            toast.success(res.data.message || 'Job closed successfully.');
        } catch (closeError) {
            toast.error(closeError.message || 'Unable to close job.');
        } finally {
            setClosingJobId('');
        }
    };

    const changePage = (nextPage) => {
        setPage(nextPage);
    };

    const showSkeleton = isLoading && !hasLoaded;
    const pageNumbers = getPageNumbers(pagination.currentPage, pagination.totalPages);
    const startItem = pagination.totalJobs === 0
        ? 0
        : (pagination.currentPage - 1) * pagination.limit + 1;
    const endItem = Math.min(pagination.currentPage * pagination.limit, pagination.totalJobs);

    return (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm font-semibold text-primary">Employer jobs</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">Jobs &amp; applicants</h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Track every role you have published and jump straight into its applicant pipeline.
                    </p>
                </div>
                <Button asChild className="gap-2 rounded-xl">
                    <Link to="/employer/post-job">
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        Post a job
                    </Link>
                </Button>
            </section>

            {error && hasLoaded ? (
                <p className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                    {error}
                </p>
            ) : null}

            <section className="mt-7 grid gap-4 sm:grid-cols-3" aria-label="Job summary">
                {stats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <article
                            key={stat.label}
                            className="rounded-2xl border border-border bg-card p-5 shadow-sm"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                                    <p className="mt-2 text-3xl font-bold tracking-tight">
                                        {isLoading && !hasLoaded ? '…' : stat.value}
                                    </p>
                                </div>
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                </span>
                            </div>
                            <p className="mt-3 text-xs text-muted-foreground">{stat.hint}</p>
                        </article>
                    );
                })}
            </section>

            {showSkeleton ? (
                <div
                    className="mt-7 overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
                    role="status"
                    aria-label="Loading employer jobs"
                >
                    <span className="sr-only">Loading employer jobs…</span>
                    {[0, 1, 2, 3].map((index) => (
                        <div
                            key={index}
                            className="flex items-center gap-4 border-b border-border p-5 last:border-b-0"
                        >
                            <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-muted" />
                            <div className="min-w-0 flex-1 space-y-2">
                                <div className="h-3.5 w-1/3 animate-pulse rounded bg-muted" />
                                <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
                            </div>
                            <div className="hidden h-8 w-28 animate-pulse rounded-lg bg-muted sm:block" />
                        </div>
                    ))}
                </div>
            ) : !hasLoaded ? (
                <div className="mt-7 rounded-2xl border border-dashed border-border bg-card p-10 text-center shadow-sm">
                    <AlertCircle className="mx-auto h-8 w-8 text-destructive" aria-hidden="true" />
                    <h2 className="mt-3 text-lg font-semibold">Unable to load jobs</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {error || 'Something went wrong while loading your jobs.'}
                    </p>
                    <Button type="button" variant="outline" className="mt-4" onClick={handleRetry}>
                        Try again
                    </Button>
                </div>
            ) : jobs.length === 0 && !hasActiveFilters && summary.totalJobs === 0 ? (
                <div className="mt-7 rounded-2xl border border-dashed border-border bg-card p-10 text-center shadow-sm sm:p-14">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Briefcase className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <h2 className="mt-4 text-xl font-semibold">No jobs posted yet</h2>
                    <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                        Create a company profile, then publish your first role to start collecting applicants.
                    </p>
                    <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                        <Button asChild variant="outline">
                            <Link to="/employer/companies">Manage companies</Link>
                        </Button>
                        <Button asChild className="gap-2">
                            <Link to="/employer/post-job">
                                <Plus className="h-4 w-4" aria-hidden="true" />
                                Post a job
                            </Link>
                        </Button>
                    </div>
                </div>
            ) : (
                <>
                    <section className="mt-7 rounded-2xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="w-full sm:max-w-md">
                                <div className="relative">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <Input
                                        type="text"
                                        value={searchInput}
                                        onChange={handleSearchChange}
                                        placeholder="Search jobs, company, location…"
                                        className="pl-9 pr-9"
                                        aria-label="Search jobs"
                                        autoComplete="off"
                                        aria-invalid={searchTooShort}
                                        aria-describedby="employer-jobs-search-help"
                                    />
                                    {searchInput ? (
                                        <button
                                            type="button"
                                            onClick={clearSearch}
                                            aria-label="Clear search"
                                            className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                        >
                                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                                        </button>
                                    ) : null}
                                </div>
                                {searchTooShort ? (
                                    <p
                                        id="employer-jobs-search-help"
                                        role="alert"
                                        className="mt-2 flex items-center gap-1.5 text-xs font-medium text-destructive"
                                    >
                                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        Please type at least {MIN_SEARCH_CHARS} characters to search.
                                    </p>
                                ) : (
                                    <p id="employer-jobs-search-help" className="mt-2 text-xs text-muted-foreground">
                                        Type at least {MIN_SEARCH_CHARS} characters to search across jobs, companies, and locations.
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter jobs by type">
                                {typeFilters.map((type) => (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() => handleTypeChange(type)}
                                        aria-pressed={typeFilter === type}
                                        className={cn(
                                            'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                                            typeFilter === type
                                                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                                                : 'bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                                        )}
                                    >
                                        {type}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </section>

                    {error ? (
                        <p className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                            {error}
                        </p>
                    ) : null}

                    {jobs.length === 0 ? (
                        <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-10 text-center shadow-sm">
                            <Search className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden="true" />
                            <h2 className="mt-3 text-lg font-semibold">No jobs match your filters</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Try a different search phrase or clear the selected job type.
                            </p>
                            {hasActiveFilters ? (
                                <Button type="button" variant="outline" className="mt-4" onClick={clearFilters}>
                                    Clear filters
                                </Button>
                            ) : null}
                        </div>
                    ) : (
                        <div className={cn('transition-opacity', isLoading && 'opacity-60')} aria-busy={isLoading}>
                            <div className="mt-5 hidden overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:block">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
                                        <thead className="border-b border-border bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                                            <tr>
                                                <th scope="col" className="px-5 py-3.5 font-semibold">Role</th>
                                                <th scope="col" className="px-5 py-3.5 font-semibold">Location</th>
                                                <th scope="col" className="px-5 py-3.5 font-semibold">Type</th>
                                                <th scope="col" className="px-5 py-3.5 font-semibold">Applicants</th>
                                                <th scope="col" className="px-5 py-3.5 font-semibold">Posted</th>
                                                <th scope="col" className="px-5 py-3.5 font-semibold">Status</th>
                                                <th scope="col" className="px-5 py-3.5 text-right font-semibold">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {jobs.map((job) => {
                                                const applicantCount = getApplicantCount(job);
                                                return (
                                                    <tr key={job._id} className="group transition-colors hover:bg-muted/30">
                                                        <td className="px-5 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <JobAvatar job={job} />
                                                                <div className="min-w-0">
                                                                    <p className="truncate font-semibold text-foreground">{job.title}</p>
                                                                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                                                        <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                                        {job.company?.name || 'Company'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                                                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                                {job.location || 'Not specified'}
                                                            </p>
                                                            <p className="mt-1 pl-5 text-xs text-muted-foreground">
                                                                {job.workMode || '—'}
                                                            </p>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <div className="flex flex-wrap gap-1.5">
                                                                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                                                    {job.opportunityType || 'Job'}
                                                                </span>
                                                                <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                                                                    {job.jobType || 'Job'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span
                                                                    className={cn(
                                                                        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                                                                        applicantCount > 0
                                                                            ? 'bg-primary/10 text-primary'
                                                                            : 'bg-muted text-muted-foreground',
                                                                    )}
                                                                >
                                                                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    {applicantCount}
                                                                </span>
                                                                <Button
                                                                    asChild
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-8 gap-1.5 px-2.5 text-xs"
                                                                >
                                                                    <Link
                                                                        to={`/employer/jobs/${job._id}/applicants`}
                                                                        aria-label={`View applicants for ${job.title || 'job'}`}
                                                                    >
                                                                        View Applicants
                                                                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    </Link>
                                                                </Button>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <span className="flex items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground">
                                                                <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                                {formatDate(job.createdAt)}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <span
                                                                className={cn(
                                                                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                                                                    job.isClosed
                                                                        ? 'bg-destructive/10 text-destructive'
                                                                        : 'bg-success/10 text-success',
                                                                )}
                                                            >
                                                                <span
                                                                    className={cn(
                                                                        'h-1.5 w-1.5 rounded-full',
                                                                        job.isClosed ? 'bg-destructive' : 'bg-success',
                                                                    )}
                                                                    aria-hidden="true"
                                                                />
                                                                {job.isClosed ? 'Closed' : 'Active'}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4">
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <Button
                                                                    asChild
                                                                    size="icon"
                                                                    variant="outline"
                                                                    className="h-8 w-8"
                                                                    title="Edit job"
                                                                >
                                                                    <Link
                                                                        to={`/employer/post-job?edit=${job._id}`}
                                                                        aria-label={`Edit ${job.title || 'job'}`}
                                                                    >
                                                                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    </Link>
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    size="icon"
                                                                    variant="outline"
                                                                    className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                                    title={job.isClosed ? 'Job closed' : 'Close job'}
                                                                    aria-label={job.isClosed ? `${job.title || 'Job'} is closed` : `Close ${job.title || 'job'}`}
                                                                    disabled={Boolean(job.isClosed) || closingJobId === job._id}
                                                                    onClick={() => handleCloseJob(job)}
                                                                >
                                                                    {closingJobId === job._id ? (
                                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                                    ) : (
                                                                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    )}
                                                                </Button>
                                                                <Button
                                                                    asChild
                                                                    size="icon"
                                                                    variant="outline"
                                                                    className="h-8 w-8"
                                                                    title="View job details"
                                                                >
                                                                    <Link
                                                                        to={`/employer/jobs/${job._id}/description`}
                                                                        aria-label={`View details for ${job.title || 'job'}`}
                                                                    >
                                                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    </Link>
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div className="mt-5 grid gap-3 md:hidden">
                                {jobs.map((job) => {
                                    const applicantCount = getApplicantCount(job);
                                    return (
                                        <article
                                            key={job._id}
                                            className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                                        >
                                            <div className="flex items-start gap-3">
                                                <JobAvatar job={job} />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex min-w-0 items-center gap-2">
                                                        <h2 className="truncate font-semibold text-foreground">{job.title}</h2>
                                                        {job.isClosed ? (
                                                            <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-destructive">
                                                                Closed
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                                        <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                        {job.company?.name || 'Company'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-3 flex flex-wrap gap-1.5">
                                                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                                    {job.opportunityType || 'Job'}
                                                </span>
                                                <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                                                    {job.jobType || 'Job'}
                                                </span>
                                                {job.workMode ? (
                                                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                                                        {job.workMode}
                                                    </span>
                                                ) : null}
                                            </div>

                                            <div className="mt-3 grid gap-1.5 text-sm text-muted-foreground">
                                                <span className="flex items-center gap-1.5">
                                                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                    {job.location || 'Location not specified'}
                                                </span>
                                                <span className="flex items-center gap-1.5">
                                                    <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                    Posted {formatDate(job.createdAt)}
                                                </span>
                                            </div>

                                            <div className="mt-4 space-y-3 border-t border-border pt-4">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span
                                                        className={cn(
                                                            'inline-flex items-center gap-1.5 text-xs font-semibold',
                                                            applicantCount > 0 ? 'text-primary' : 'text-muted-foreground',
                                                        )}
                                                    >
                                                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                                                        {applicantCount} {applicantCount === 1 ? 'applicant' : 'applicants'}
                                                    </span>
                                                    <Button asChild size="sm" variant="outline" className="h-8 gap-1.5 px-2.5 text-xs">
                                                        <Link
                                                            to={`/employer/jobs/${job._id}/applicants`}
                                                            aria-label={`View applicants for ${job.title || 'job'}`}
                                                        >
                                                            View Applicants
                                                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </Link>
                                                    </Button>
                                                </div>
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Button
                                                        asChild
                                                        size="icon"
                                                        variant="outline"
                                                        className="h-8 w-8"
                                                        title="Edit job"
                                                    >
                                                        <Link
                                                            to={`/employer/post-job?edit=${job._id}`}
                                                            aria-label={`Edit ${job.title || 'job'}`}
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="outline"
                                                        className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                        title={job.isClosed ? 'Job closed' : 'Close job'}
                                                        aria-label={job.isClosed ? `${job.title || 'Job'} is closed` : `Close ${job.title || 'job'}`}
                                                        disabled={Boolean(job.isClosed) || closingJobId === job._id}
                                                        onClick={() => handleCloseJob(job)}
                                                    >
                                                        {closingJobId === job._id ? (
                                                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                        ) : (
                                                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                                        )}
                                                    </Button>
                                                    <Button
                                                        asChild
                                                        size="icon"
                                                        variant="outline"
                                                        className="h-8 w-8"
                                                        title="View job details"
                                                    >
                                                        <Link
                                                            to={`/employer/jobs/${job._id}/description`}
                                                            aria-label={`View details for ${job.title || 'job'}`}
                                                        >
                                                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                        </Link>
                                                    </Button>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm sm:flex-row">
                                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                                    {isLoading ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    ) : null}
                                    Showing{' '}
                                    <span className="font-semibold text-foreground">{startItem}</span>
                                    {' '}–{' '}
                                    <span className="font-semibold text-foreground">{endItem}</span>
                                    {' '}of{' '}
                                    <span className="font-semibold text-foreground">{pagination.totalJobs}</span>
                                    {' '}jobs
                                </p>

                                {pagination.totalPages > 1 ? (
                                    <nav className="flex items-center gap-1.5" aria-label="Jobs pagination">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="gap-1"
                                            disabled={isLoading || !pagination.hasPreviousPage}
                                            onClick={() => changePage(pagination.currentPage - 1)}
                                        >
                                            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                            Previous
                                        </Button>
                                        {pageNumbers.map((pageNumber) => (
                                            <button
                                                key={pageNumber}
                                                type="button"
                                                onClick={() => changePage(pageNumber)}
                                                disabled={isLoading}
                                                aria-label={`Go to page ${pageNumber}`}
                                                aria-current={pageNumber === pagination.currentPage ? 'page' : undefined}
                                                className={cn(
                                                    'inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors',
                                                    pageNumber === pagination.currentPage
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
                                            disabled={isLoading || !pagination.hasNextPage}
                                            onClick={() => changePage(pagination.currentPage + 1)}
                                        >
                                            Next
                                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                                        </Button>
                                    </nav>
                                ) : null}
                            </div>
                        </div>
                    )}
                </>
            )}
        </main>
    );
};

export default EmployerJobs;
