import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, ChevronDown, LogOut, Menu, Settings, UserRound, X } from 'lucide-react';
import { Button, buttonVariants } from '../ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { toast } from 'sonner';
import useApi from '@/hooks/useApi';
import { USER_API_END_POINT } from '@/utils/constant';
import { setUser } from '@/redux/authSlice';
import { cn } from '@/lib/utils';
import ThemeToggle from '../shared/ThemeToggle';
import { useEmployerWorkspace } from '@/context/EmployerWorkspaceContext';

const menuItemClass =
    'no-btn-hover flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:!bg-muted hover:!text-foreground';

const publicLinks = [
    { to: '/employer', label: 'Home', exact: true },
    { to: '/employer/post-job', label: 'Post a Job' },
];

// Visible once the two-step organization setup is completed.
const workspaceLinks = [
    { to: '/employer/dashboard', label: 'Dashboard' },
    { to: '/employer/post-job', label: 'Post a Job' },
    { to: '/employer/contact', label: 'Get in Touch' },
    
];

const EmployerNavbar = ({ transparent = false, onMenuClick = null, menuOpen = false }) => {
    const { user } = useSelector((store) => store.auth);
    const { hasCompany, company } = useEmployerWorkspace();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const api = useApi();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);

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
            setUserMenuOpen(false);
            closeMobile();
        }
    };

    const manageAccountHandler = () => {
        setUserMenuOpen(false);
        closeMobile();
        navigate('/employer/profile');
    };

    const displayName = user?.fullname || user?.email?.split('@')[0] || 'Employer';
    const displayEmail = user?.email || '';
    const employerLogo = company?.logo || user?.profile?.profilePhoto || '';
    const initials = displayName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('') || 'E';

    const renderAvatar = (className = 'h-8 w-8') => (
        <Avatar className={cn('rounded-full border border-border bg-primary/10', className)}>
            {employerLogo ? <AvatarImage src={employerLogo} alt={displayName} className="object-cover" /> : null}
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials}</AvatarFallback>
        </Avatar>
    );

    // When the workspace sidebar is active, navigation links live in the aside.
    const visibleLinks = onMenuClick
        ? []
        : (!user ? publicLinks : (hasCompany ? workspaceLinks : []));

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
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                    <Link to="/employer" onClick={closeMobile} className="group flex min-w-0 items-center gap-2.5" aria-label="Employer home">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
                            <Briefcase className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className={cn('truncate text-lg font-bold tracking-tight sm:text-xl', transparent ? 'text-white' : 'text-foreground')}>
                            Hire<span className="text-accent">Nova</span>
                            <span className={cn('ml-1 hidden text-sm font-semibold sm:inline', transparent ? 'text-white/90' : 'text-primary')}>Employer</span>
                        </span>
                    </Link>
                </div>

                {!onMenuClick ? (
                    <ul className="hidden items-center gap-1 lg:flex">{renderLinks()}</ul>
                ) : null}

                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                    {user ? (
                        <div className={cn(!onMenuClick && 'hidden lg:block')}>
                            <Popover open={userMenuOpen} onOpenChange={setUserMenuOpen}>
                                <PopoverTrigger asChild>
                                    <button
                                        type="button"
                                        aria-label="Open account menu"
                                        aria-haspopup="menu"
                                        className={cn(
                                            'group flex items-center gap-1.5 rounded-full border p-1 pr-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:pr-2',
                                            transparent
                                                ? 'hover:!border-white/60 hover:!bg-black/50 hover:!text-white border-white/40 bg-black/30 text-white backdrop-blur-sm'
                                                : 'hover:!border-primary/40 hover:!bg-muted hover:!text-foreground border-border bg-card text-foreground',
                                        )}
                                    >
                                        {renderAvatar('h-8 w-8')}
                                        <ChevronDown
                                            className={cn(
                                                'h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-180',
                                                transparent ? 'text-white/80' : 'text-muted-foreground',
                                            )}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent align="end" sideOffset={10} className="w-72 overflow-hidden p-0">
                                    <div className="border-b border-border bg-muted/40 px-4 py-3">
                                        <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                                        {displayEmail ? (
                                            <p className="mt-0.5 truncate text-xs text-muted-foreground">{displayEmail}</p>
                                        ) : null}
                                    </div>
                                    <div className="p-1.5">
                                        <button
                                            type="button"
                                            onClick={manageAccountHandler}
                                            className={menuItemClass}
                                        >
                                            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            Manage account
                                        </button>
                                        <button
                                            type="button"
                                            onClick={logoutHandler}
                                            className={cn(
                                                menuItemClass,
                                                'text-destructive hover:!bg-destructive/10 hover:!text-destructive',
                                            )}
                                        >
                                            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            Logout
                                        </button>
                                    </div>
                                </PopoverContent>
                            </Popover>
                        </div>
                    ) : (
                        <div className="hidden items-center gap-2 lg:flex">{renderAuthLinks()}</div>
                    )}

                    <ThemeToggle
                        className={cn(
                            'h-10 w-10 lg:h-9 lg:w-9',
                            transparent && 'border-white/40 bg-black/30 text-white backdrop-blur-sm hover:!border-white/60 hover:!bg-black/50 hover:!text-white',
                        )}
                    />

                    {onMenuClick ? (
                        <button
                            type="button"
                            onClick={onMenuClick}
                            className={cn(
                                'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden',
                                transparent
                                    ? 'text-white hover:!bg-white/10 hover:!text-white'
                                    : 'text-foreground hover:!bg-muted hover:!text-foreground',
                            )}
                            aria-label={menuOpen ? 'Close employer sidebar' : 'Open employer sidebar'}
                            aria-expanded={menuOpen}
                            aria-controls="employer-sidebar"
                        >
                            {menuOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
                        </button>
                    ) : null}

                    {!onMenuClick ? (
                        <button
                            type="button"
                            className={cn(
                                'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden',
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
                    ) : null}
                </div>
            </nav>

            {!onMenuClick && mobileOpen && (
                <div id="employer-mobile-menu" className={cn(
                    'border-t px-4 py-4 backdrop-blur-xl lg:hidden',
                    transparent ? 'border-white/10 bg-black/90' : 'border-border bg-background/95',
                )}>
                    <ul className="flex flex-col gap-1">{renderLinks(true)}</ul>
                    <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                        {user ? (
                            <>
                                <div className="mb-1 flex items-center gap-3 px-1 py-1">
                                    {renderAvatar('h-10 w-10')}
                                    <div className="min-w-0 flex-1">
                                        <p className={cn('truncate text-sm font-semibold', transparent ? 'text-white' : 'text-foreground')}>
                                            {displayName}
                                        </p>
                                        {displayEmail ? (
                                            <p className={cn('truncate text-xs', transparent ? 'text-white/70' : 'text-muted-foreground')}>
                                                {displayEmail}
                                            </p>
                                        ) : null}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={manageAccountHandler}
                                    className={cn(
                                        menuItemClass,
                                        transparent && 'text-white/85 hover:!bg-white/10 hover:!text-white',
                                    )}
                                >
                                    <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    Manage account
                                </button>
                                <Button type="button" variant="outline" onClick={logoutHandler} className="w-full justify-center gap-2">
                                    <LogOut className="h-4 w-4" aria-hidden="true" />
                                    Logout
                                </Button>
                            </>
                        ) : renderAuthLinks(true, closeMobile)}
                    </div>
                </div>
            )}
        </header>
    );
};

EmployerNavbar.propTypes = {
    transparent: PropTypes.bool,
    onMenuClick: PropTypes.func,
    menuOpen: PropTypes.bool,
};

export default EmployerNavbar;
