import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Loader2, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import EmployerNavbar from './EmployerNavbar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import useApi from '@/hooks/useApi';
import { COMPANY_API_END_POINT } from '@/utils/constant';

const EmployerCompanies = () => {
    const api = useApi();
    const [companies, setCompanies] = useState([]);
    const [companyName, setCompanyName] = useState('');
    const [filter, setFilter] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');

    const fetchCompanies = async () => {
        try {
            setIsLoading(true);
            setError('');
            const res = await api.get(`${COMPANY_API_END_POINT}/get`);
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load companies.');
            setCompanies(Array.isArray(res.data.companies) ? res.data.companies : []);
        } catch (fetchError) {
            setError(fetchError.message || 'Unable to load companies.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const loadCompanies = async () => {
            try {
                setIsLoading(true);
                setError('');
                const res = await api.get(`${COMPANY_API_END_POINT}/get`);
                if (cancelled) return;
                if (!res.data?.success) throw new Error(res.data?.message || 'Unable to load companies.');
                setCompanies(Array.isArray(res.data.companies) ? res.data.companies : []);
            } catch (fetchError) {
                if (!cancelled) setError(fetchError.message || 'Unable to load companies.');
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        loadCompanies();
        return () => { cancelled = true; };
    }, [api]);

    const filteredCompanies = useMemo(() => {
        const query = filter.trim().toLowerCase();
        if (!query) return companies;
        return companies.filter((company) => company.name?.toLowerCase().includes(query));
    }, [companies, filter]);

    const createCompany = async (event) => {
        event.preventDefault();
        const trimmedName = companyName.trim();
        if (!trimmedName || isCreating) return;

        try {
            setIsCreating(true);
            const res = await api.post(`${COMPANY_API_END_POINT}/register`, { companyName: trimmedName });
            if (!res.data?.success) throw new Error(res.data?.message || 'Unable to create company.');
            toast.success(res.data.message || 'Company registered successfully.');
            setCompanyName('');
            await fetchCompanies();
        } catch (createError) {
            toast.error(createError.message || 'Unable to create company.');
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <section className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold text-primary">Employer companies</p>
                        <h1 className="mt-1 text-3xl font-bold tracking-tight">Company setup</h1>
                        <p className="mt-2 text-sm text-muted-foreground">Create companies and review employer brands used for jobs.</p>
                    </div>
                    <Button asChild className="rounded-xl">
                        <Link to="/employer/post-job">Post a job</Link>
                    </Button>
                </section>

                <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                    <h2 className="font-semibold">Add company</h2>
                    <form onSubmit={createCompany} className="mt-4 flex flex-col gap-3 sm:flex-row">
                        <div className="flex-1">
                            <Label htmlFor="employer-company-name" className="sr-only">Company name</Label>
                            <Input
                                id="employer-company-name"
                                type="text"
                                value={companyName}
                                onChange={(event) => setCompanyName(event.target.value)}
                                placeholder="Company name"
                                required
                            />
                        </div>
                        <Button type="submit" disabled={isCreating || !companyName.trim()} className="gap-2">
                            {isCreating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                            Add company
                        </Button>
                    </form>
                </section>

                <section className="mt-7">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-lg font-semibold">Your companies</h2>
                        <div className="relative w-full sm:w-72">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                            <Input
                                type="text"
                                value={filter}
                                onChange={(event) => setFilter(event.target.value)}
                                placeholder="Filter by name"
                                className="pl-9"
                                aria-label="Filter companies by name"
                            />
                        </div>
                    </div>

                    {error && <p className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}

                    {isLoading ? (
                        <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card p-10 text-muted-foreground" role="status">
                            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                            Loading companies…
                        </div>
                    ) : filteredCompanies.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
                            <Building2 className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
                            <h3 className="mt-3 font-semibold">No companies found</h3>
                            <p className="mt-1 text-sm text-muted-foreground">Create your first employer company above.</p>
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredCompanies.map((company) => (
                                <article key={company._id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <Avatar className="h-12 w-12 rounded-xl border border-border">
                                            <AvatarImage src={company.logo} alt="" className="object-cover" />
                                            <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
                                                <Building2 className="h-5 w-5" aria-hidden="true" />
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0">
                                            <h3 className="truncate font-semibold">{company.name}</h3>
                                            <p className="truncate text-sm text-muted-foreground">{company.location || 'Location not specified'}</p>
                                        </div>
                                    </div>
                                    {company.description ? <p className="mt-4 line-clamp-3 text-sm leading-6 text-muted-foreground">{company.description}</p> : null}
                                    {company.website ? <p className="mt-3 truncate text-sm text-muted-foreground">{company.website}</p> : null}
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default EmployerCompanies;
