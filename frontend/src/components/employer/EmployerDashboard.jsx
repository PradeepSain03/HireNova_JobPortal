import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Briefcase, Building2, ClipboardList, Loader2, Users } from 'lucide-react';
import EmployerNavbar from './EmployerNavbar';
import { Button } from '../ui/button';
import useApi from '@/hooks/useApi';
import { COMPANY_API_END_POINT, JOB_API_END_POINT } from '@/utils/constant';

const quickActions = [
    { label: 'Add company', to: '/employer/companies', icon: Building2 },
    { label: 'Post a job', to: '/employer/post-job', icon: Briefcase },
    { label: 'Review jobs', to: '/employer/jobs', icon: ClipboardList },
    { label: 'View applicants', to: '/employer/jobs', icon: Users },
];

const EmployerDashboard = () => {
    const { user } = useSelector((store) => store.auth);
    const api = useApi();
    const [companies, setCompanies] = useState([]);
    const [jobs, setJobs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchDashboard = async () => {
            try {
                setIsLoading(true);
                setError('');
                const [companiesResult, jobsResult] = await Promise.allSettled([
                    api.get(`${COMPANY_API_END_POINT}/get`),
                    api.get(`${JOB_API_END_POINT}/getadminjobs`),
                ]);
                if (cancelled) return;

                if (companiesResult.status === 'fulfilled' && companiesResult.value.data?.success) {
                    setCompanies(Array.isArray(companiesResult.value.data.companies) ? companiesResult.value.data.companies : []);
                }
                if (jobsResult.status === 'fulfilled' && jobsResult.value.data?.success) {
                    setJobs(Array.isArray(jobsResult.value.data.jobs) ? jobsResult.value.data.jobs : []);
                }

                if (companiesResult.status === 'rejected' && jobsResult.status === 'rejected') {
                    setError('Unable to load employer dashboard.');
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        fetchDashboard();
        return () => { cancelled = true; };
    }, [api]);

    const applicantCount = useMemo(
        () => jobs.reduce((total, job) => total + (Array.isArray(job.applications) ? job.applications.length : 0), 0),
        [jobs],
    );

    const stats = [
        { label: 'Companies', value: companies.length, icon: Building2 },
        { label: 'Jobs posted', value: jobs.length, icon: Briefcase },
        { label: 'Applicants', value: applicantCount, icon: Users },
        { label: 'Open roles', value: jobs.length, icon: ClipboardList },
    ];

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold text-primary">Employer dashboard</p>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">
                            Welcome{user?.fullname ? `, ${user.fullname}` : ''}
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">Manage companies, roles, and applicants for your hiring team.</p>
                    </div>
                    <Button asChild className="rounded-xl">
                        <Link to="/employer/post-job">Post new job</Link>
                    </Button>
                </section>

                {error && <p className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}

                <section className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Employer summary">
                    {stats.map((stat) => {
                        const Icon = stat.icon;
                        return (
                            <article key={stat.label} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                                    <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                                </div>
                                <p className="mt-3 text-3xl font-bold">{isLoading ? '…' : stat.value}</p>
                            </article>
                        );
                    })}
                </section>

                <section className="mt-8 grid gap-5 lg:grid-cols-[1fr_2fr]">
                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                        <h2 className="text-lg font-semibold">Quick actions</h2>
                        <div className="mt-4 grid gap-2">
                            {quickActions.map((action) => {
                                const Icon = action.icon;
                                return (
                                    <Link
                                        key={action.label}
                                        to={action.to}
                                        className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                                    >
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                        {action.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-lg font-semibold">Recent jobs</h2>
                            <Link to="/employer/jobs" className="text-sm font-semibold text-primary hover:underline">View all</Link>
                        </div>

                        {isLoading ? (
                            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground" role="status">
                                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                                Loading employer data…
                            </div>
                        ) : jobs.length === 0 ? (
                            <div className="mt-4 rounded-xl border border-dashed border-border p-8 text-center">
                                <p className="font-medium">No jobs posted yet</p>
                                <p className="mt-1 text-sm text-muted-foreground">Create a company, then publish your first role.</p>
                                <Button asChild variant="outline" className="mt-4">
                                    <Link to="/employer/post-job">Post a job</Link>
                                </Button>
                            </div>
                        ) : (
                            <ul className="mt-4 divide-y divide-border">
                                {jobs.slice(0, 5).map((job) => (
                                    <li key={job._id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">{job.title}</p>
                                            <p className="truncate text-sm text-muted-foreground">
                                                {job.company?.name || 'Company'} · {job.location || 'Location not specified'}
                                            </p>
                                        </div>
                                        <Link
                                            to={`/employer/jobs/${job._id}/applicants`}
                                            className="text-sm font-semibold text-primary hover:underline"
                                        >
                                            {(job.applications || []).length} applicants
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
};

export default EmployerDashboard;
