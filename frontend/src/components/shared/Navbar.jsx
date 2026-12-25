import { useEffect, useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { buttonVariants } from '../ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'
import {
    BookmarkCheck,
    Briefcase,
    ChevronDown,
    LayoutDashboard,
    LogIn,
    LogOut,
    Menu,
    Settings,
    User2,
    UserPlus,
    X,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import useApi from '@/hooks/useApi'
import { USER_API_END_POINT } from '@/utils/constant'
import { setUser } from '@/redux/authSlice'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import ThemeToggle from './ThemeToggle'
import { useEmployerWorkspace } from '@/context/EmployerWorkspaceContext'

/* ------------------------------- nav data ------------------------------- */

const studentLinks = [
    { to: '/', label: 'Home', exact: true },
    { to: '/jobs', label: 'Jobs' },
]

const recruiterLinks = [
    { to: '/employer/jobs', label: 'Jobs' },
]

/* ------------------------------- helpers -------------------------------- */

const getInitials = (name = '') => {
    const initials = name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    return initials || 'U'
}

const menuItemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground'

/* ------------------------------- navbar --------------------------------- */

const Navbar = () => {
    const { user } = useSelector(store => store.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const api = useApi();
    const { company } = useEmployerWorkspace();

    const isRecruiter = user?.role === 'recruiter';
    const isStudent = user?.role === 'student';
    const baseLinks = isRecruiter ? recruiterLinks : studentLinks;
    // Saved jobs are account-only; hide the link whenever no user is logged in.
    const navLinks = user
        ? [...baseLinks, { to: '/saved-jobs', label: 'Saved Jobs' }]
        : baseLinks;
    const displayName = user?.fullname || 'Account';
    const roleLabel = isRecruiter ? 'Recruiter' : 'Job seeker';
    const profilePhoto = isRecruiter
        ? (company?.logo || user?.profile?.profilePhoto)
        : user?.profile?.profilePhoto;

    /* ------------------------------ logout ------------------------------ */

    const logoutHandler = async () => {
        try {
            const res = await api.get(`${USER_API_END_POINT}/logout`);
            if (res.data.success) {
                dispatch(setUser(null));
                navigate("/");
                toast.success(res.data.message);
            }
        } catch (error) {
            toast.error(error.message || "Logout failed");
        } finally {
            setUserMenuOpen(false);
            setMobileOpen(false);
        }
    }

    /* ------------------------------ helpers ----------------------------- */

    const closeMobile = () => setMobileOpen(false);
    const closeUserMenu = () => setUserMenuOpen(false);

    const openApplications = () => {
        setUserMenuOpen(false);
        setMobileOpen(false);
        navigate('/my-applications');
    };

    const isActive = (to, exact = false) => {
        if (exact) return location.pathname === to;
        return location.pathname === to || location.pathname.startsWith(`${to}/`);
    };

    /* ------------------------------- effects ---------------------------- */

    // sticky-header elevation once the page scrolls
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    // close the mobile menu whenever the route changes
    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    // close the mobile menu on Escape
    useEffect(() => {
        if (!mobileOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setMobileOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [mobileOpen]);

    /* ------------------------------- render ----------------------------- */

    const renderLinks = (mobile = false) =>
        navLinks.map((link) => {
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
                                ? 'bg-primary/10 text-primary'
                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )}
                    >
                        {link.to === '/saved-jobs' ? (
                            <span className="inline-flex items-center gap-1.5">
                                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                                {link.label}
                            </span>
                        ) : link.label}
                    </Link>
                </li>
            );
        });

    const renderAuthLinks = (fullWidth = false, onNavigate = () => { }) => (
        <>
            <Link
                to="/login"
                onClick={onNavigate}
                className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'gap-1.5',
                    fullWidth && 'w-full justify-center',
                )}
            >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Sign in
            </Link>
            <Link
                to="/signup"
                onClick={onNavigate}
                className={cn(
                    buttonVariants({ variant: 'default', size: 'sm' }),
                    'gap-1.5',
                    fullWidth && 'w-full justify-center',
                )}
            >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Sign up
            </Link>
            <Link
                to="/employer"
                onClick={onNavigate}
                className={cn(
                    buttonVariants({ variant: 'outline', size: 'sm' }),
                    'gap-1.5',
                    fullWidth && 'w-full justify-center',
                )}
            >
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                For Employer
            </Link>
        </>
    );

    const renderAvatar = (className = 'h-8 w-8') => (
        <Avatar className={className}>
            <AvatarImage src={profilePhoto} alt={displayName} />
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {getInitials(user?.fullname)}
            </AvatarFallback>
        </Avatar>
    );

    /* user dropdown (desktop + shared) */
    const userMenu = (
        <Popover open={userMenuOpen} onOpenChange={setUserMenuOpen}>
            <PopoverTrigger asChild>
                <button
                    type="button"
                    aria-label="Open account menu"
                    className="group flex items-center gap-2 rounded-full border border-border/60 bg-card py-1 pl-1 pr-2 transition-colors hover:!bg-muted hover:!text-foreground hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                    {renderAvatar('h-8 w-8')}
                    <span className="hidden max-w-[8rem] truncate text-sm font-medium sm:inline">
                        {displayName}
                    </span>
                    <ChevronDown
                        className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
                        aria-hidden="true"
                    />
                </button>
            </PopoverTrigger>

            <PopoverContent align="end" sideOffset={10} className="w-72 overflow-hidden p-0 sm:w-80">
                {/* identity */}
                <div className="flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-3">
                    {renderAvatar('h-10 w-10')}
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                        {user?.email ? (
                            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        ) : null}
                        <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-primary">
                            {roleLabel}
                        </p>
                    </div>
                </div>

                {/* actions */}
                <div className="p-1.5">
                    {isStudent && (
                        <Link to="/profile" onClick={closeUserMenu} className={menuItemClass}>
                            <User2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            View Profile
                        </Link>
                    )}
                    {isRecruiter && (
                        <Link to="/employer/dashboard" onClick={closeUserMenu} className={menuItemClass}>
                            <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Dashboard
                        </Link>
                    )}
                    {isRecruiter && (
                        <Link to="/employer/profile" onClick={closeUserMenu} className={menuItemClass}>
                            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                            Manage account
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={openApplications}
                        className={menuItemClass}
                        aria-label="My Applications"
                    >
                        <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
                        My Applications
                    </button>
                    <button
                        type="button"
                        onClick={logoutHandler}
                        className={cn(
                            menuItemClass,
                            'hover:!bg-destructive/10 hover:!text-destructive text-destructive/90',
                        )}
                    >
                        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Logout
                    </button>
                </div>
            </PopoverContent>
        </Popover>
    );

    return (
        <header
            className={cn(
                'sticky top-0 z-50 w-full border-b transition-all duration-300',
                scrolled
                    ? 'border-border/60 bg-background/90 shadow-sm backdrop-blur-xl supports-[backdrop-filter]:bg-background/80'
                    : 'border-transparent bg-transparent',
            )}
        >
            <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                {/* brand */}
                <Link
                    to="/"
                    onClick={closeMobile}
                    aria-label="HireNova home"
                    className="group flex shrink-0 items-center gap-2.5"
                >
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30 transition-transform duration-200 group-hover:-rotate-6 group-hover:scale-105">
                        <Briefcase className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-xl font-bold tracking-tight sm:text-2xl">
                        Hire<span className="text-accent">Nova</span>
                    </span>
                </Link>

                {/* desktop links */}
                <ul className="hidden items-center gap-1 md:flex">
                    {renderLinks()}
                </ul>

                {/* desktop actions */}
                <div className="hidden items-center gap-2 md:flex">
                    {user ? userMenu : renderAuthLinks()}
                    <ThemeToggle className="ml-1" />
                </div>

                {/* mobile actions */}
                <div className="flex items-center gap-1.5 md:hidden">
                    <button
                        type="button"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-md text-foreground transition-colors hover:!bg-muted hover:!text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                        aria-expanded={mobileOpen}
                        aria-controls="mobile-nav-menu"
                        onClick={() => setMobileOpen((o) => !o)}
                    >
                        {mobileOpen ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
                    </button>
                    <ThemeToggle className="h-10 w-10" />
                </div>
            </nav>

            {/* mobile menu */}
            {mobileOpen && (
                <div id="mobile-nav-menu" className="border-t border-border bg-background/95 px-4 py-4 backdrop-blur-xl md:hidden">
                    <ul className="flex flex-col gap-1">
                        {renderLinks(true)}
                    </ul>

                    <div className="mt-4 border-t border-border pt-4">
                        {!user ? (
                            <div className="flex flex-col gap-2">
                                {renderAuthLinks(true, closeMobile)}
                            </div>
                        ) : (
                            <div className="flex flex-col gap-1">
                                {/* identity */}
                                <div className="mb-2 flex items-center gap-3 px-1 py-1">
                                    {renderAvatar('h-10 w-10')}
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                                        {user?.email ? (
                                            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                                        ) : null}
                                    </div>
                                </div>

                                {isStudent && (
                                    <Link to="/profile" onClick={closeMobile} className={menuItemClass}>
                                        <User2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        View Profile
                                    </Link>
                                )}
                                {isRecruiter && (
                                    <Link to="/employer/dashboard" onClick={closeMobile} className={menuItemClass}>
                                        <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        Dashboard
                                    </Link>
                                )}
                                {isRecruiter && (
                                    <Link to="/employer/profile" onClick={closeMobile} className={menuItemClass}>
                                        <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        Manage account
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={openApplications}
                                    className={menuItemClass}
                                    aria-label="My Applications"
                                >
                                    <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    My Applications
                                </button>
                                <button
                                    type="button"
                                    onClick={logoutHandler}
                                    className={cn(menuItemClass, 'hover:!bg-destructive/10 hover:!text-destructive text-destructive/90')}
                                >
                                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    Logout
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    )
}

export default Navbar
