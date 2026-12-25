import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Loader2, MapPin, Users } from 'lucide-react';
import EmployerNavbar from './EmployerNavbar';
import { Button } from '../ui/button';
import useApi from '@/hooks/useApi';
import { JOB_API_END_POINT } from '@/utils/constant';

const formatDate = (value) => {
    if (!value) return 'Not specified';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? 'Not specified' : date.toLocaleDateString();
};

const EmployerJobs = () => {
    const api = useApi();
    const [jobs, setJobs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchJobs = async () => {
            try {
                setIsLoading(true);
                setError('');
                const res = await api.get(`${JOB_API_END_POINT}/getadminjobs`);
                if (cancelled) return;
                if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load jobs.');
                setJobs(Array.isArray(res.data.jobs) ? res.data.jobs : []);
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load jobs.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchJobs();
        return () => { cancelled = true; };
    }, [api]);

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold text-primary">Employer jobs</p>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">Jobs and applicants</h1>
                        <p className="mt-2 text-sm text-muted-foreground">Manage roles you have posted and review applicants.</p>
                    </div>
                    <Button asChild className="rounded-xl">
                        <Link to="/employer/post-job">Post a job</Link>
                    </Button>
                </section>

                {error && <p className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}

                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-12 text-muted-foreground" role="status">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Loading employer jobs…
                    </div>
                ) : jobs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
                        <Briefcase className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
                        <h2 className="mt-3 text-lg font-semibold">No jobs posted yet</h2>
                        <p className="mt-1 text-sm text-muted-foreground">Create a company, then publish your first employer job.</p>
                        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
                            <Button asChild variant="outline">
                                <Link to="/employer/companies">Manage companies</Link>
                            </Button>
                            <Button asChild>
                                <Link to="/employer/post-job">Post a job</Link>
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="grid gap-5">
                        {jobs.map((job) => {
                            const applicantCount = Array.isArray(job.applications) ? job.applications.length : 0;
                            return (
                                <article key={job._id} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary">
                                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="text-lg font-semibold">{job.title}</h2>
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
                                            <p className="mt-1 text-sm font-medium text-muted-foreground">{job.company?.name || 'Company'}</p>
                                            <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <MapPin className="h-4 w-4" aria-hidden="true" />
                                                    {job.location || 'Location not specified'}
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Users className="h-4 w-4" aria-hidden="true" />
                                                    {applicantCount} applicants
                                                </span>
                                                <span>Posted {formatDate(job.createdAt)}</span>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                                            <Button asChild variant="outline">
                                                <Link to={`/employer/jobs/${job._id}/applicants`}>View applicants</Link>
                                            </Button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
};

export default EmployerJobs;
