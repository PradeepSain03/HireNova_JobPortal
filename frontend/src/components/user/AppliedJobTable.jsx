import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
    Building2,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Clock,
    Eye,
    Loader2,
    MapPin,
    RotateCcw,
    Search,
} from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { cn } from '@/lib/utils';
import useApi from '@/hooks/useApi';
import { APPLICATION_API_END_POINT } from '@/utils/constant';
import ApplicationDetailsDialog from './ApplicationDetailsDialog';

const PAGE_SIZE = 6;

const STATUS_META = {
    pending: { label: 'Pending', className: 'border-border bg-muted text-muted-foreground' },
    viewed: { label: 'Viewed', className: 'border-info/30 bg-info/10 text-info' },
    reviewed: { label: 'Reviewed', className: 'border-info/30 bg-info/10 text-info' },
    shortlisted: { label: 'Shortlisted', className: 'border-success/30 bg-success/10 text-success' },
    interview: { label: 'Interview', className: 'border-primary/30 bg-primary/10 text-primary' },
    accepted: { label: 'Accepted', className: 'border-success/30 bg-success/10 text-success' },
    rejected: { label: 'Rejected', className: 'border-destructive/30 bg-destructive/10 text-destructive' },
};

const STATUS_FILTER_OPTIONS = [
    { value: 'all', label: 'All statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'viewed', label: 'Viewed' },
    { value: 'reviewed', label: 'Reviewed' },
    { value: 'shortlisted', label: 'Shortlisted' },
    { value: 'interview', label: 'Interview' },
    { value: 'accepted', label: 'Accepted' },
    { value: 'rejected', label: 'Rejected' },
];

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest applied first' },
    { value: 'oldest', label: 'Oldest applied first' },
    { value: 'job_az', label: 'Job title A–Z' },
    { value: 'job_za', label: 'Job title Z–A' },
    { value: 'company_az', label: 'Company A–Z' },
    { value: 'company_za', label: 'Company Z–A' },
];

const INTERVIEW_STATUS_META = {
    scheduled: { label: 'Scheduled', className: 'border-primary/30 bg-primary/10 text-primary' },
    completed: { label: 'Completed', className: 'border-success/30 bg-success/10 text-success' },
    cancelled: { label: 'Cancelled', className: 'border-destructive/30 bg-destructive/10 text-destructive' },
};

const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDateTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const isHttpLink = (value = '') => /^https?:\/\//i.test(String(value).trim());

const getPageNumbers = (currentPage, totalPages) => {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    return Array.from({ length: 5 }, (_, index) => start + index);
};

