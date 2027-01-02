import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft,
    Bookmark,
    Briefcase,
    CalendarDays,
    Eye,
    Loader2,
    Mail,
    Phone,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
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

const getSkills = (applicant) => {
    const skills = applicant?.profile?.skills;
    if (Array.isArray(skills)) return skills.map((item) => String(item || '').trim()).filter(Boolean);
    if (!skills) return [];
    return String(skills).split(',').map((item) => item.trim()).filter(Boolean);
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

const EmployerTalentBookmarks = () => {
    const api = useApi();
    const [bookmarks, setBookmarks] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [removingId, setRemovingId] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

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
            toast.success(res.data.message || 'Candidate removed from Talent Bookmarks.');
        } catch (removeError) {
            toast.error(removeError.message || 'Unable to remove saved candidate.');
        } finally {
            setRemovingId('');
        }
    };

    return (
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
                <ul className="grid gap-4 lg:grid-cols-2">
                    {bookmarks.map((bookmark) => {
                        const applicant = bookmark?.applicant || {};
                        const applicantName = getApplicantName(applicant);
                        const skills = getSkills(applicant);
                        const jobId = bookmark?.job?._id;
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
                                    {jobId ? (
                                        <Button asChild variant="outline" size="sm" className="gap-1.5">
                                            <Link to={`/employer/jobs/${jobId}/applicants?application=${bookmark.application}`}>
                                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                                View Application
                                            </Link>
                                        </Button>
                                    ) : <span />}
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
            )}
        </main>
    );
};

export default EmployerTalentBookmarks;
