import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import EmployerNavbar from './EmployerNavbar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import useApi from '@/hooks/useApi';
import { COMPANY_API_END_POINT, JOB_API_END_POINT } from '@/utils/constant';

const emptyJob = {
    title: '',
    description: '',
    requirements: '',
    salary: '',
    location: '',
    jobType: '',
    experience: '',
    position: 1,
    companyId: '',
};

const EmployerPostJob = () => {
    const [input, setInput] = useState(emptyJob);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(false);
    const [isLoadingCompanies, setIsLoadingCompanies] = useState(true);
    const [description, setDescription] = useState('');
    const navigate = useNavigate();
    const api = useApi();

    useEffect(() => {
        let cancelled = false;

        const fetchCompanies = async () => {
            try {
                setIsLoadingCompanies(true);
                const res = await api.get(`${COMPANY_API_END_POINT}/get`);
                if (cancelled) return;
                const nextCompanies = res.data?.success && Array.isArray(res.data.companies) ? res.data.companies : [];
                setCompanies(nextCompanies);
                if (nextCompanies.length > 0) {
                    setInput((current) => ({ ...current, companyId: current.companyId || nextCompanies[0]._id }));
                }
            } catch (error) {
                if (!cancelled) toast.error(error.message || 'Unable to load companies.');
            } finally {
                if (!cancelled) setIsLoadingCompanies(false);
            }
        };

        fetchCompanies();
        return () => { cancelled = true; };
    }, [api]);

    const changeEventHandler = (event) => {
        setInput({ ...input, [event.target.name]: event.target.value });
    };

    const submitHandler = async (event) => {
        event.preventDefault();
        if (!input.companyId) {
            toast.error('Please register a company first, before posting a job.');
            return;
        }

        try {
            setLoading(true);
            const payload = {
                ...input,
                description,
                salary: Number(input.salary),
                // Backend checks that this value is present before Mongoose casts it.
                // Keep "0" as a non-empty string so freshers can post jobs.
                experience: String(Number(input.experience)),
                position: Number(input.position),
            };
            const res = await api.post(`${JOB_API_END_POINT}/post`, payload);
            if (res.data.success) {
                toast.success(res.data.message || 'Job posted.');
                navigate('/employer/jobs');
            } else {
                toast.error(res.data.message || 'Failed to post job');
            }
        } catch (error) {
            toast.error(error.message || 'Failed to post job');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />
            <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-6">
                    <p className="text-sm font-semibold text-primary">Employer hiring</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight">Post a job</h1>
                    <p className="mt-2 text-sm text-muted-foreground">Publish a role for your employer company.</p>
                </section>

                <form onSubmit={submitHandler} className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-7">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="employer-job-title">Title</Label>
                            <Input id="employer-job-title" name="title" value={input.title} onChange={changeEventHandler} required className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="employer-job-company">Company</Label>
                            <select
                                id="employer-job-company"
                                name="companyId"
                                value={input.companyId}
                                onChange={changeEventHandler}
                                required
                                className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                disabled={isLoadingCompanies || companies.length === 0}
                            >
                                {companies.length === 0 ? <option value="">No companies</option> : null}
                                {companies.map((company) => (
                                    <option key={company._id} value={company._id}>{company.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="sm:col-span-2">
                            <Label htmlFor="employer-job-description">Description</Label>
                            <textarea
                                id="employer-job-description"
                                name="description"
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                required
                                rows={5}
                                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                placeholder="Describe responsibilities, team, and what success looks like."
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <Label htmlFor="employer-job-requirements">Requirements</Label>
                            <Input
                                id="employer-job-requirements"
                                name="requirements"
                                value={input.requirements}
                                onChange={changeEventHandler}
                                required
                                placeholder="React, communication, SQL"
                                className="mt-1"
                            />
                        </div>
                        <div>
                            <Label htmlFor="employer-job-salary">Salary</Label>
                            <Input id="employer-job-salary" type="number" name="salary" value={input.salary} onChange={changeEventHandler} required min="1" className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="employer-job-location">Location</Label>
                            <Input id="employer-job-location" name="location" value={input.location} onChange={changeEventHandler} required className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="employer-job-type">Job type</Label>
                            <Input id="employer-job-type" name="jobType" value={input.jobType} onChange={changeEventHandler} required placeholder="Full-Time" className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="employer-job-experience">Experience level</Label>
                            <Input id="employer-job-experience" type="number" name="experience" value={input.experience} onChange={changeEventHandler} required min="0" className="mt-1" />
                        </div>
                        <div>
                            <Label htmlFor="employer-job-positions">Number of positions</Label>
                            <Input id="employer-job-positions" type="number" name="position" value={input.position} onChange={changeEventHandler} required min="1" className="mt-1" />
                        </div>
                        <div className="flex items-end">
                            <Button asChild variant="outline" className="w-full">
                                <Link to="/employer/companies">Manage companies</Link>
                            </Button>
                        </div>
                    </div>

                    <Button type="submit" disabled={loading || isLoadingCompanies || companies.length === 0} className="mt-6 w-full">
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                        {loading ? 'Please wait' : 'Post new job'}
                    </Button>

                    {companies.length === 0 && !isLoadingCompanies ? (
                        <p className="mt-4 text-center text-sm text-destructive">
                            Please register a company first.{' '}
                            <Link to="/employer/companies" className="font-semibold underline">Create company</Link>
                        </p>
                    ) : null}
                </form>
            </main>
        </div>
    );
};

export default EmployerPostJob;
