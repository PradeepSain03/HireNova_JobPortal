import { useEffect, useMemo, useRef, useState } from 'react'
import Navbar from '../shared/Navbar'
import FilterCard from '../shared/FilterCard'
import Job from '../home/Job';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Loader2, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import useApi from '@/hooks/useApi';
import { JOB_API_END_POINT } from '@/utils/constant';
import { cn } from '@/lib/utils';
import { setSearchedQuery } from '@/redux/jobSlice';
import {
    EMPTY_JOB_FILTERS,
    JOB_FILTER_NAMES,
    cloneJobFilters,
    jobFiltersToSearchParams,
    parseJobFilters,
    parseJobPage,
    safeFilterString,
    sanitizeJobFilterValue,
} from '@/utils/jobFilters';

const PAGE_SIZE = 9;

const EMPTY_FILTERS = cloneJobFilters(EMPTY_JOB_FILTERS);

/* ------------------------------- helpers -------------------------------- */

const cloneFilters = cloneJobFilters;

const hasAppliedJobFilters = (params) => {
    const currentFilters = parseJobFilters(params);
    return Boolean(
        currentFilters.profile.length ||
        currentFilters.location.length ||
        currentFilters.jobType ||
        currentFilters.salary > 0 ||
        currentFilters.experience !== ''
    );
};

const getPaginationItems = (currentPage, totalPages) => {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    const items = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) items.push('ellipsis-start');
    for (let pageNumber = start; pageNumber <= end; pageNumber += 1) {
        items.push(pageNumber);
    }
    if (end < totalPages - 1) items.push('ellipsis-end');
    items.push(totalPages);

    return items;
};

const paginationButtonClass =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:!bg-muted hover:!text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50';

/* --------------------------------- jobs --------------------------------- */

