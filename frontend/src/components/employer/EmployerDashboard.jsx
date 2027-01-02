import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
    ArrowRight,
    BadgeCheck,
    BarChart3,
    Briefcase,
    CalendarClock,
    Eye,
    LineChart as LineChartIcon,
    Loader2,
    Users,
    UserCheck,
} from 'lucide-react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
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

const CHART_TYPE_OPTIONS = [
    { value: 'bar', label: 'Stacked Bar', icon: BarChart3 },
    { value: 'line', label: 'Line', icon: LineChartIcon },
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

const AXIS_INTERVALS = 4;
const NICE_STEP_VALUES = [1, 2, 3, 4, 5, 6, 8, 10];
const VIEW_COLOR = '#f97316';
const APPLIED_COLOR = 'hsl(var(--primary))';
const CARD_COLOR = 'hsl(var(--card))';
const CHART_GRID_COLOR = 'hsl(var(--border))';
const CHART_AXIS_TICK = { fontSize: 11, fill: 'hsl(var(--muted-foreground))' };
const CHART_TOOLTIP_STYLE = {
    backgroundColor: '#0f172a',
    border: 'none',
    borderRadius: '0.5rem',
    color: '#fff',
    fontSize: '12px',
    fontWeight: 600,
    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.25)',
};
const CHART_TOOLTIP_LABEL_STYLE = { color: '#fff', fontWeight: 600, marginBottom: '4px' };
const CHART_TOOLTIP_ITEM_STYLE = { color: '#fff', padding: 0 };

// Choose a clean whole-number step (e.g. 1, 3, 5, 30, 4000) so the five
// axis labels are always round figures instead of odd values.
const getNiceAxisMax = (maxValue) => {
    const safeMax = Number(maxValue) || 0;
    if (safeMax <= 0) return AXIS_INTERVALS;

    const withHeadroom = safeMax * 1.2;
    const rawStep = withHeadroom / AXIS_INTERVALS;
    if (rawStep <= 1) return AXIS_INTERVALS;

    const magnitude = 10 ** Math.floor(Math.log10(rawStep));
    const normalized = rawStep / magnitude;
    const niceStep = NICE_STEP_VALUES.find((step) => normalized <= step) ?? 10;
    const step = Math.max(1, Math.round(niceStep * magnitude));
    return step * AXIS_INTERVALS;
};

const getAxisTicks = (axisMax) => (
    Array.from({ length: AXIS_INTERVALS + 1 }, (_, index) => (axisMax / AXIS_INTERVALS) * index)
);

// Keep large axis values compact so the Y-axis never widens or breaks the chart.
const formatAxisValue = (value) => {
    const abs = Math.abs(value);
    const compact = (number) => Number(number.toFixed(1)).toString();
    if (abs >= 1_000_000_000_000) return `${compact(value / 1_000_000_000_000)}T`;
    if (abs >= 1_000_000_000) return `${compact(value / 1_000_000_000)}B`;
    if (abs >= 1_000_000) return `${compact(value / 1_000_000)}M`;
    if (abs >= 1_000) return `${compact(value / 1_000)}K`;
    return Math.round(value).toLocaleString();
};

const formatTooltipValue = (value) => Number(value || 0).toLocaleString();

