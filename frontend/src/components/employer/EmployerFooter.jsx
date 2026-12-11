import { Briefcase } from 'lucide-react';
import { Link } from 'react-router-dom';

const employerFooterLinks = [
    { label: 'Employer Home', to: '/employer' },
    { label: 'Dashboard', to: '/employer/dashboard' },
    { label: 'Post a Job', to: '/employer/post-job' },
    { label: 'Get in Touch', to: '/employer/contact' },
    { label: 'Companies', to: '/employer/companies' },
    { label: 'Jobs', to: '/employer/jobs' },
    { label: 'Applicants', to: '/employer/jobs' },
    { label: 'Sign in', to: '/employer/login' },
    { label: 'Sign up', to: '/employer/signup' },
];

const EmployerFooter = () => (
    <footer className="border-t border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
                <div className="max-w-sm">
                    <Link to="/employer" className="inline-flex items-center gap-2.5 text-xl font-bold text-foreground">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Briefcase className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                            Hire<span className="text-accent">Nova</span> Employer
                        </span>
                    </Link>
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                        Build your employer profile, publish roles, and review applicants from one employer workspace.
                    </p>
                </div>

                <nav aria-label="Employer footer navigation">
                    <ul className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm sm:grid-cols-3">
                        {employerFooterLinks.map((link) => (
                            <li key={`${link.label}-${link.to}`}>
                                <Link to={link.to} className="text-muted-foreground transition-colors hover:text-primary">
                                    {link.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            <p className="mt-8 border-t border-border pt-4 text-sm text-muted-foreground">
                © {new Date().getFullYear()} HireNova Employer. All rights reserved.
            </p>
        </div>
    </footer>
);

export default EmployerFooter;