const Jobs = () => {
    const { searchedQuery } = useSelector(store => store.job);
    const dispatch = useDispatch();
    const api = useApi();

    const [jobs, setJobs] = useState([]);
    const [draftFilters, setDraftFilters] = useState(() => cloneFilters(EMPTY_FILTERS));
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();
    const justClearedRef = useRef(false);

    /* URL query parameters are the source of truth for applied filters + page. */
    const filters = useMemo(() => parseJobFilters(searchParams), [searchParams]);
    const page = parseJobPage(searchParams);

    const [pagination, setPagination] = useState({
        totalJobs: 0,
        totalPages: 1,
        currentPage: 1,
    });
    const [isFetching, setIsFetching] = useState(true);
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    const [error, setError] = useState('');

    /*
     * Preserve query intent from other pages only when no URL Profile exists.
     * Explicitly restored/shared URL query parameters always win.
     */
    useEffect(() => {
        const query = safeFilterString(searchedQuery);
        if (!query) return;

        setSearchParams((currentParams) => {
            if (currentParams.has('profile')) return currentParams;
            const currentFilters = parseJobFilters(currentParams);
            return jobFiltersToSearchParams({ ...currentFilters, profile: [query] }, 1);
        }, { replace: true });
    }, [searchedQuery, setSearchParams]);

    /*
     * Clear-all history boundary: don't let Back walk through filtered/paginated
     * snapshots accumulated before the user explicitly cleared every filter.
     */
    useEffect(() => {
        const onPopState = () => {
            if (!justClearedRef.current) return;

            const onJobsPage = window.location.pathname === '/jobs';
            const currentParams = new URLSearchParams(window.location.search);

            if (onJobsPage && hasAppliedJobFilters(currentParams)) {
                window.history.back();
            } else {
                justClearedRef.current = false;
            }
        };

        window.addEventListener('popstate', onPopState);
        return () => window.removeEventListener('popstate', onPopState);
    }, []);

    /* responsive full-page filters: lock scroll + Escape to discard/close */
    useEffect(() => {
        if (!filtersOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (event) => {
            if (event.key === 'Escape') setFiltersOpen(false);
        };

        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [filtersOpen]);

    useEffect(() => {
        let cancelled = false;

        const fetchJobs = async () => {
            try {
                setIsFetching(true);
                setError('');

                const res = await api.get(`${JOB_API_END_POINT}/get`, {
                    query: {
                        profile: filters.profile || [],
                        location: filters.location || [],
                        jobType: (filters.jobType || '').trim(),
                        salary: Number(filters.salary) > 0 ? Number(filters.salary) : undefined,
                        experience: filters.experience === '' || filters.experience === null
                            ? undefined
                            : Number(filters.experience),
                        page,
                        limit: PAGE_SIZE,
                    },
                });

                if (cancelled) return;

                if (res.data.success) {
                    const returnedPagination = res.data.pagination || {};
                    const currentPage = returnedPagination.currentPage ?? page;

                    setJobs(Array.isArray(res.data.jobs) ? res.data.jobs : []);
                    setPagination({
                        totalJobs: returnedPagination.totalJobs ?? res.data.jobs?.length ?? 0,
                        totalPages: returnedPagination.totalPages ?? 1,
                        currentPage,
                    });
                    setHasLoadedOnce(true);
                    if (currentPage !== page) {
                        setSearchParams(jobFiltersToSearchParams(filters, currentPage));
                    }
                } else {
                    /* Keep prior results on request failure; valid empty responses already replace them. */
                    setError(res.data.message || 'Unable to load jobs.');
                }
            } catch (fetchError) {
                if (cancelled) return;
                /* Keep currently rendered jobs while a refresh fails; show an error banner. */
                setError(fetchError.message || 'Unable to load jobs.');
            } finally {
                if (!cancelled) setIsFetching(false);
            }
        };

        fetchJobs();

        return () => {
            cancelled = true;
        };
    }, [api, page, filters, setSearchParams]);

    const updateFilter = (name, value) => {
        if (!JOB_FILTER_NAMES.has(name)) return;

        justClearedRef.current = false;
        setSearchParams((currentParams) => {
            const currentFilters = parseJobFilters(currentParams);
            return jobFiltersToSearchParams(
                { ...currentFilters, [name]: sanitizeJobFilterValue(name, value) },
                1,
            );
        });
    };

    const updateDraftFilter = (name, value) => {
        if (!JOB_FILTER_NAMES.has(name)) return;
        setDraftFilters((current) => ({
            ...current,
            [name]: sanitizeJobFilterValue(name, value),
        }));
    };

    const openFilters = () => {
        setDraftFilters(cloneFilters(filters));
        setFiltersOpen(true);
    };

    const applyFilters = () => {
        justClearedRef.current = false;
        setSearchParams(jobFiltersToSearchParams(draftFilters, 1));
        setFiltersOpen(false);
    };

    const clearAppliedFilters = () => {
        /* Replace current filtered history entry; Back cannot restore just-cleared filters. */
        justClearedRef.current = true;
        dispatch(setSearchedQuery(''));
        setSearchParams(new URLSearchParams(), { replace: true });
    };
    const clearDraftFilters = () => setDraftFilters(cloneFilters(EMPTY_FILTERS));
    const clearAllFilters = () => {
        clearDraftFilters();
        clearAppliedFilters();
    };

    const activeFilterCount =
        (filters.profile?.length || 0) +
        (filters.location?.length || 0) +
        (filters.jobType ? 1 : 0) +
        (Number(filters.salary) > 0 ? 1 : 0) +
        (filters.experience !== '' && filters.experience !== null && filters.experience !== undefined ? 1 : 0);

    const filterShortcuts = [
        { label: 'Profile', active: Boolean(filters.profile?.length) },
        { label: 'Location', active: Boolean(filters.location?.length) },
        { label: 'Salary', active: Number(filters.salary) > 0 },
        { label: 'All Filters', active: activeFilterCount > 0 },
    ];

    const currentPage = pagination.currentPage || page || 1;
    const totalPages = Math.max(1, pagination.totalPages || 1);
    const totalJobs = pagination.totalJobs || 0;
    const firstShown = totalJobs === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const lastShown = Math.min(currentPage * PAGE_SIZE, totalJobs);
    const pageItems = getPaginationItems(currentPage, totalPages);

    const goToPage = (pageNumber) => {
        justClearedRef.current = false;
        const requestedPage = Number.isInteger(pageNumber) ? pageNumber : 1;
        const nextPage = Math.min(Math.max(1, requestedPage), totalPages);
        setSearchParams(jobFiltersToSearchParams(filters, nextPage));
    };

    return (
        <div>
            <Navbar />
            <div className='max-w-7xl mx-auto mt-5 px-4'>
                <div className='flex flex-col gap-5 lg:flex-row'>
                    {/* Mobile + tablet: compact horizontal filter bar */}
                    <div className='mb-1 w-full lg:hidden'>
                        <div className='-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                            <div className='flex min-w-max snap-x snap-mandatory items-center gap-2'>
                                <button
                                    type="button"
                                    onClick={openFilters}
                                    className='inline-flex shrink-0 snap-start items-center gap-2 rounded-full border border-primary bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:!bg-primary/90 hover:!text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                                >
                                    <SlidersHorizontal className='h-4 w-4' aria-hidden="true" />
                                    Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}
                                </button>

                                {filterShortcuts.map((shortcut) => (
                                    <button
                                        type="button"
                                        key={shortcut.label}
                                        onClick={openFilters}
                                        className={cn(
                                            'inline-flex shrink-0 snap-start items-center gap-1.5 rounded-full border bg-card px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:!bg-primary/10 hover:!text-primary hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                            shortcut.active
                                                ? 'border-primary/40 bg-primary/10 text-primary'
                                                : 'border-border',
                                        )}
                                    >
                                        {shortcut.label}
                                        {shortcut.label === 'All Filters' && activeFilterCount ? ` (${activeFilterCount})` : ''}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Desktop sidebar */}
                    <div className='hidden w-full shrink-0 lg:block lg:w-72 h-screen sticky top-20 overflow-y-auto scrollbar-thin scrollbar-thumb-neutral-400 scrollbar-track-transparent hover:scrollbar-thumb-neutral-500 dark:scrollbar-thumb-neutral-600 dark:hover:scrollbar-thumb-neutral-500'>
                        <FilterCard
                            filters={filters}
                            onFiltersChange={updateFilter}
                            onClear={clearAppliedFilters}
                        />
                    </div>

                    <div className='min-w-0 flex-1 pb-5' aria-busy={isFetching} aria-live="polite">
                        <p className='sr-only' aria-atomic="true">
                            {isFetching
                                ? 'Updating jobs.'
                                : error
                                    ? error
                                    : totalJobs === 0
                                        ? 'No jobs found.'
                                        : `${totalJobs} jobs found. Showing ${firstShown} to ${lastShown}.`}
                        </p>

                        {isFetching && hasLoadedOnce && (
                            <p className='mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground'>
                                <Loader2 className='h-3.5 w-3.5 animate-spin motion-reduce:animate-none' aria-hidden="true" />
                                Updating…
                            </p>
                        )}

                        {isFetching && !hasLoadedOnce ? (
                            <div
                                className='fixed inset-0 z-[60] flex items-center justify-center bg-background/75 p-4 backdrop-blur-sm'
                                role="status"
                                aria-live="polite"
                                aria-label="Loading jobs"
                            >
                                <div className='flex w-full max-w-xs flex-col items-center gap-4 rounded-2xl border border-border bg-card px-8 py-7 text-center shadow-2xl'>
                                    <div className='relative flex h-12 w-12 items-center justify-center' aria-hidden="true">
                                        <span className='absolute inset-0 animate-ping rounded-full bg-primary/20 motion-reduce:animate-none' />
                                        <Loader2 className='relative h-7 w-7 animate-spin text-primary motion-reduce:animate-none' />
                                    </div>
                                    <div>
                                        <p className='font-semibold text-foreground'>Loading jobs</p>
                                        <p className='mt-1 text-sm text-muted-foreground'>Fetching the latest opportunities…</p>
                                    </div>
                                </div>
                            </div>
                        ) : error && jobs.length <= 0 ? (
                            <div className='rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center text-destructive'>
                                {error}
                            </div>
                        ) : jobs.length <= 0 ? (
                            <span className='block rounded-xl border border-border bg-card p-8 text-center text-muted-foreground'>
                                Job not found
                            </span>
                        ) : (
                            <>
                                {error && (
                                    <div className='mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive'>
                                        {error}
                                    </div>
                                )}
                                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                                    {jobs.map((job) => (
                                        <motion.div
                                            initial={{ opacity: 0, x: 100 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: -100 }}
                                            transition={{ duration: 0.3 }}
                                            key={job?._id}>
                                            <Job job={job} />
                                        </motion.div>
                                    ))}
                                </div>

                                <nav
                                    aria-label="Job pagination"
                                    className='mt-8 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row'
                                >
                                    <p className='text-sm text-muted-foreground' aria-live="polite">
                                        Showing <span className='font-medium text-foreground'>{firstShown}</span>
                                        {' '}–{' '}
                                        <span className='font-medium text-foreground'>{lastShown}</span>
                                        {' '}of{' '}
                                        <span className='font-medium text-foreground'>{totalJobs}</span> jobs
                                    </p>

                                    <div className='flex flex-wrap items-center justify-center gap-1.5'>
                                        <button
                                            type="button"
                                            className={cn(paginationButtonClass, 'gap-1')}
                                            onClick={() => goToPage(currentPage - 1)}
                                            disabled={currentPage <= 1}
                                            aria-label="Go to previous page"
                                        >
                                            <ChevronLeft className='h-4 w-4' aria-hidden="true" />
                                            <span className='hidden sm:inline'>Previous</span>
                                        </button>

                                        {pageItems.map((item) => {
                                            if (item === 'ellipsis-start' || item === 'ellipsis-end') {
                                                return (
                                                    <span
                                                        key={item}
                                                        className='flex h-9 min-w-9 items-center justify-center px-2 text-sm text-muted-foreground'
                                                        aria-hidden="true"
                                                    >
                                                        …
                                                    </span>
                                                );
                                            }

                                            const pageNumber = item;
                                            const isCurrentPage = pageNumber === currentPage;

                                            return (
                                                <button
                                                    type="button"
                                                    key={pageNumber}
                                                    className={cn(
                                                        paginationButtonClass,
                                                        'px-0',
                                                        isCurrentPage && 'border-primary bg-primary text-primary-foreground hover:!bg-primary hover:!text-primary-foreground',
                                                    )}
                                                    onClick={() => goToPage(pageNumber)}
                                                    aria-label={`Go to page ${pageNumber}`}
                                                    aria-current={isCurrentPage ? 'page' : undefined}
                                                >
                                                    {pageNumber}
                                                </button>
                                            );
                                        })}

                                        <button
                                            type="button"
                                            className={cn(paginationButtonClass, 'gap-1')}
                                            onClick={() => goToPage(currentPage + 1)}
                                            disabled={currentPage >= totalPages}
                                            aria-label="Go to next page"
                                        >
                                            <span className='hidden sm:inline'>Next</span>
                                            <ChevronRight className='h-4 w-4' aria-hidden="true" />
                                        </button>
                                    </div>
                                </nav>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile + tablet full-page filters; changes apply only on Apply */}
            {filtersOpen && (
                <div
                    className='fixed inset-0 z-[70] bg-background lg:hidden'
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="responsive-filters-title"
                >
                    <div className='flex h-[100dvh] w-full flex-col'>
                        <header className='flex shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4 py-4 sm:px-6'>
                            <div>
                                <h2 id="responsive-filters-title" className='text-xl font-bold text-foreground'>Filters</h2>
                                <p className='mt-0.5 text-xs text-muted-foreground'>Choose your filters, then apply.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setFiltersOpen(false)}
                                className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:!bg-muted hover:!text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                                aria-label="Close filters"
                            >
                                <X className='h-5 w-5' aria-hidden="true" />
                            </button>
                        </header>

                        <div className='min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6'>
                            <FilterCard
                                filters={draftFilters}
                                onFiltersChange={updateDraftFilter}
                                onClear={clearAllFilters}
                                applyMode="manual"
                            />
                        </div>

                        <footer className='grid shrink-0 grid-cols-[1fr_2fr] gap-3 border-t border-border bg-card px-4 py-3 sm:px-6'>
                            <button
                                type="button"
                                onClick={clearAllFilters}
                                className='inline-flex h-11 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-semibold text-muted-foreground transition-colors hover:!bg-muted hover:!text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                            >
                                Clear all
                            </button>
                            <button
                                type="button"
                                onClick={applyFilters}
                                className='inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:!bg-primary/90 hover:!text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                            >
                                <Check className='h-4 w-4' aria-hidden="true" />
                                Apply
                            </button>
                        </footer>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Jobs
