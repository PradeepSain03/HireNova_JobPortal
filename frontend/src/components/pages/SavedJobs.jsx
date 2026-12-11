import { useEffect, useState } from 'react';
import { Bookmark, Loader2, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import Navbar from '../shared/Navbar';
import Job from '../home/Job';
import { Button } from '../ui/button';
import useApi from '@/hooks/useApi';
import { SAVED_JOBS_API_END_POINT } from '@/utils/constant';
import { removeSavedJobId, setSavedJobIds } from '@/redux/jobSlice';

const SavedJobs = () => {
    const { user } = useSelector((store) => store.auth);
    const dispatch = useDispatch();
    const api = useApi();

    const [jobs, setJobs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [removingJobId, setRemovingJobId] = useState(null);

    useEffect(() => {
        if (!user) {
            setJobs([]);
            setIsLoading(false);
            dispatch(setSavedJobIds([]));
            return undefined;
        }

        let cancelled = false;

        const fetchSavedJobs = async () => {
            try {
                setIsLoading(true);
                setError('');
                const res = await api.get(SAVED_JOBS_API_END_POINT);
                if (cancelled) return;

                if (!res.data.success) throw new Error(res.data.message || 'Unable to load saved jobs.');
                const fetchedJobs = Array.isArray(res.data.jobs) ? res.data.jobs : [];
                setJobs(fetchedJobs);

                const savedIds = Array.isArray(res.data.savedJobIds)
                    ? res.data.savedJobIds
                    : fetchedJobs.map((job) => job?._id).filter(Boolean);
                dispatch(setSavedJobIds(savedIds.map((id) => String(id))));
            } catch (fetchError) {
                if (cancelled) return;
                setError(fetchError.message || 'Unable to load saved jobs.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchSavedJobs();
        return () => { cancelled = true; };
    }, [api, dispatch, user]);

    const removeSavedJob = async (jobId) => {
        if (!user || !jobId || removingJobId) return;

        try {
            setRemovingJobId(jobId);
            const res = await api.delete(`${SAVED_JOBS_API_END_POINT}/${jobId}`);
            if (!res.data.success) throw new Error(res.data.message || 'Unable to remove saved job.');

            setJobs((currentJobs) => currentJobs.filter((job) => String(job?._id) !== String(jobId)));
            dispatch(removeSavedJobId(String(jobId)));
            toast.success(res.data.message || 'Job removed from saved jobs.');
        } catch (removeError) {
            toast.error(removeError.message || 'Unable to remove saved job.');
        } finally {
            setRemovingJobId(null);
        }
    };

    return (
        <div>
            <Navbar />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7">
                    <p className="text-sm font-semibold text-primary">Save for later</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">Saved Jobs</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Jobs you saved can be viewed and reopened here anytime.
                    </p>
                </section>

                {!user ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
                        <Bookmark className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
                        <h2 className="mt-3 font-semibold text-foreground">Log in to view saved jobs</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Saved jobs are available for logged-in users.</p>
                        <Link
                            to="/login"
                            className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            Log in
                        </Link>
                    </div>
                ) : isLoading ? (
                    <div className="flex min-h-[35vh] items-center justify-center gap-3 text-muted-foreground" role="status">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Loading saved jobs…
                    </div>
                ) : error ? (
                    <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-center text-destructive">
                        {error}
                    </div>
                ) : jobs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
                        <Bookmark className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
                        <h2 className="mt-3 font-semibold text-foreground">No saved jobs yet</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Use “Save For Later” on any job to add it here.</p>
                        <Link
                            to="/jobs"
                            className="mt-5 inline-flex rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
                        >
                            Browse jobs
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-10">
                        {jobs.map((job) => (
                            <div key={job?._id} className="space-y-2">
                                <Job job={job} />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => removeSavedJob(job?._id)}
                                    disabled={removingJobId === job?._id}
                                    className="w-full rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    aria-label={`Remove ${job?.title || 'job'} from saved jobs`}
                                >
                                    {removingJobId === job?._id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                    ) : (
                                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                                    )}
                                    Remove from Saved
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default SavedJobs;
