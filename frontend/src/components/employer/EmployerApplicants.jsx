import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft,
    BadgeCheck,
    Ban,
    Bookmark,
    BookmarkCheck,
    Briefcase,
    CalendarClock,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Eye,
    ExternalLink,
    FileText,
    GraduationCap,
    Languages,
    Loader2,
    Mail,
    Phone,
    Search,
    UserCheck,
    UserRound,
    X,
    XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { cn } from '@/lib/utils';
import useApi from '@/hooks/useApi';
import { APPLICATION_API_END_POINT } from '@/utils/constant';

const STATUS_BADGE_STYLES = {
    pending: 'bg-muted text-muted-foreground',
    viewed: 'bg-accent/10 text-accent',
    reviewed: 'bg-info/10 text-info',
    shortlisted: 'bg-success/10 text-success',
    accepted: 'bg-success/10 text-success',
    rejected: 'bg-destructive/10 text-destructive',
    blocked: 'bg-destructive/15 text-destructive',
};

const CANDIDATE_ACTIONS = [
    { label: 'Shortlist', value: 'shortlisted', variant: 'default', icon: UserCheck },
    { label: 'Mark as Hired', value: 'accepted', variant: 'default', icon: BadgeCheck },
    { label: 'Reject', value: 'rejected', variant: 'outline', icon: XCircle },
    { label: 'Block', value: 'blocked', variant: 'destructive', icon: Ban },
    { label: 'Mark as Reviewed', value: 'reviewed', variant: 'outline', icon: CheckCircle2 },
];

const INTERVIEW_MODES = ['Video Call', 'Phone Call', 'In Person'];

const INTERVIEW_STATUS_STYLES = {
    scheduled: 'bg-info/10 text-info',
    completed: 'bg-success/10 text-success',
    cancelled: 'bg-destructive/10 text-destructive',
};

const getInterviewStatus = (interview) => {
    if (!interview?.scheduledAt) return '';
    const storedStatus = String(interview.status || '').trim().toLowerCase();
    if (storedStatus === 'cancelled') return 'cancelled';
    if (storedStatus === 'completed') return 'completed';
    const scheduledTime = new Date(interview.scheduledAt).getTime();
    if (!Number.isNaN(scheduledTime) && scheduledTime <= Date.now()) return 'completed';
    return 'scheduled';
};

const getInterviewStatusMeta = (interview) => {
    const status = getInterviewStatus(interview);
    if (!status) return null;
    if (status === 'cancelled') {
        return { label: 'Interview Cancelled', className: 'bg-destructive/10 text-destructive' };
    }
    if (status === 'completed') {
        return { label: 'Interview Completed', className: 'bg-success/10 text-success' };
    }
    if (interview?.rescheduledAt) {
        return { label: 'Interview Rescheduled', className: 'bg-warning/10 text-warning' };
    }
    return { label: 'Interview Scheduled', className: 'bg-info/10 text-info' };
};

const PAGE_SIZE = 8;
const EMPTY_APPLICATIONS = [];

const STATUS_FILTER_OPTIONS = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'viewed', label: 'Viewed' },
    { value: 'reviewed', label: 'Reviewed' },
    { value: 'shortlisted', label: 'Shortlisted' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'blocked', label: 'Blocked' },
    { value: 'accepted', label: 'Accepted' },
];

const EXPERIENCE_FILTER_OPTIONS = [
    { value: 'all', label: 'All Experience' },
    { value: '0', label: 'Fresher (0 years)' },
    { value: '1-2', label: '1–2 years' },
    { value: '3-4', label: '3–4 years' },
    { value: '5+', label: '5+ years' },
];

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'az', label: 'Name A–Z' },
    { value: 'za', label: 'Name Z–A' },
];

const getExperienceYears = (applicant) => {
    const profile = applicant?.profile || {};
    const raw = String(profile.experience ?? '').trim();
    if (raw) {
        const match = raw.match(/\d+(\.\d+)?/);
        if (match) {
            const value = Number(match[0]);
            if (Number.isFinite(value)) return value;
        }
    }
    if (String(profile.userType || '').toLowerCase() === 'fresher') return 0;
    return null;
};

const matchesExperienceFilter = (applicant, filter) => {
    if (filter === 'all') return true;
    const years = getExperienceYears(applicant);
    if (years === null) return false;
    if (filter === '0') return years === 0;
    if (filter === '1-2') return years >= 1 && years < 3;
    if (filter === '3-4') return years >= 3 && years < 5;
    if (filter === '5+') return years >= 5;
    return true;
};