const EmployerDashboard = () => {
    const { user } = useSelector((store) => store.auth);
    const api = useApi();

    const [stats, setStats] = useState(EMPTY_STATS);
    const [interviewCandidates, setInterviewCandidates] = useState([]);
    const [totalInterviews, setTotalInterviews] = useState(0);
    const [isDashboardLoading, setIsDashboardLoading] = useState(true);
    const [dashboardError, setDashboardError] = useState('');

    const [range, setRange] = useState('week');
    const [chartType, setChartType] = useState('bar');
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
    const maxStackedTotal = useMemo(() => {
        const totals = buckets.map((bucket) => (Number(bucket.jobViews) || 0) + (Number(bucket.jobApplied) || 0));
        return Math.max(0, ...totals);
    }, [buckets]);
    const stackedAxisMax = useMemo(() => getNiceAxisMax(maxStackedTotal), [maxStackedTotal]);
    const maxViews = useMemo(
        () => Math.max(0, ...buckets.map((bucket) => Number(bucket.jobViews) || 0)),
        [buckets],
    );
    const maxApplied = useMemo(
        () => Math.max(0, ...buckets.map((bucket) => Number(bucket.jobApplied) || 0)),
        [buckets],
    );
    const activeAxisMax = useMemo(
        () => getNiceAxisMax(Math.max(maxViews, maxApplied)),
        [maxViews, maxApplied],
    );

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
                <article className="rounded-2xl border border-border bg-card p-3 shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
                        <h2 className="text-lg font-semibold">Job Statistics</h2>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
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

                        <div
                            className="flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                            role="group"
                            aria-label="Chart type"
                        >
                            {CHART_TYPE_OPTIONS.map((option) => {
                                const Icon = option.icon;
                                const isActive = chartType === option.value;
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setChartType(option.value)}
                                        aria-pressed={isActive}
                                        aria-label={option.label}
                                        title={option.label}
                                        className={cn(
                                            'inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors',
                                            isActive
                                                ? 'bg-primary text-primary-foreground shadow-sm'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {isStatsLoading ? (
                        <div className="mt-4 flex justify-end">
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                Updating…
                            </span>
                        </div>
                    ) : null}

                    <div className="mt-2">
                        {statsError ? (
                            <div className="mt-3 flex h-60 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-4 text-center text-sm text-destructive">
                                {statsError}
                            </div>
                        ) : isStatsLoading && buckets.length === 0 ? (
                            <div className="mt-3 flex h-60 items-center justify-center gap-2 rounded-xl border border-border bg-muted/20 text-sm text-muted-foreground" role="status">
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                Loading job statistics…
                            </div>
                        ) : (
                            <div className={cn('h-72 w-full min-w-0 transition-opacity duration-200', isStatsLoading && 'opacity-50')}>
                                <ResponsiveContainer width="100%" height="100%">
                                    {chartType === 'line' ? (
                                        <LineChart
                                            data={buckets}
                                            margin={{ top: 16, right: 12, left: 0, bottom: 4 }}
                                        >
                                            <CartesianGrid
                                                vertical={false}
                                                stroke={CHART_GRID_COLOR}
                                                strokeDasharray="3 3"
                                                strokeOpacity={0.7}
                                            />
                                            <XAxis
                                                dataKey="label"
                                                tickLine={false}
                                                axisLine={false}
                                                tick={CHART_AXIS_TICK}
                                                tickMargin={8}
                                                interval="preserveStartEnd"
                                                minTickGap={12}
                                            />
                                            <YAxis
                                                width={44}
                                                domain={[0, activeAxisMax]}
                                                ticks={getAxisTicks(activeAxisMax)}
                                                tickLine={false}
                                                axisLine={false}
                                                tick={CHART_AXIS_TICK}
                                                tickFormatter={formatAxisValue}
                                                interval={0}
                                            />
                                            <Tooltip
                                                cursor={{ stroke: CHART_GRID_COLOR, strokeWidth: 1 }}
                                                contentStyle={CHART_TOOLTIP_STYLE}
                                                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                                                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                                                wrapperStyle={{ outline: 'none' }}
                                                formatter={(value, name) => [formatTooltipValue(value), name]}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="jobViews"
                                                name="Job View"
                                                stroke={VIEW_COLOR}
                                                strokeWidth={2.5}
                                                dot={{ r: 4, fill: VIEW_COLOR, stroke: CARD_COLOR, strokeWidth: 2 }}
                                                activeDot={{ r: 6, strokeWidth: 0 }}
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="jobApplied"
                                                name="Job Applied"
                                                stroke={APPLIED_COLOR}
                                                strokeWidth={2.5}
                                                dot={{ r: 4, fill: APPLIED_COLOR, stroke: CARD_COLOR, strokeWidth: 2 }}
                                                activeDot={{ r: 6, strokeWidth: 0 }}
                                            />
                                        </LineChart>
                                    ) : (
                                        <BarChart
                                            data={buckets}
                                            margin={{ top: 16, right: 12, left: 0, bottom: 4 }}
                                            barCategoryGap="24%"
                                        >
                                            <CartesianGrid
                                                vertical={false}
                                                stroke={CHART_GRID_COLOR}
                                                strokeDasharray="3 3"
                                                strokeOpacity={0.7}
                                            />
                                            <XAxis
                                                dataKey="label"
                                                tickLine={false}
                                                axisLine={false}
                                                tick={CHART_AXIS_TICK}
                                                tickMargin={8}
                                                interval="preserveStartEnd"
                                                minTickGap={12}
                                            />
                                            <YAxis
                                                width={44}
                                                domain={[0, stackedAxisMax]}
                                                ticks={getAxisTicks(stackedAxisMax)}
                                                tickLine={false}
                                                axisLine={false}
                                                tick={CHART_AXIS_TICK}
                                                tickFormatter={formatAxisValue}
                                                interval={0}
                                            />
                                            <Tooltip
                                                cursor={{ fill: 'hsl(var(--muted))', fillOpacity: 0.35 }}
                                                contentStyle={CHART_TOOLTIP_STYLE}
                                                labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                                                itemStyle={CHART_TOOLTIP_ITEM_STYLE}
                                                wrapperStyle={{ outline: 'none' }}
                                                formatter={(value, name) => [formatTooltipValue(value), name]}
                                            />
                                            <Bar
                                                dataKey="jobApplied"
                                                name="Job Applied"
                                                stackId="statistics"
                                                fill={APPLIED_COLOR}
                                                stroke={CARD_COLOR}
                                                strokeWidth={1.5}
                                                maxBarSize={40}
                                            />
                                            <Bar
                                                dataKey="jobViews"
                                                name="Job View"
                                                stackId="statistics"
                                                fill={VIEW_COLOR}
                                                stroke={CARD_COLOR}
                                                strokeWidth={1.5}
                                                radius={[6, 6, 0, 0]}
                                                maxBarSize={40}
                                            />
                                        </BarChart>
                                    )}
                                </ResponsiveContainer>
                            </div>
                        )}

                        {!statsError ? (
                            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs font-medium text-muted-foreground">
                                <span className="inline-flex items-center gap-2">
                                    <span className="h-3 w-3 rounded-sm bg-orange-500" aria-hidden="true" />
                                    Job View
                                </span>
                                <span className="inline-flex items-center gap-2">
                                    <span className="h-3 w-3 rounded-sm bg-primary" aria-hidden="true" />
                                    Job Applied
                                </span>
                            </div>
                        ) : null}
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
