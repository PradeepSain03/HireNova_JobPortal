import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
    ArrowRight,
    BadgeCheck,
    Briefcase,
    CalendarClock,
    Eye,
    Loader2,
    Users,
    UserCheck,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import useApi from '@/hooks/useApi';
import { cn } from '@/lib/utils';
import { APPLICATION_API_END_POINT } from '@/utils/constant';

const RANGE_OPTIONS = [
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
];

const TAB_OPTIONS = [
    { value: 'overview', label: 'Overview' },
    { value: 'views', label: 'Job View' },
    { value: 'applied', label: 'Job Applied' },
];

const EMPTY_STATS = {
    activeJobs: 0,
    totalCandidates: 0,
    selected: 0,
    hired: 0,
};

const EMPTY_JOB_STATS = {
    buckets: [],
    totals: { jobViews: 0, jobApplied: 0 },
    topJobs: [],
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

const ChartBar = ({ value, maxValue, className, label }) => {
    const safeValue = Number(value) || 0;
    const safeMax = maxValue > 0 ? maxValue : 1;
    const height = safeValue > 0 ? Math.max((safeValue / safeMax) * 100, 4) : 0;

    return (
        <div
            className="group relative flex h-full w-full max-w-[24px] items-end justify-center"
            title={`${label}: ${safeValue}`}
        >
            <div
                className={cn('w-full rounded-t-md transition-all duration-500', className)}
                style={{ height: `${Math.min(height, 100)}%` }}
                aria-hidden="true"
            />
            <span
                className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100"
                style={{ bottom: `calc(${Math.min(height, 100)}% + 6px)` }}
            >
                {safeValue}
            </span>
            <span className="sr-only">{label}: {safeValue}</span>
        </div>
    );
};

ChartBar.propTypes = {
    value: PropTypes.number,
    maxValue: PropTypes.number,
    className: PropTypes.string,
    label: PropTypes.string,
};

ChartBar.defaultProps = {
    value: 0,
    maxValue: 1,
    className: '',
    label: '',
};

const EmployerDashboard = () => {
    const { user } = useSelector((store) => store.auth);
    const api = useApi();

    const [stats, setStats] = useState(EMPTY_STATS);
    const [interviewCandidates, setInterviewCandidates] = useState([]);
    const [totalInterviews, setTotalInterviews] = useState(0);
    const [isDashboardLoading, setIsDashboardLoading] = useState(true);
    const [dashboardError, setDashboardError] = useState('');

    const [range, setRange] = useState('week');
    const [activeTab, setActiveTab] = useState('overview');
    const [jobStats, setJobStats] = useState(EMPTY_JOB_STATS);
    const [isStatsLoading, setIsStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchDashboard = async () => {
            try {
                setIsDashboardLoading(true);
                setDashboardError('');
                const res = await api.get(`${APPLICATION_API_END_POINT}/employer/dashboard`);
                if (!res.data?.success) {
                    throw new Error(res.data?.message || 'Unable to load employer dashboard.');
                }
                if (cancelled) return;

                setStats({ ...EMPTY_STATS, ...(res.data.stats || {}) });
                setInterviewCandidates(Array.isArray(res.data.interviewCandidates) ? res.data.interviewCandidates : []);
                setTotalInterviews(Number(res.data.totalInterviews) || 0);
            } catch (error) {
                if (!cancelled) setDashboardError(error.message || 'Unable to load employer dashboard.');
            } finally {
                if (!cancelled) setIsDashboardLoading(false);
            }
        };

        fetchDashboard();
        return () => { cancelled = true; };
    }, [api]);

    useEffect(() => {
        let cancelled = false;

        const fetchJobStatistics = async () => {
            try {
                setIsStatsLoading(true);
                setStatsError('');
                const res = await api.get(`${APPLICATION_API_END_POINT}/employer/job-statistics`, {
                    query: { range },
                });
                if (!res.data?.success) {
                    throw new Error(res.data?.message || 'Unable to load job statistics.');
                }
                if (cancelled) return;

                setJobStats({
                    buckets: Array.isArray(res.data.buckets) ? res.data.buckets : [],
                    totals: {
                        jobViews: Number(res.data.totals?.jobViews) || 0,
                        jobApplied: Number(res.data.totals?.jobApplied) || 0,
                    },
                    topJobs: Array.isArray(res.data.topJobs) ? res.data.topJobs : [],
                });
            } catch (error) {
                if (!cancelled) {
                    setJobStats(EMPTY_JOB_STATS);
                    setStatsError(error.message || 'Unable to load job statistics.');
                }
            } finally {
                if (!cancelled) setIsStatsLoading(false);
            }
        };

        fetchJobStatistics();
        return () => { cancelled = true; };
    }, [api, range]);

    const statCards = useMemo(() => [
        {
            label: 'Active Jobs',
            value: stats.activeJobs,
            hint: 'Currently open roles',
            icon: Briefcase,
            iconClass: 'bg-primary/10 text-primary',
        },
        {
            label: 'Total Candidates',
            value: stats.totalCandidates,
            hint: 'Applications received',
            icon: Users,
            iconClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
        },
        {
            label: 'Selected',
            value: stats.selected,
            hint: 'Shortlisted candidates',
            icon: UserCheck,
            iconClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
        },
        {
            label: 'Hired',
            value: stats.hired,
            hint: 'Accepted candidates',
            icon: BadgeCheck,
            iconClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
        },
    ], [stats]);

    const buckets = jobStats.buckets;
    const maxChartValue = useMemo(() => {
        const values = buckets.flatMap((bucket) => [Number(bucket.jobViews) || 0, Number(bucket.jobApplied) || 0]);
        return Math.max(1, ...values);
    }, [buckets]);

    const showViews = activeTab === 'overview' || activeTab === 'views';
    const showApplied = activeTab === 'overview' || activeTab === 'applied';
    const topJobs = jobStats.topJobs;
    const visibleInterviewCandidates = interviewCandidates.slice(0, 5);

    return (
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm font-semibold text-primary">Employer dashboard</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">
                        Welcome{user?.fullname ? `, ${user.fullname}` : ''}
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Manage companies, roles, and applicants for your hiring team.
                    </p>
                </div>
                <Button asChild className="rounded-xl">
                    <Link to="/employer/post-job">Post new job</Link>
                </Button>
            </section>

            {dashboardError && (
                <p className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                    {dashboardError}
                </p>
            )}

            <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Employer summary">
                {statCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <article key={card.label} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
                                    <p className="mt-2 text-3xl font-bold">
                                        {isDashboardLoading ? '…' : card.value}
                                    </p>
                                </div>
                                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', card.iconClass)}>
                                    <Icon className="h-5 w-5" aria-hidden="true" />
                                </span>
                            </div>
                            <p className="mt-3 text-xs text-muted-foreground">{card.hint}</p>
                        </article>
                    );
                })}
            </section>

            <section className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
                {/* Job Statistics */}
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold">Job Statistics</h2>
                        <div
                            className="flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                            role="group"
                            aria-label="Job statistics range"
                        >
                            {RANGE_OPTIONS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setRange(option.value)}
                                    aria-pressed={range === option.value}
                                    className={cn(
                                        'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                                        range === option.value
                                            ? 'bg-primary text-primary-foreground shadow-sm'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="mt-5 flex items-center gap-1 border-b border-border" role="tablist" aria-label="Job statistics views">
                        {TAB_OPTIONS.map((tab) => (
                            <button
                                key={tab.value}
                                type="button"
                                role="tab"
                                aria-selected={activeTab === tab.value}
                                onClick={() => setActiveTab(tab.value)}
                                className={cn(
                                    'relative px-3 py-2 text-sm font-medium transition-colors',
                                    activeTab === tab.value
                                        ? 'text-primary'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {tab.label}
                                {activeTab === tab.value ? (
                                    <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" aria-hidden="true" />
                                ) : null}
                            </button>
                        ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                            {showViews ? (
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-sm bg-primary" aria-hidden="true" />
                                    Job Views
                                    <strong className="font-semibold text-foreground">{jobStats.totals.jobViews}</strong>
                                </span>
                            ) : null}
                            {showApplied ? (
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" />
                                    Job Applied
                                    <strong className="font-semibold text-foreground">{jobStats.totals.jobApplied}</strong>
                                </span>
                            ) : null}
                        </div>
                        {isStatsLoading ? (
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                Updating…
                            </span>
                        ) : null}
                    </div>

                    <div className="mt-3 rounded-xl border border-border bg-muted/20 p-4">
                        {statsError ? (
                            <div className="flex h-60 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/5 px-4 text-center text-sm text-destructive">
                                {statsError}
                            </div>
                        ) : isStatsLoading && buckets.length === 0 ? (
                            <div className="flex h-60 items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                Loading job statistics…
                            </div>
                        ) : (
                            <div>
                                <div className="relative h-56">
                                    {[0, 25, 50, 75, 100].map((line) => (
                                        <div
                                            key={line}
                                            className="pointer-events-none absolute inset-x-0 border-t border-border/60"
                                            style={{ bottom: `${line}%` }}
                                            aria-hidden="true"
                                        />
                                    ))}
                                    <div className={cn(
                                        'relative flex h-full items-end gap-2 transition-opacity duration-200 sm:gap-3',
                                        isStatsLoading && 'opacity-50',
                                    )}>
                                        {buckets.map((bucket, index) => (
                                            <div
                                                key={`${bucket.label}-${index}`}
                                                className="flex h-full min-w-0 flex-1 items-end justify-center gap-1"
                                            >
                                                {showViews ? (
                                                    <ChartBar
                                                        value={Number(bucket.jobViews) || 0}
                                                        maxValue={maxChartValue}
                                                        className="bg-primary"
                                                        label={`${bucket.label} job views`}
                                                    />
                                                ) : null}
                                                {showApplied ? (
                                                    <ChartBar
                                                        value={Number(bucket.jobApplied) || 0}
                                                        maxValue={maxChartValue}
                                                        className="bg-accent"
                                                        label={`${bucket.label} job applied`}
                                                    />
                                                ) : null}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="mt-2 flex gap-2 sm:gap-3">
                                    {buckets.map((bucket, index) => (
                                        <span
                                            key={`${bucket.label}-label-${index}`}
                                            className="min-w-0 flex-1 truncate text-center text-[11px] font-medium text-muted-foreground"
                                        >
                                            {bucket.label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                </article>

                {/* Interview Candidates */}
                <article className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold">Interview Candidates</h2>
                        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                            {isDashboardLoading ? '…' : totalInterviews}
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Upcoming and scheduled candidate interviews.
                    </p>

                    {isDashboardLoading ? (
                        <div className="flex flex-1 items-center justify-center gap-2 py-12 text-sm text-muted-foreground" role="status">
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            Loading interviews…
                        </div>
                    ) : visibleInterviewCandidates.length === 0 ? (
                        <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-10 text-center">
                            <CalendarClock className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                            <p className="mt-3 text-sm font-medium">No interviews scheduled</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Shortlist a candidate and schedule an interview to see them here.
                            </p>
                        </div>
                    ) : (
                        <ul className="mt-3 divide-y divide-border">
                            {visibleInterviewCandidates.map((item) => {
                                const applicant = item?.applicant || {};
                                const applicantName = getApplicantName(applicant);
                                const role = item?.job?.title || applicant?.profile?.designation || 'Role not specified';
                                const jobId = item?.job?._id;

                                return (
                                    <li key={item._id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                                        <div className="flex min-w-0 flex-1 items-center gap-3">
                                            <Avatar className="h-10 w-10 shrink-0 border border-border bg-primary/10">
                                                {applicant?.profile?.profilePhoto ? (
                                                    <AvatarImage src={applicant.profile.profilePhoto} alt="" className="object-cover" />
                                                ) : null}
                                                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                                                    {getInitials(applicantName)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-foreground">{applicantName}</p>
                                                <p className="truncate text-xs text-muted-foreground">{role}</p>
                                                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <CalendarClock className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                                                    {formatInterviewDate(item?.interview?.scheduledAt)}
                                                </p>
                                            </div>
                                        </div>
                                        {jobId ? (
                                            <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5">
                                                <Link to={`/employer/jobs/${jobId}/applicants?application=${item._id}`}>
                                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                    View Details
                                                </Link>
                                            </Button>
                                        ) : null}
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    <div className="mt-auto pt-4">
                        <Button asChild variant="outline" className="w-full gap-2">
                            <Link to="/employer/interviews">
                                See All Interview Candidates
                                <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </Button>
                    </div>
                </article>
            </section>

            {/* Top Performing Job Listings */}
            <section className="mt-6" aria-label="Top performing job listings">
                <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-semibold">Top Performing Job Listings</h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Your best listings ranked by views and applications.
                            </p>
                        </div>
                        <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                            Top 5
                        </span>
                    </div>

                    <div className="mt-4 overflow-x-auto rounded-xl border border-border">
                        <table className="w-full min-w-[560px] text-left text-sm">
                            <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">Job Title</th>
                                    <th className="px-4 py-3 font-semibold">Location</th>
                                    <th className="px-4 py-3 text-center font-semibold">Applicants</th>
                                    <th className="px-4 py-3 text-center font-semibold">Viewed</th>
                                    <th className="px-4 py-3 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {isStatsLoading && topJobs.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                                            <span className="inline-flex items-center gap-2" role="status">
                                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                                Loading top jobs…
                                            </span>
                                        </td>
                                    </tr>
                                ) : topJobs.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                                            No job listings yet.
                                        </td>
                                    </tr>
                                ) : topJobs.map((job) => (
                                    <tr
                                        key={job._id}
                                        className={cn(
                                            'transition-colors hover:bg-muted/30',
                                            isStatsLoading && 'opacity-60',
                                        )}
                                    >
                                        <td className="px-4 py-3 font-medium">
                                            <Link
                                                to={`/employer/jobs/${job._id}/applicants`}
                                                className="hover:text-primary hover:underline"
                                            >
                                                {job.title}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">{job.location}</td>
                                        <td className="px-4 py-3 text-center font-medium">{job.applicants}</td>
                                        <td className="px-4 py-3 text-center font-medium">{job.viewed}</td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={cn(
                                                    'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
                                                    job.status === 'closed'
                                                        ? 'bg-destructive/10 text-destructive'
                                                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                                                )}
                                            >
                                                {job.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </article>
            </section>
        </main>
    );
};

export default EmployerDashboard;
