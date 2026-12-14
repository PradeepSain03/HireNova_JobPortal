import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, LogOut, Menu, UserRound, X } from 'lucide-react';
import { Button, buttonVariants } from '../ui/button';
import { toast } from 'sonner';
import useApi from '@/hooks/useApi';
import { USER_API_END_POINT } from '@/utils/constant';
import { setUser } from '@/redux/authSlice';
import { cn } from '@/lib/utils';
import ThemeToggle from '../shared/ThemeToggle';
import { useEmployerWorkspace } from '@/context/EmployerWorkspaceContext';

const publicLinks = [
    { to: '/employer', label: 'Home', exact: true },
    { to: '/employer/post-job', label: 'Post a Job' },
];

// Visible once the two-step organization setup is complete.
const workspaceLinks = [
    { to: '/employer/dashboard', label: 'Dashboard' },
    { to: '/employer/companies', label: 'Companies' },
    { to: '/employer/post-job', label: 'Post a Job' },
    { to: '/employer/contact', label: 'Get in Touch' },
    { to: '/employer/profile', label: 'Profile' },
];

const EmployerNavbar = ({ transparent = false }) => {
    const { user } = useSelector((store) => store.auth);
    const { hasCompany } = useEmployerWorkspace();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const api = useApi();
    const [mobileOpen, setMobileOpen] = useState(false);

    const isActive = (to, exact = false) => {
        if (exact) return location.pathname === to;
        return location.pathname === to || location.pathname.startsWith(`${to}/`);
    };

    const closeMobile = () => setMobileOpen(false);

    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    const logoutHandler = async () => {
        try {
            const res = await api.get(`${USER_API_END_POINT}/logout`);
            if (res.data.success) {
                dispatch(setUser(null));
                navigate('/employer');
                toast.success(res.data.message || 'Logged out successfully.');
            }
        } catch (error) {
            toast.error(error.message || 'Logout failed');
        } finally {
            closeMobile();
        }
    };

    const visibleLinks = !user ? publicLinks : (hasCompany ? workspaceLinks : []);

    const renderLinks = (mobile = false) => visibleLinks.map((link) => {
        const active = isActive(link.to, link.exact);
        return (
            <li key={link.to}>
                <Link
                    to={link.to}
                    onClick={closeMobile}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                        mobile
                            ? 'flex w-full items-center rounded-xl px-4 py-3 text-[15px] font-medium transition-colors'
                            : 'block rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200',
                        active
                            ? (transparent ? 'bg-white/15 text-white' : 'bg-primary/10 text-primary')
                            : (transparent
                                ? 'text-white/80 hover:bg-white/10 hover:text-white'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground'),
                    )}
                >
                    {link.label}
                </Link>
            </li>
        );
    });

    const renderAuthLinks = (fullWidth = false, onNavigate = () => {}) => (
        <>
            <Link
                to="/"
                onClick={onNavigate}
                className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'gap-1.5',
                    transparent && 'border-white/60 bg-transparent text-white hover:!border-white hover:!bg-white hover:!text-neutral-900',
                    fullWidth && 'w-full justify-center',
                )}
            >
                <UserRound className="h-4 w-4" aria-hidden="true" />
                Employee
            </Link>
            <Link
                to="/employer/login"
                onClick={onNavigate}
                className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'gap-1.5',
                    transparent && 'border-white/60 bg-transparent text-white hover:!border-white hover:!bg-white hover:!text-neutral-900',
                    fullWidth && 'w-full justify-center',
                )}
            >
                Sign in
            </Link>
            <Link
                to="/employer/signup"
                onClick={onNavigate}
                className={cn(
                    buttonVariants({ variant: 'default', size: 'sm' }),
                    'gap-1.5',
                    fullWidth && 'w-full justify-center',
                )}
            >
                Sign up
            </Link>
        </>
    );

    return (
        <header className={cn(
            'sticky top-0 z-50 w-full',
            transparent
                ? 'border-b border-transparent bg-transparent shadow-none'
                : 'border-b border-border/60 bg-background/90 shadow-sm backdrop-blur-xl',
        )}>
            <nav aria-label="Employer navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
                <Link to="/employer" onClick={closeMobile} className="group flex min-w-0 items-center gap-2.5" aria-label="Employer home">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
                        <Briefcase className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className={cn('truncate text-lg font-bold tracking-tight sm:text-xl', transparent ? 'text-white' : 'text-foreground')}>
                        Hire<span className="text-accent">Nova</span>
                        <span className={cn('ml-1 hidden text-sm font-semibold sm:inline', transparent ? 'text-white/90' : 'text-primary')}>Employer</span>
                    </span>
                </Link>

                <ul className="hidden items-center gap-1 lg:flex">{renderLinks()}</ul>

                <div className="hidden items-center gap-2 lg:flex">
                    {user ? (
                        <>
                            <span className="hidden max-w-[10rem] truncate text-sm font-medium text-muted-foreground xl:inline">
                                {user.fullname || user.email || 'Employer'}
                            </span>
                            <Button type="button" variant="outline" size="sm" onClick={logoutHandler} className="gap-1.5">
                                <LogOut className="h-4 w-4" aria-hidden="true" />
                                Logout
                            </Button>
                        </>
                    ) : renderAuthLinks()}
                    <ThemeToggle
                        className={cn(
                            'ml-1',
                            transparent && 'border-white/40 bg-black/30 text-white backdrop-blur-sm hover:!border-white/60 hover:!bg-black/50 hover:!text-white',
                        )}
                    />
                </div>

                <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
                    <button
                        type="button"
                        className={cn(
                            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            transparent
                                ? 'text-white hover:!bg-white/10 hover:!text-white'
                                : 'text-foreground hover:!bg-muted hover:!text-foreground',
                        )}
                        aria-label={mobileOpen ? 'Close employer menu' : 'Open employer menu'}
                        aria-expanded={mobileOpen}
                        aria-controls="employer-mobile-menu"
                        onClick={() => setMobileOpen((open) => !open)}
                    >
                        {mobileOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
                    </button>
                    <ThemeToggle
                        className={cn(
                            'h-10 w-10',
                            transparent && 'border-white/40 bg-black/30 text-white backdrop-blur-sm hover:!border-white/60 hover:!bg-black/50 hover:!text-white',
                        )}
                    />
                </div>
            </nav>

            {mobileOpen && (
                <div id="employer-mobile-menu" className={cn(
                    'border-t px-4 py-4 backdrop-blur-xl lg:hidden',
                    transparent ? 'border-white/10 bg-black/90' : 'border-border bg-background/95',
                )}>
                    <ul className="flex flex-col gap-1">{renderLinks(true)}</ul>
                    <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                        {user ? (
                            <Button type="button" variant="outline" onClick={logoutHandler} className="w-full justify-center gap-2">
                                <LogOut className="h-4 w-4" aria-hidden="true" />
                                Logout
                            </Button>
                        ) : renderAuthLinks(true, closeMobile)}
                    </div>
                </div>
            )}
        </header>
    );
};

EmployerNavbar.propTypes = {
    transparent: PropTypes.bool,
};

export default EmployerNavbar;