const getPageNumbers = (currentPage, totalPages) => {
    if (totalPages <= 5) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }
    const start = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
    return Array.from({ length: 5 }, (_, index) => start + index);
};

const multiValue = (value) => {
    if (Array.isArray(value)) return value.map((item) => String(item || '').trim()).filter(Boolean);
    if (!value) return [];
    return String(value).split(',').map((item) => item.trim()).filter(Boolean);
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
        .join('') || 'U'
);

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

const formatDate = (value) => {
    if (!value) return 'Not specified';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Not specified' : date.toLocaleDateString();
};

const formatDateTime = (value) => {
    if (!value) return 'Not specified';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Not specified';
    return date.toLocaleString(undefined, {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
};

const padNumber = (value) => String(value).padStart(2, '0');

const toDateInputValue = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;
};

const toTimeInputValue = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
};

const StatusBadge = ({ status }) => {
    const normalized = String(status || 'pending').toLowerCase();
    return (
        <span
            className={cn(
                'inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize',
                STATUS_BADGE_STYLES[normalized] || 'bg-muted text-muted-foreground',
            )}
        >
            {normalized}
        </span>
    );
};

StatusBadge.propTypes = {
    status: PropTypes.string,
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

DetailField.propTypes = {
    label: PropTypes.string.isRequired,
    value: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.number,
        PropTypes.arrayOf(PropTypes.string),
    ]),
    children: PropTypes.node,
    className: PropTypes.string,
};

DetailField.defaultProps = {
    value: '',
    children: null,
    className: '',
};

const DetailSection = ({ title, icon: Icon, children }) => (
    <section className="rounded-xl border border-border bg-muted/20 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            {Icon ? <Icon className="h-4 w-4 text-primary" aria-hidden="true" /> : null}
            {title}
        </h3>
        <dl className="mt-3 grid gap-4 sm:grid-cols-2">
            {children}
        </dl>
    </section>
);

DetailSection.propTypes = {
    title: PropTypes.string.isRequired,
    icon: PropTypes.elementType,
    children: PropTypes.node,
};

DetailSection.defaultProps = {
    icon: null,
    children: null,
};