const AppliedJobTable = () => {
    const { user } = useSelector((store) => store.auth);
    const api = useApi();

    const [applications, setApplications] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 1,
        totalApplications: 0,
        limit: PAGE_SIZE,
    });
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [page, setPage] = useState(1);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [selectedInterview, setSelectedInterview] = useState(null);
    const [detailApplication, setDetailApplication] = useState(null);
    const [candidateProfile, setCandidateProfile] = useState(null);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(searchTerm.trim());
            setPage(1);
        }, 350);
        return () => clearTimeout(timeout);
    }, [searchTerm]);

    useEffect(() => {
        if (!user) return undefined;
        let isCancelled = false;

        const fetchApplications = async () => {
            setIsLoading(true);
            setError('');
            try {
                const res = await api.get(`${APPLICATION_API_END_POINT}/get`, {
                    query: {
                        search: debouncedSearch,
                        status: statusFilter,
                        sort: sortBy,
                        page,
                        limit: PAGE_SIZE,
                    },
                });

                if (isCancelled) return;
                if (!res.data?.success) {
                    throw new Error(res.data?.message || 'Unable to load your applications.');
                }

                const list = Array.isArray(res.data.application)
                    ? res.data.application
                    : (Array.isArray(res.data.applications) ? res.data.applications : []);
                const serverPagination = res.data.pagination || {};

                setApplications(list);
                setCandidateProfile(res.data.candidate || null);
                const resolvedPage = Number(serverPagination.currentPage || serverPagination.page || page) || 1;
                setPagination({
                    currentPage: resolvedPage,
                    totalPages: Math.max(1, Number(serverPagination.totalPages) || 1),
                    totalApplications: Number.isFinite(Number(serverPagination.totalApplications))
                        ? Number(serverPagination.totalApplications)
                        : list.length,
                    limit: Number(serverPagination.limit) || PAGE_SIZE,
                });

                if (resolvedPage !== page) setPage(resolvedPage);
            } catch (fetchError) {
                if (isCancelled) return;
                setError(fetchError.message || 'Unable to load your applications.');
                setApplications([]);
                setPagination({ currentPage: 1, totalPages: 1, totalApplications: 0, limit: PAGE_SIZE });
            } finally {
                if (!isCancelled) setIsLoading(false);
            }
        };

        fetchApplications();
        return () => {
            isCancelled = true;
        };
    }, [api, user, debouncedSearch, statusFilter, sortBy, page, refreshKey]);

    const totalApplications = pagination.totalApplications;
    const totalPages = pagination.totalPages;
    const safePage = pagination.currentPage;
    const limit = pagination.limit || PAGE_SIZE;
    const startItem = totalApplications === 0 ? 0 : (safePage - 1) * limit + 1;
    const endItem = Math.min(safePage * limit, totalApplications);
    const hasActiveFilters = Boolean(searchTerm.trim()) || statusFilter !== 'all' || sortBy !== 'newest';

    const clearFilters = () => {
        setSearchTerm('');
        setDebouncedSearch('');
        setStatusFilter('all');
        setSortBy('newest');
        setPage(1);
    };

    return (
        <section className="space-y-5" aria-label="Applied jobs list">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
                <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_190px_210px_auto]">
                    <div className="relative">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search by job title, company, or location..."
                            aria-label="Search applications"
                            className="pl-9"
                        />
                    </div>

                    <Select
                        value={statusFilter}
                        onValueChange={(value) => {
                            setStatusFilter(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger aria-label="Filter applications by status">
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            {STATUS_FILTER_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select
                        value={sortBy}
                        onValueChange={(value) => {
                            setSortBy(value);
                            setPage(1);
                        }}
                    >
                        <SelectTrigger aria-label="Sort applications">
                            <SelectValue placeholder="Sort applications" />
                        </SelectTrigger>
                        <SelectContent>
                            {SORT_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Button
                        type="button"
                        variant="outline"
                        className="gap-2"
                        onClick={clearFilters}
                        disabled={!hasActiveFilters}
                    >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Reset
                    </Button>
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                    {statusFilter === 'interview'
                        ? 'Showing applications with a scheduled or completed interview.'
                        : 'Search, status filtering, sorting, and pagination are handled by the server.'}
                </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Applied On</TableHead>
                                <TableHead>Job Role</TableHead>
                                <TableHead>Company</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-12 text-center">
                                        <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                            Loading your applications…
                                        </span>
                                    </TableCell>
                                </TableRow>
                            ) : error ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-10 text-center">
                                        <p className="text-sm font-medium text-destructive">{error}</p>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="mt-3"
                                            onClick={() => setRefreshKey((current) => current + 1)}
                                        >
                                            Try again
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ) : applications.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-10 text-center">
                                        <p className="text-sm font-medium text-foreground">
                                            No applications found
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {hasActiveFilters
                                                ? 'Try adjusting your search or filters.'
                                                : "You haven't applied to any jobs yet."}
                                        </p>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                applications.map((application) => {
                                    const currentStatus = String(
                                        application?.currentStatus || application?.status || 'pending'
                                    ).toLowerCase();
                                    const statusMeta = STATUS_META[currentStatus] || STATUS_META.pending;
                                    const job = application?.job;
                                    const companyName = job?.company?.name || 'Company not specified';
                                    const interview = application?.interview || null;
                                    const interviewStatus = String(interview?.status || '').toLowerCase();
                                    const hasInterviewButton = Boolean(
                                        interview?.scheduledAt
                                        && ['scheduled', 'completed'].includes(interviewStatus)
                                    );

                                    return (
                                        <TableRow key={application._id}>
                                            <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                                                {formatDate(application?.createdAt)}
                                            </TableCell>
                                            <TableCell className="min-w-[190px]">
                                                <p className="font-medium text-foreground">
                                                    {job?.title || 'Job'}
                                                </p>
                                                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                                                    {job?.opportunityType ? (
                                                        <span>{job.opportunityType}</span>
                                                    ) : null}
                                                    {job?.location ? (
                                                        <span className="inline-flex items-center gap-1">
                                                            <MapPin className="h-3 w-3" aria-hidden="true" />
                                                            {job.location}
                                                        </span>
                                                    ) : null}
                                                </p>
                                            </TableCell>
                                            <TableCell className="min-w-[150px]">
                                                <span className="inline-flex items-center gap-2 text-sm text-foreground">
                                                    <Building2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                                                    {companyName}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="outline"
                                                    className={cn('whitespace-nowrap', statusMeta.className)}
                                                >
                                                    {statusMeta.label}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex flex-wrap items-center justify-end gap-2">
                                                    <Button
                                                        type="button"
                                                    
                                                        size="sm"
                                                        className="gap-1.5 whitespace-nowrap"
                                                        onClick={() => setDetailApplication(application)}
                                                        aria-label={`View job and user details for ${job?.title || 'job'}`}
                                                    >
                                                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                        
                                                    </Button>
                                                    {hasInterviewButton ? (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            className="gap-1.5 whitespace-nowrap"
                                                            onClick={() => setSelectedInterview(application)}
                                                            aria-label={`View interview details for ${job?.title || 'job'}`}
                                                        >
                                                            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                                                            View Interview
                                                        </Button>
                                                    ) : null}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>

                <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-muted/20 px-4 py-3 sm:flex-row">
                    <p className="text-xs text-muted-foreground">
                        Showing <span className="font-semibold text-foreground">{startItem}</span>
                        {' '}–{' '}
                        <span className="font-semibold text-foreground">{endItem}</span>
                        {' '}of{' '}
                        <span className="font-semibold text-foreground">{totalApplications}</span>
                        {' '}{totalApplications === 1 ? 'application' : 'applications'}
                    </p>

                    {totalPages > 1 ? (
                        <nav className="flex items-center gap-1.5" aria-label="Applications pagination">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="gap-1"
                                disabled={safePage <= 1 || isLoading}
                                onClick={() => setPage(Math.max(1, safePage - 1))}
                            >
                                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                                Previous
                            </Button>
                            {getPageNumbers(safePage, totalPages).map((pageNumber) => (
                                <button
                                    key={pageNumber}
                                    type="button"
                                    onClick={() => setPage(pageNumber)}
                                    disabled={isLoading}
                                    aria-label={`Go to page ${pageNumber}`}
                                    aria-current={pageNumber === safePage ? 'page' : undefined}
                                    className={cn(
                                        'inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition-colors disabled:opacity-60',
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
                                disabled={safePage >= totalPages || isLoading}
                                onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                            >
                                Next
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </Button>
                        </nav>
                    ) : null}
                </div>
            </div>

            <Dialog
                open={Boolean(selectedInterview)}
                onOpenChange={(open) => { if (!open) setSelectedInterview(null); }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    {selectedInterview ? (() => {
                        const interview = selectedInterview.interview || {};
                        const interviewStatus = String(interview.status || 'scheduled').toLowerCase();
                        const interviewStatusMeta = INTERVIEW_STATUS_META[interviewStatus] || INTERVIEW_STATUS_META.scheduled;
                        const job = selectedInterview.job;
                        return (
                            <>
                                <DialogHeader>
                                    <DialogTitle>Interview details</DialogTitle>
                                    <DialogDescription>
                                        {job?.title || 'Job'} · {job?.company?.name || 'Company'}
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 px-4 py-3">
                                        <span className="text-sm font-medium text-foreground">Status</span>
                                        <Badge variant="outline" className={interviewStatusMeta.className}>
                                            {interviewStatusMeta.label}
                                        </Badge>
                                    </div>

                                    <div className="flex items-start gap-3 rounded-xl border border-border bg-background px-4 py-3">
                                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                        <div>
                                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                                Date &amp; time
                                            </p>
                                            <p className="mt-0.5 text-sm font-medium text-foreground">
                                                {formatDateTime(interview.scheduledAt)}
                                            </p>
                                            {interview.rescheduledAt ? (
                                                <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                                    Rescheduled on {formatDateTime(interview.rescheduledAt)}
                                                </p>
                                            ) : null}
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-border bg-background px-4 py-3">
                                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                            Mode
                                        </p>
                                        <p className="mt-0.5 text-sm font-medium text-foreground">
                                            {interview.mode || 'Not specified'}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-border bg-background px-4 py-3">
                                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                            Link / Location
                                        </p>
                                        {isHttpLink(interview.location) ? (
                                            <a
                                                href={String(interview.location).trim()}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-0.5 block break-all text-sm font-medium text-primary underline underline-offset-2 hover:text-primary/80"
                                            >
                                                {interview.location}
                                            </a>
                                        ) : (
                                            <p className="mt-0.5 break-words text-sm font-medium text-foreground">
                                                {interview.location || 'Not specified'}
                                            </p>
                                        )}
                                    </div>

                                    {interview.notes ? (
                                        <div className="rounded-xl border border-border bg-background px-4 py-3">
                                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                                Notes
                                            </p>
                                            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
                                                {interview.notes}
                                            </p>
                                        </div>
                                    ) : null}
                                </div>
                            </>
                        );
                    })() : null}
                </DialogContent>
            </Dialog>

            <ApplicationDetailsDialog
                application={detailApplication}
                user={candidateProfile || user}
                onClose={() => setDetailApplication(null)}
            />
        </section>
    );
};

export default AppliedJobTable;
