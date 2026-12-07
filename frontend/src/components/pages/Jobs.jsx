import { useEffect, useState } from 'react'
import Navbar from '../shared/Navbar'
import FilterCard from '../shared/FilterCard'
import Job from '../home/Job';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Loader2, SlidersHorizontal, X } from 'lucide-react';
import useApi from '@/hooks/useApi';
import { JOB_API_END_POINT } from '@/utils/constant';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 9;

const EMPTY_FILTERS = {
    profile: [],
    location: [],
    jobType: '',
    salary: 0,
    experience: '',
};

/* ------------------------------- helpers -------------------------------- */

const cloneFilters = (source = EMPTY_FILTERS) => ({
    ...source,
    profile: [...(source.profile || [])],
    location: [...(source.location || [])],
});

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
    const api = useApi();

    const [jobs, setJobs] = useState([]);
    const [filters, setFilters] = useState(() => ({
        ...EMPTY_FILTERS,
        profile: searchedQuery ? [searchedQuery] : [],
    }));
    const [draftFilters, setDraftFilters] = useState(() => cloneFilters(EMPTY_FILTERS));
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({
        totalJobs: 0,
        totalPages: 1,
        currentPage: 1,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    /* keep profile in sync with query intent coming from other pages */
    useEffect(() => {
        setFilters((current) => ({
            ...current,
            profile: searchedQuery ? [searchedQuery] : [],
        }));
    }, [searchedQuery]);

    /* any new keyword/filter starts back at the first page */
    useEffect(() => {
        setPage(1);
    }, [filters]);

    useEffect(() => {
        let cancelled = false;

        const fetchJobs = async () => {
            try {
                setLoading(true);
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
                    setPage(currentPage);
                } else {
                    setJobs([]);
                    setPagination({ totalJobs: 0, totalPages: 1, currentPage: 1 });
                    setError(res.data.message || 'Unable to load jobs.');
                }
            } catch (fetchError) {
                if (cancelled) return;
                setJobs([]);
                setPagination({ totalJobs: 0, totalPages: 1, currentPage: 1 });
                setError(fetchError.message || 'Unable to load jobs.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchJobs();

        return () => {
            cancelled = true;
        };
    }, [api, page, filters]);

    const currentPage = pagination.currentPage || page || 1;
    const totalPages = Math.max(1, pagination.totalPages || 1);
    const totalJobs = pagination.totalJobs || 0;
    const firstShown = totalJobs === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const lastShown = Math.min(currentPage * PAGE_SIZE, totalJobs);
    const pageItems = getPaginationItems(currentPage, totalPages);

    const goToPage = (pageNumber) => {
        const nextPage = Math.min(Math.max(1, pageNumber), totalPages);
        setPage(nextPage);
    };

    return (
        <div>
            <Navbar />
            <div className='max-w-7xl mx-auto mt-5 px-4'>
                <div className='flex flex-col gap-5 lg:flex-row'>
                    <div className='w-full shrink-0 lg:w-72'>
                        <FilterCard
                            filters={filters}
                            onFiltersChange={(name, value) => setFilters((current) => ({ ...current, [name]: value }))}
                            onClear={() => setFilters({ ...EMPTY_FILTERS })}
                        />
                    </div>

                    <div className='min-w-0 flex-1 pb-5'>
                        {loading ? (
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
                        ) : error ? (
                            <div className='rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center text-destructive'>
                                {error}
                            </div>
                        ) : jobs.length <= 0 ? (
                            <span className='block rounded-xl border border-border bg-card p-8 text-center text-muted-foreground'>
                                Job not found
                            </span>
                        ) : (
                            <>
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
        </div>
    )
}

export default Jobs
