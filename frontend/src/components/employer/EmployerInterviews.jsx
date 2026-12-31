import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Eye, Loader2, Video } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import useApi from '@/hooks/useApi';
import { APPLICATION_API_END_POINT } from '@/utils/constant';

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

const EmployerInterviews = () => {
    const api = useApi();
    const [candidates, setCandidates] = useState([]);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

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
                setTotal(Number(res.data.total) || list.length);
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load interview candidates.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchInterviews();
        return () => { cancelled = true; };
    }, [api, reloadKey]);

    return (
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
                    {isLoading ? 'Loading scheduled interviews…' : `${total} ${total === 1 ? 'candidate has' : 'candidates have'} a scheduled interview.`}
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
                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                    <ul className="divide-y divide-border">
                        {candidates.map((item) => {
                            const applicant = item?.applicant || {};
                            const applicantName = getApplicantName(applicant);
                            const role = item?.job?.title || applicant?.profile?.designation || 'Role not specified';
                            const jobId = item?.job?._id;

                            return (
                                <li
                                    key={item._id}
                                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                                >
                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <Avatar className="h-11 w-11 shrink-0 border border-border bg-primary/10">
                                            {applicant?.profile?.profilePhoto ? (
                                                <AvatarImage src={applicant.profile.profilePhoto} alt="" className="object-cover" />
                                            ) : null}
                                            <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                                                {getInitials(applicantName)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-foreground">{applicantName}</p>
                                            <p className="truncate text-sm text-muted-foreground">{role}</p>
                                            {applicant?.email ? (
                                                <p className="truncate text-xs text-muted-foreground">{applicant.email}</p>
                                            ) : null}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1 text-sm sm:min-w-[230px]">
                                        <span className="inline-flex items-center gap-2 text-foreground">
                                            <CalendarClock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                                            {formatInterviewDate(item?.interview?.scheduledAt)}
                                        </span>
                                        {item?.interview?.mode ? (
                                            <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                                                <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                {item.interview.mode}
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="shrink-0">
                                        {jobId ? (
                                            <Button asChild variant="outline" size="sm" className="gap-1.5">
                                                <Link to={`/employer/jobs/${jobId}/applicants?application=${item._id}`}>
                                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                    View Details
                                                </Link>
                                            </Button>
                                        ) : null}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </main>
    );
};

export default EmployerInterviews;
