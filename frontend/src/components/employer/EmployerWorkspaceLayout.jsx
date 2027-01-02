import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
    ArrowLeft,
    Bookmark,
    Briefcase,
    CalendarClock,
    ClipboardList,
    LayoutDashboard,
    Mail,
    PlusCircle,
    X,
} from 'lucide-react';
import EmployerNavbar from './EmployerNavbar';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';
import { useEmployerWorkspace } from '@/context/EmployerWorkspaceContext';

const sidebarLinks = [
    { to: '/employer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/employer/post-job', label: 'Post a Job', icon: PlusCircle },
    { to: '/employer/jobs', label: 'Jobs', icon: ClipboardList },
    { to: '/employer/interviews', label: 'Interviews', icon: CalendarClock },
    { to: '/employer/talent-bookmarks', label: 'Talent Bookmarks', icon: Bookmark },
    { to: '/employer/contact', label: 'Get in Touch', icon: Mail },
];

const isLinkActive = (pathname, to) =>
    pathname === to || pathname.startsWith(`${to}/`);

const SidebarBody = ({ onNavigate }) => {
    const location = useLocation();

    return (
        <div className="flex h-full flex-col px-3 py-5">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Workspace
            </p>
            <nav aria-label="Employer workspace" className="flex flex-col gap-1">
                {sidebarLinks.map((link) => {
                    const Icon = link.icon;
                    const active = isLinkActive(location.pathname, link.to);
                    return (
                        <Link
                            key={link.to}
                            to={link.to}
                            onClick={onNavigate}
                            aria-current={active ? 'page' : undefined}
                            className={cn(
                                'group relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-200',
                                active
                                    ? 'bg-primary/10 text-primary'
                                    : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                            )}
                        >
                            {active ? (
                                <span
                                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                                    aria-hidden="true"
                                />
                            ) : null}
                            <Icon
                                className={cn(
                                    'h-[18px] w-[18px] shrink-0 transition-colors',
                                    active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                                )}
                                aria-hidden="true"
                            />
                            <span className="truncate">{link.label}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="mt-auto border-t border-border/60 pt-4">
                <Link
                    to="/employer"
                    onClick={onNavigate}
                    className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
                >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Back to employer site
                </Link>
            </div>
        </div>
    );
};

SidebarBody.propTypes = {
    onNavigate: PropTypes.func,
};

const EmployerWorkspaceLayout = ({ children }) => {
    const { user } = useSelector((store) => store.auth);
    const { hasCompany } = useEmployerWorkspace();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const showSidebar = Boolean(user && user.role === 'recruiter' && hasCompany);

    const closeSidebar = () => setSidebarOpen(false);

    // Close the mobile drawer whenever the route changes.
    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname]);

    // Close on Escape and lock body scroll while the drawer is open.
    useEffect(() => {
        if (!sidebarOpen) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') setSidebarOpen(false);
        };
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [sidebarOpen]);

    return (
        <div className="min-h-screen bg-background text-foreground">
            <EmployerNavbar
                onMenuClick={showSidebar ? () => setSidebarOpen(true) : undefined}
                menuOpen={sidebarOpen}
            />

            <div className="flex">
                {showSidebar ? (
                    <aside
                        className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 flex-col overflow-y-auto border-r border-border/60 bg-card/40 lg:flex"
                        aria-label="Employer sidebar"
                    >
                        <SidebarBody />
                    </aside>
                ) : null}

                <div className="min-w-0 flex-1">{children}</div>
            </div>

            {showSidebar && sidebarOpen ? (
                <div
                    className="fixed inset-0 z-[60] lg:hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Employer sidebar"
                >
                    <button
                        type="button"
                        aria-label="Close sidebar"
                        className="absolute inset-0 h-full w-full cursor-default bg-black/50 backdrop-blur-sm"
                        onClick={closeSidebar}
                    />
                    <aside
                        id="employer-sidebar"
                        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-in flex-col border-r border-border bg-background shadow-2xl slide-in-from-left duration-200"
                    >
                        <div className="flex h-16 items-center justify-between gap-2 border-b border-border px-4">
                            <Link
                                to="/employer"
                                onClick={closeSidebar}
                                className="group flex min-w-0 items-center gap-2.5"
                                aria-label="Employer home"
                            >
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/30">
                                    <Briefcase className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <span className="truncate text-lg font-bold tracking-tight">
                                    Hire<span className="text-accent">Nova</span>
                                </span>
                            </Link>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Close sidebar"
                                onClick={closeSidebar}
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </Button>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            <SidebarBody onNavigate={closeSidebar} />
                        </div>
                    </aside>
                </div>
            ) : null}
        </div>
    );
};

EmployerWorkspaceLayout.propTypes = {
    children: PropTypes.node.isRequired,
};

export default EmployerWorkspaceLayout;