const EmployerApplicants = () => {
    const params = useParams();
    const [searchParams] = useSearchParams();
    const applicationParam = searchParams.get('application') || '';
    const api = useApi();
    const [applicants, setApplicants] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [updatingId, setUpdatingId] = useState('');
    const [pendingAction, setPendingAction] = useState('');
    const [selectedApplicationId, setSelectedApplicationId] = useState('');
    const [dialogView, setDialogView] = useState('details');
    const [isScheduling, setIsScheduling] = useState(false);
    const [cancellingId, setCancellingId] = useState('');
    const [savedApplicantIds, setSavedApplicantIds] = useState([]);
    const [bookmarkTarget, setBookmarkTarget] = useState(null);
    const [isSavingBookmark, setIsSavingBookmark] = useState(false);
    const [isBookmarkSuccessOpen, setIsBookmarkSuccessOpen] = useState(false);
    const [savedCandidateName, setSavedCandidateName] = useState('');
    const viewedRequestsRef = useRef(new Set());
    const [interviewForm, setInterviewForm] = useState({
        date: '',
        time: '',
        mode: 'Video Call',
        location: '',
        notes: '',
    });
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [experienceFilter, setExperienceFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');
    const [currentPage, setCurrentPage] = useState(1);

    const jobId = params.id;
    const applications = useMemo(
        () => (Array.isArray(applicants?.applications) ? applicants.applications : EMPTY_APPLICATIONS),
        [applicants],
    );
    const selectedApplication = applications.find((item) => item._id === selectedApplicationId) || null;

    const filteredApplications = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return applications
            .filter((item) => {
                const applicant = item?.applicant || {};
                const status = String(item?.status || 'pending').toLowerCase();
                if (statusFilter !== 'all' && status !== statusFilter) return false;
                if (!matchesExperienceFilter(applicant, experienceFilter)) return false;
                if (!query) return true;

                const name = getApplicantName(applicant).toLowerCase();
                const email = String(applicant.email || '').toLowerCase();
                const skills = multiValue(applicant.profile?.skills).join(' ').toLowerCase();
                return name.includes(query) || email.includes(query) || skills.includes(query);
            })
            .sort((first, second) => {
                const firstDate = new Date(first.createdAt || first.applicant?.createdAt || 0).getTime();
                const secondDate = new Date(second.createdAt || second.applicant?.createdAt || 0).getTime();
                if (sortBy === 'newest') return secondDate - firstDate;
                if (sortBy === 'oldest') return firstDate - secondDate;

                const firstName = getApplicantName(first.applicant).toLowerCase();
                const secondName = getApplicantName(second.applicant).toLowerCase();
                if (sortBy === 'az') return firstName.localeCompare(secondName);
                if (sortBy === 'za') return secondName.localeCompare(firstName);
                return 0;
            });
    }, [applications, searchQuery, statusFilter, experienceFilter, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredApplications.length / PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedApplications = filteredApplications.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE,
    );
    const startItem = filteredApplications.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
    const endItem = Math.min(safePage * PAGE_SIZE, filteredApplications.length);
    const hasActiveFilters = Boolean(searchQuery.trim())
        || statusFilter !== 'all'
        || experienceFilter !== 'all'
        || sortBy !== 'newest';

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, experienceFilter, sortBy]);

    // Open the candidate details dialog when navigated with ?application=<id>.
    useEffect(() => {
        if (!applicationParam) return;
        if (!applications.some((item) => item._id === applicationParam)) return;
        setDialogView('details');
        setSelectedApplicationId(applicationParam);
    }, [applicationParam, applications]);

    // The first time an employer opens a pending candidate's profile, mark it as viewed.
    useEffect(() => {
        if (!selectedApplicationId) return;
        const applicationId = String(selectedApplicationId);
        if (viewedRequestsRef.current.has(applicationId)) return;
        viewedRequestsRef.current.add(applicationId);

        const markViewed = async () => {
            try {
                const res = await api.post(`${APPLICATION_API_END_POINT}/view/${applicationId}`);
                if (res.data?.success && res.data.updated) {
                    setApplicants((current) => ({
                        ...(current || {}),
                        applications: (current?.applications || []).map((item) => (
                            item._id === applicationId
                                ? {
                                    ...item,
                                    status: res.data.status || 'viewed',
                                    viewedAt: res.data.viewedAt || item.viewedAt || new Date().toISOString(),
                                }
                                : item
                        )),
                    }));
                }
            } catch (viewError) {
                viewedRequestsRef.current.delete(applicationId);
            }
        };

        markViewed();
    }, [api, selectedApplicationId]);

    const clearFilters = () => {
        setSearchQuery('');
        setStatusFilter('all');
        setExperienceFilter('all');
        setSortBy('newest');
        setCurrentPage(1);
    };

    useEffect(() => {
        let cancelled = false;

        const fetchApplicants = async () => {
            try {
                setIsLoading(true);
                setError('');
                const res = await api.get(`${APPLICATION_API_END_POINT}/${jobId}/applicants`);
                if (cancelled) return;
                if (res.data?.job) {
                    setApplicants(res.data.job);
                    const savedIds = Array.isArray(res.data.savedApplicantIds)
                        ? res.data.savedApplicantIds.map((id) => String(id))
                        : [];
                    setSavedApplicantIds(savedIds);
                } else if (res.data?.success === false) throw new Error(res.data?.message || 'Unable to load applicants.');
                else if (res.data?.succees === false) throw new Error(res.data?.message || 'Unable to load applicants.');
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load applicants.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        if (jobId) fetchApplicants();
        return () => { cancelled = true; };
    }, [api, jobId]);

    const updateStatus = async (status, applicationId) => {
        if (!applicationId || updatingId) return false;
        try {
            setUpdatingId(applicationId);
            setPendingAction(status.toLowerCase());
            const res = await api.post(`${APPLICATION_API_END_POINT}/status/${applicationId}/update`, { status });
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to update status.');
            setApplicants((current) => ({
                ...(current || {}),
                applications: (current?.applications || []).map((item) => (
                    item._id === applicationId
                        ? {
                            ...item,
                            status: status.toLowerCase(),
                            reviewedAt: res.data.reviewedAt || item.reviewedAt || null,
                        }
                        : item
                )),
            }));
            toast.success(res.data.message || 'Status updated successfully.');
            return true;
        } catch (updateError) {
            toast.error(updateError.message || 'Unable to update status.');
            return false;
        } finally {
            setUpdatingId('');
            setPendingAction('');
        }
    };

    const openDetails = (applicationId) => {
        setDialogView('details');
        setSelectedApplicationId(applicationId);
    };

    const isApplicationReviewed = (item) => (
        Boolean(item?.reviewedAt) || String(item?.status || 'pending').toLowerCase() === 'reviewed'
    );

    const handleMarkAsReviewed = (item) => {
        if (isApplicationReviewed(item)) return;
        updateStatus('Reviewed', item._id);
    };

    const handleDialogOpenChange = (open) => {
        if (!open) {
            setSelectedApplicationId('');
            setDialogView('details');
        }
    };

    const openScheduleView = () => {
        const existing = selectedApplication?.interview;
        const isCancelled = getInterviewStatus(existing) === 'cancelled';
        setInterviewForm({
            date: isCancelled ? '' : toDateInputValue(existing?.scheduledAt),
            time: isCancelled ? '' : toTimeInputValue(existing?.scheduledAt),
            mode: !isCancelled && existing?.mode ? existing.mode : 'Video Call',
            location: isCancelled ? '' : existing?.location || '',
            notes: isCancelled ? '' : existing?.notes || '',
        });
        setDialogView('schedule');
    };

    const handleScheduleSubmit = async (event) => {
        event.preventDefault();
        if (!selectedApplication?._id || isScheduling) return;

        const trimmedLocation = interviewForm.location.trim();
        const trimmedNotes = interviewForm.notes.trim();

        if (!interviewForm.date || !interviewForm.time) {
            toast.error('Interview date and time are required.');
            return;
        }
        if (!INTERVIEW_MODES.includes(interviewForm.mode)) {
            toast.error('Please select a valid interview mode.');
            return;
        }
        if (!trimmedLocation) {
            toast.error('Meeting link, location, or phone number is required.');
            return;
        }
        if (!trimmedNotes) {
            toast.error('Interview notes are required.');
            return;
        }

        const scheduledDate = new Date(`${interviewForm.date}T${interviewForm.time}`);
        if (Number.isNaN(scheduledDate.getTime())) {
            toast.error('Please choose a valid interview date and time.');
            return;
        }

        try {
            setIsScheduling(true);
            const res = await api.post(
                `${APPLICATION_API_END_POINT}/interview/${selectedApplication._id}/schedule`,
                {
                    scheduledAt: scheduledDate.toISOString(),
                    mode: interviewForm.mode,
                    location: trimmedLocation,
                    notes: trimmedNotes,
                },
            );
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to schedule interview.');
            setApplicants((current) => ({
                ...(current || {}),
                applications: (current?.applications || []).map((item) => (
                    item._id === selectedApplication._id
                        ? { ...item, interview: res.data.interview }
                        : item
                )),
            }));
            toast.success(res.data.message || 'Interview scheduled successfully.');
            setDialogView('details');
        } catch (scheduleError) {
            toast.error(scheduleError.message || 'Unable to schedule interview.');
        } finally {
            setIsScheduling(false);
        }
    };

    const handleBookmarkDialogChange = (open) => {
        if (!open && isSavingBookmark) return;
        if (!open) setBookmarkTarget(null);
    };

    const handleConfirmBookmark = async () => {
        if (!bookmarkTarget?._id || isSavingBookmark) return;
        const candidateName = getApplicantName(bookmarkTarget.applicant);
        const candidateId = String(bookmarkTarget.applicant?._id || '');

        try {
            setIsSavingBookmark(true);
            const res = await api.post(`${APPLICATION_API_END_POINT}/employer/bookmarks`, {
                applicationId: bookmarkTarget._id,
            });
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to save candidate.');

            const savedId = String(res.data?.bookmark?.applicant?._id || candidateId);
            if (savedId) {
                setSavedApplicantIds((current) => (
                    current.includes(savedId) ? current : [...current, savedId]
                ));
            }
            setSavedCandidateName(candidateName);
            setBookmarkTarget(null);
            setIsBookmarkSuccessOpen(true);
            toast.success(res.data.message || 'Candidate saved successfully.');
        } catch (bookmarkError) {
            toast.error(bookmarkError.message || 'Unable to save candidate.');
        } finally {
            setIsSavingBookmark(false);
        }
    };

    const handleCancelInterview = async (applicationId) => {
        if (!applicationId || cancellingId) return;
        try {
            setCancellingId(applicationId);
            const res = await api.post(`${APPLICATION_API_END_POINT}/interview/${applicationId}/cancel`);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to cancel interview.');
            setApplicants((current) => ({
                ...(current || {}),
                applications: (current?.applications || []).map((item) => (
                    item._id === applicationId
                        ? {
                            ...item,
                            interview: {
                                ...(item.interview || {}),
                                ...(res.data.interview || {}),
                                status: 'cancelled',
                            },
                        }
                        : item
                )),
            }));
            toast.success(res.data.message || 'Interview cancelled successfully.');
        } catch (cancelError) {
            toast.error(cancelError.message || 'Unable to cancel interview.');
        } finally {
            setCancellingId('');
        }
    };

    const renderCandidateDetails = (application) => {
        const applicant = application?.applicant || {};
        const profile = applicant.profile || {};
        const applicantName = getApplicantName(applicant);
        const status = String(application?.status || 'pending').toLowerCase();
        const reviewed = isApplicationReviewed(application);
        const appliedDate = formatDate(application?.createdAt || applicant.createdAt);
        const resumes = getResumeList(applicant, application);
        const screeningAnswers = Array.isArray(application?.screeningAnswers) ? application.screeningAnswers : [];
        const skills = multiValue(profile.skills);
        const areasOfInterest = multiValue(profile.areasOfInterest);
        const gender = multiValue(profile.gender);
        const languages = multiValue(profile.languages);
        const isUpdating = updatingId === application?._id;
        const interviewStatus = getInterviewStatus(application?.interview);
        const isCancelling = cancellingId === application?._id;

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
                            <StatusBadge status={status} />
                            <span className="text-xs text-muted-foreground">Applied on {appliedDate}</span>
                        </div>
                    </div>
                </div>

                {application?.interview?.scheduledAt && interviewStatus !== 'cancelled' ? (
                    <section className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
                                Scheduled interview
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
                            <DetailField label="Date & time" value={formatDateTime(application.interview.scheduledAt)} />
                            <DetailField label="Mode" value={application.interview.mode} />
                            <DetailField label="Meeting link / location" value={application.interview.location} />
                            <DetailField label="Notes" value={application.interview.notes} />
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
                ) : interviewStatus === 'cancelled' ? (
                    <section className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <XCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
                            Interview cancelled
                        </h3>
                        <p className="mt-1.5 text-sm text-muted-foreground">
                            This interview was cancelled. You can schedule a new interview for this candidate.
                        </p>
                    </section>
                ) : null}

                <DetailSection title="Personal details" icon={UserRound}>
                    <DetailField label="Full name" value={applicantName} />
                    <DetailField label="Email" value={applicant.email} />
                    <DetailField label="Contact number" value={applicant.phoneNumber} />
                    <DetailField label="Date of birth" value={profile.dateOfBirth} />
                    <DetailField label="Gender" value={gender} />
                    <DetailField label="Languages" value={languages} />
                    <DetailField label="Current city" value={profile.location} />
                    <DetailField label="Address" value={profile.address} />
                    <DetailField label="Bio" value={profile.bio} className="sm:col-span-2" />
                </DetailSection>

                <DetailSection title="Professional details" icon={Briefcase}>
                    <DetailField label="Profile type" value={profile.userType} />
                    <DetailField label="Currently looking for" value={profile.currentlyLookingFor} />
                    <DetailField label="Work mode" value={profile.workMode} />
                    <DetailField label="Experience" value={profile.experience} />
                    <DetailField label="Current company" value={profile.currentCompany} />
                    <DetailField label="Designation" value={profile.designation} />
                    <DetailField label="Education" value={profile.education} />
                    <DetailField label="Skills" value={skills} />
                    <DetailField label="Areas of interest" value={areasOfInterest} className="sm:col-span-2" />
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
                </DetailSection>

                <DetailSection title="Education details" icon={GraduationCap}>
                    <DetailField label="Student class" value={profile.studentClass} />
                    <DetailField label="College name" value={profile.collegeName} />
                    <DetailField label="Stream" value={profile.stream} />
                    <DetailField label="College start year" value={profile.startYear} />
                    <DetailField label="College end year" value={profile.endYear} />
                    <DetailField label="Break reason" value={profile.breakReason} />
                    <DetailField label="Break duration" value={profile.breakDuration} />
                </DetailSection>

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

                <div className="flex flex-col gap-4 border-t border-border pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                        {CANDIDATE_ACTIONS.map((action) => {
                            if (status === 'shortlisted' && action.value === 'rejected') return null;
                            if (action.value === 'accepted' && !['shortlisted', 'accepted'].includes(status)) return null;
                            const Icon = action.icon;
                            const isCurrentStatus = status === action.value;
                            const isReviewLocked = action.value === 'reviewed' && reviewed;
                            return (
                                <Button
                                    key={action.value}
                                    type="button"
                                    variant={action.variant}
                                    size="sm"
                                    className="gap-1.5"
                                    disabled={isUpdating || isCancelling || isCurrentStatus || isReviewLocked}
                                    onClick={() => updateStatus(action.value, application._id)}
                                >
                                    {isUpdating && pendingAction === action.value ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    ) : (
                                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                    {isReviewLocked ? 'Reviewed' : action.label}
                                </Button>
                            );
                        })}

                        {status === 'shortlisted' ? (
                            <Button
                                type="button"
                                size="sm"
                                className="gap-1.5"
                                disabled={isCancelling}
                                onClick={openScheduleView}
                            >
                                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                                {application?.interview?.scheduledAt && interviewStatus !== 'cancelled'
                                    ? 'Reschedule Interview'
                                    : 'Schedule Interview'}
                            </Button>
                        ) : null}
                    </div>
                    <div className="flex justify-end">
                        <Button type="button" variant="ghost" size="sm" onClick={() => handleDialogOpenChange(false)}>
                            Close
                        </Button>
                    </div>
                </div>
            </div>
        );
    };

    const renderScheduleForm = (application) => {
        const applicantName = getApplicantName(application?.applicant);
        return (
            <form onSubmit={handleScheduleSubmit} className="space-y-4">
                <div className="rounded-xl border border-border bg-muted/20 p-4">
                    <p className="text-sm font-semibold text-foreground">{applicantName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Fill in all interview details for this shortlisted candidate. All fields are required.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="interview-date">
                            Interview date <span className="text-destructive" aria-hidden="true">*</span>
                        </Label>
                        <Input
                            id="interview-date"
                            type="date"
                            value={interviewForm.date}
                            onChange={(event) => setInterviewForm((current) => ({ ...current, date: event.target.value }))}
                            required
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="interview-time">
                            Interview time <span className="text-destructive" aria-hidden="true">*</span>
                        </Label>
                        <Input
                            id="interview-time"
                            type="time"
                            value={interviewForm.time}
                            onChange={(event) => setInterviewForm((current) => ({ ...current, time: event.target.value }))}
                            required
                        />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="interview-mode">
                        Interview mode <span className="text-destructive" aria-hidden="true">*</span>
                    </Label>
                    <select
                        id="interview-mode"
                        value={interviewForm.mode}
                        onChange={(event) => setInterviewForm((current) => ({ ...current, mode: event.target.value }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        required
                    >
                        {INTERVIEW_MODES.map((mode) => (
                            <option key={mode} value={mode}>{mode}</option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="interview-location">
                        Meeting link, location, or phone number <span className="text-destructive" aria-hidden="true">*</span>
                    </Label>
                    <Input
                        id="interview-location"
                        type="text"
                        value={interviewForm.location}
                        onChange={(event) => setInterviewForm((current) => ({ ...current, location: event.target.value }))}
                        placeholder="Add a meeting link, address, or contact number"
                        maxLength={300}
                        required
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="interview-notes">
                        Notes for the candidate <span className="text-destructive" aria-hidden="true">*</span>
                    </Label>
                    <textarea
                        id="interview-notes"
                        rows={3}
                        value={interviewForm.notes}
                        onChange={(event) => setInterviewForm((current) => ({ ...current, notes: event.target.value }))}
                        placeholder="Enter instructions or preparation notes for the candidate"
                        maxLength={1000}
                        className="flex min-h-[88px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        required
                    />
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDialogView('details')}
                        disabled={isScheduling}
                    >
                        Back to details
                    </Button>
                    <Button type="submit" className="gap-2" disabled={isScheduling}>
                        {isScheduling ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarClock className="h-4 w-4" aria-hidden="true" />}
                        Save interview
                    </Button>
                </div>
            </form>
        );
    };

    return (
        <>
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7">
                    <Link to="/employer/jobs" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary">
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        Back to jobs
                    </Link>
                    <p className="mt-5 text-sm font-semibold text-primary">Employer applicants</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">{applicants?.title || 'Applicants'}</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        {applications.length} {applications.length === 1 ? 'applicant' : 'applicants'} for this employer role.
                    </p>
                </section>

                {error && <p className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}

                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-12 text-muted-foreground" role="status">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Loading applicants…
                    </div>
                ) : applications.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                        <UserRound className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
                        <h2 className="mt-3 text-lg font-semibold">No applicants yet</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Applications for this job will appear here.</p>
                    </div>
                ) : (
                    <>
                        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                            <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
                                <div className="relative">
                                    <Search
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                    <Input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(event) => setSearchQuery(event.target.value)}
                                        placeholder="Search by name, email, or skills…"
                                        className="pl-9 pr-9"
                                        aria-label="Search applicants by name, email, or skills"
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
                                    aria-label="Filter applicants by status"
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                    {STATUS_FILTER_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>

                                <select
                                    value={experienceFilter}
                                    onChange={(event) => setExperienceFilter(event.target.value)}
                                    aria-label="Filter applicants by experience"
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                    {EXPERIENCE_FILTER_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>

                                <select
                                    value={sortBy}
                                    onChange={(event) => setSortBy(event.target.value)}
                                    aria-label="Sort applicants"
                                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                >
                                    {SORT_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                <p>
                                    Showing <span className="font-semibold text-foreground">{filteredApplications.length}</span>
                                    {' '}of <span className="font-semibold text-foreground">{applications.length}</span>
                                    {' '}{applications.length === 1 ? 'applicant' : 'applicants'}
                                </p>
                                {hasActiveFilters ? (
                                    <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                                        Clear filters
                                    </Button>
                                ) : null}
                            </div>
                        </section>

                        {filteredApplications.length === 0 ? (
                            <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-10 text-center shadow-sm">
                                <Search className="mx-auto h-7 w-7 text-muted-foreground" aria-hidden="true" />
                                <h2 className="mt-3 text-lg font-semibold">No applicants match your filters</h2>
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
                                    <table className="w-full min-w-[960px] text-left text-sm">
                                        <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                                            <tr className=" text-center">
                                                <th className="px-4 py-3 font-semibold">Mark as Reviewed</th>
                                                <th className="px-4 py-3 font-semibold">Name</th>
                                                <th className="px-4 py-3 font-semibold">Email</th>
                                                <th className="px-4 py-3 font-semibold">Contact</th>
                                                <th className="px-4 py-3 font-semibold">Date</th>
                                                <th className="px-4 py-3 font-semibold">Status</th>
                                                <th className="px-4 py-3 text-center font-semibold">Saved</th>
                                                <th className="px-4 py-3 text-center font-semibold ">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {paginatedApplications.map((item) => {
                                                const applicant = item?.applicant || {};
                                                const status = String(item.status || 'pending').toLowerCase();
                                                const interviewMeta = getInterviewStatusMeta(item.interview);
                                                const isUpdating = updatingId === item._id;
                                                const isReviewed = isApplicationReviewed(item);
                                                const applicantName = getApplicantName(applicant);
                                                const applicantId = String(applicant?._id || '');
                                                const isSaved = Boolean(applicantId) && savedApplicantIds.includes(applicantId);

                                                return (
                                                    <tr key={item._id} className="align-top">
                                                        <td className="px-4 py-4 text-center">
                                                            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isReviewed}
                                                                    disabled={isReviewed || isUpdating}
                                                                    onChange={() => handleMarkAsReviewed(item)}
                                                                    aria-label={`Mark ${applicantName} as reviewed`}
                                                                    className="h-4 w-4 cursor-pointer rounded border border-input accent-primary disabled:cursor-not-allowed disabled:opacity-60 "
                                                                />
                                                                {isUpdating && pendingAction === 'reviewed' ? (
                                                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                                                ) : (
                                                                    <span>{isReviewed ? 'Reviewed' : ''}</span>
                                                                )}
                                                            </label>
                                                        </td>
                                                        <td className="px-4 py-4 font-medium">{applicantName}</td>
                                                        <td className="px-4 py-4 text-muted-foreground">{applicant.email || 'Not specified'}</td>
                                                        <td className="px-4 py-4 text-muted-foreground">{applicant.phoneNumber || 'Not specified'}</td>
                                                        <td className="px-4 py-4 text-muted-foreground">{formatDate(item.createdAt || applicant.createdAt)}</td>
                                                        <td className="px-4 py-4">
                                                            <div className="flex flex-col items-start gap-1.5">
                                                                <StatusBadge status={status} />
                                                                {interviewMeta ? (
                                                                    <span
                                                                        className={cn(
                                                                            'inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold',
                                                                            interviewMeta.className,
                                                                        )}
                                                                    >
                                                                        {interviewMeta.label}
                                                                    </span>
                                                                ) : null}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-4 text-center">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="icon"
                                                                className={cn(
                                                                    'h-8 w-8 disabled:cursor-default disabled:opacity-100',
                                                                    isSaved
                                                                        ? 'border-primary/40 bg-primary/10 text-primary disabled:border-primary/40 disabled:bg-primary/10 disabled:text-primary'
                                                                        : 'text-muted-foreground hover:border-primary/40 hover:bg-primary/10 hover:text-primary',
                                                                )}
                                                                title={isSaved ? 'Saved in Talent Bookmarks' : 'Save candidate for future'}
                                                                aria-label={isSaved
                                                                    ? `${applicantName} is saved in Talent Bookmarks`
                                                                    : `Save ${applicantName} to Talent Bookmarks`}
                                                                disabled={isSaved}
                                                                onClick={() => setBookmarkTarget(item)}
                                                            >
                                                                {isSaved ? (
                                                                    <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                                                                ) : (
                                                                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                                                                )}
                                                            </Button>
                                                        </td>
                                                        <td className="px-4 py-4 text-right">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                className="gap-1.5"
                                                                onClick={() => openDetails(item._id)}
                                                            >
                                                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                                View Details
                                                            </Button>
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
                                        <span className="font-semibold text-foreground">{filteredApplications.length}</span>
                                        {' '}{filteredApplications.length === 1 ? 'applicant' : 'applicants'}
                                    </p>

                                    {totalPages > 1 ? (
                                        <nav className="flex items-center gap-1.5" aria-label="Applicants pagination">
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

            <Dialog open={Boolean(selectedApplication)} onOpenChange={handleDialogOpenChange} className>
                <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
                    {selectedApplication ? (
                        dialogView === 'schedule' ? (
                            <>
                                <DialogHeader>
                                    <DialogTitle className="flex items-center gap-2">
                                        <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" />
                                        Schedule interview
                                    </DialogTitle>
                                    <DialogDescription>
                                        Set the interview details for {getApplicantName(selectedApplication.applicant)}.
                                    </DialogDescription>
                                </DialogHeader>
                                {renderScheduleForm(selectedApplication)}
                            </>
                        ) : (
                            <>
                                <DialogHeader>
                                    <DialogTitle>Candidate profile</DialogTitle>
                                    <DialogDescription>
                                        All profile details and application actions for this candidate.
                                    </DialogDescription>
                                </DialogHeader>
                                {renderCandidateDetails(selectedApplication)}
                            </>
                        )
                    ) : null}
                </DialogContent>
            </Dialog>

            <Dialog open={Boolean(bookmarkTarget)} onOpenChange={handleBookmarkDialogChange}>
                <DialogContent className="max-w-md">
                    {bookmarkTarget ? (() => {
                        const targetApplicant = bookmarkTarget.applicant || {};
                        const targetName = getApplicantName(targetApplicant);
                        return (
                            <>
                                <DialogHeader>
                                    <DialogTitle className="flex items-center gap-2.5">
                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                            <Bookmark className="h-4 w-4" aria-hidden="true" />
                                        </span>
                                        Save candidate
                                    </DialogTitle>
                                    <DialogDescription>
                                        Keep this candidate profile for future opportunities.
                                    </DialogDescription>
                                </DialogHeader>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/20 p-3">
                                        <Avatar className="h-11 w-11 shrink-0 border border-border bg-primary/10">
                                            {targetApplicant?.profile?.profilePhoto ? (
                                                <AvatarImage src={targetApplicant.profile.profilePhoto} alt="" className="object-cover" />
                                            ) : null}
                                            <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                                                {getInitials(targetName)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-foreground">{targetName}</p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {targetApplicant.email || 'Email not specified'}
                                            </p>
                                        </div>
                                    </div>

                                    <p className="text-sm leading-relaxed text-muted-foreground">
                                        Are you sure you want to save{' '}
                                        <span className="font-semibold text-foreground">{targetName}</span>
                                        {' '}in Talent Bookmarks for future opportunities?
                                    </p>

                                    <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => setBookmarkTarget(null)}
                                            disabled={isSavingBookmark}
                                        >
                                            Cancel
                                        </Button>
                                        <Button
                                            type="button"
                                            className="gap-2"
                                            onClick={handleConfirmBookmark}
                                            disabled={isSavingBookmark}
                                        >
                                            {isSavingBookmark ? (
                                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                            ) : (
                                                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                                            )}
                                            Yes, Save Candidate
                                        </Button>
                                    </div>
                                </div>
                            </>
                        );
                    })() : null}
                </DialogContent>
            </Dialog>

            <Dialog
                open={isBookmarkSuccessOpen}
                onOpenChange={(open) => setIsBookmarkSuccessOpen(open)}
            >
                <DialogContent className="max-w-md">
                    <div className="flex flex-col items-center px-2 pb-2 pt-3 text-center">
                        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10 text-success">
                            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                        </span>
                        <DialogTitle className="mt-4 text-xl">Candidate saved successfully</DialogTitle>
                        <DialogDescription className="mt-2">
                            <span className="font-semibold text-foreground">{savedCandidateName || 'The candidate'}</span>
                            {' '}has been saved to Talent Bookmarks for future opportunities.
                        </DialogDescription>

                        <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                            <Button
                                asChild
                                className="gap-2"
                                onClick={() => setIsBookmarkSuccessOpen(false)}
                            >
                                <Link to="/employer/talent-bookmarks">
                                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                                    Talent Bookmarks
                                </Link>
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsBookmarkSuccessOpen(false)}
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default EmployerApplicants;
