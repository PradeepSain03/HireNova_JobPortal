import { Link, useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import {
    Building2,
    Globe2,
    Loader2,
    Mail,
    MapPin,
    Phone,
    UserRound,
    Users,
} from 'lucide-react';
import EmployerNavbar from './EmployerNavbar';
import EmployerOnboarding from './EmployerOnboarding';
import { useEmployerWorkspace } from '@/context/EmployerWorkspaceContext';
import { Button } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

const InfoRow = ({ icon: Icon, label, value }) => {
    if (!value) return null;
    return (
        <div className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
                <p className="break-words text-sm font-medium text-foreground">{value}</p>
            </div>
        </div>
    );
};

InfoRow.propTypes = {
    icon: PropTypes.elementType.isRequired,
    label: PropTypes.string.isRequired,
    value: PropTypes.node,
};

const EmployerProfile = () => {
    const { user } = useSelector((store) => store.auth);
    const { loading, checked, company, hasCompany } = useEmployerWorkspace();
    const navigate = useNavigate();

    const finishOnboarding = () => {
        navigate('/employer/dashboard', { replace: true });
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar />

            {!checked && loading ? (
                <div
                    className="flex min-h-[calc(100vh-4rem)] items-center justify-center gap-2 text-muted-foreground"
                    role="status"
                >
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    Loading your employer workspace…
                </div>
            ) : !hasCompany ? (
                <main className="relative isolate overflow-hidden">
                    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
                        <div className="absolute left-1/2 top-0 h-80 w-[46rem] max-w-[140%] -translate-x-1/2 -translate-y-1/3 rounded-full bg-primary/15 blur-3xl" />
                        <div className="absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
                        <div className="absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />
                    </div>

                    <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
                        <EmployerOnboarding onCompleted={finishOnboarding} />
                    </div>
                </main>
            ) : (
                <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                    <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold text-primary">Employer profile</p>
                            <h1 className="mt-1 text-3xl font-bold tracking-tight">{user?.fullname || 'Recruiter'}</h1>
                            <p className="mt-2 text-sm text-muted-foreground">
                                {user?.profile?.designation
                                    ? `${user.profile.designation} · ${company?.name || 'Organization'}`
                                    : company?.name || 'Organization'}
                            </p>
                        </div>
                        <Button asChild className="rounded-xl">
                            <Link to="/employer/companies">Manage companies</Link>
                        </Button>
                    </section>

                    <section className="mt-7 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
                        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                            <div className="flex items-center gap-2">
                                <UserRound className="h-5 w-5 text-primary" aria-hidden="true" />
                                <h2 className="text-lg font-semibold">Your details</h2>
                            </div>
                            <div className="mt-4 grid gap-3">
                                <InfoRow icon={UserRound} label="Full name" value={user?.fullname} />
                                <InfoRow icon={Mail} label="Email" value={user?.email} />
                                <InfoRow icon={Phone} label="Mobile number" value={user?.phoneNumber} />
                                <InfoRow icon={Building2} label="Designation" value={user?.profile?.designation} />
                            </div>
                        </article>

                        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                            <div className="flex items-start gap-3">
                                <Avatar className="h-14 w-14 rounded-xl border border-border">
                                    <AvatarImage src={company?.logo} alt="" className="object-cover" />
                                    <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
                                        <Building2 className="h-6 w-6" aria-hidden="true" />
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                    <h2 className="truncate text-lg font-semibold">{company?.name}</h2>
                                    {company?.website ? (
                                        <a
                                            href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-sm font-medium text-primary hover:underline"
                                        >
                                            <Globe2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                            <span className="truncate">{company.website}</span>
                                        </a>
                                    ) : null}
                                </div>
                            </div>

                            {company?.description ? (
                                <p className="mt-4 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                                    {company.description}
                                </p>
                            ) : null}

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                <InfoRow icon={MapPin} label="City" value={company?.location} />
                                <InfoRow icon={Users} label="Employees" value={company?.employeeCount} />
                            </div>

                            {Array.isArray(company?.industry) && company.industry.length > 0 ? (
                                <div className="mt-4">
                                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Industries</p>
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        {company.industry.map((industry) => (
                                            <span
                                                key={industry}
                                                className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                                            >
                                                {industry}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ) : null}
                        </article>
                    </section>
                </main>
            )}
        </div>
    );
};

export default EmployerProfile;
