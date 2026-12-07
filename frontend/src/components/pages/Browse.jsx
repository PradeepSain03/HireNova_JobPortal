import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2, Search } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Navbar from '../shared/Navbar'
import Job from '../home/Job'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import useApi from '@/hooks/useApi'
import { JOB_API_END_POINT } from '@/utils/constant'
import { safePage, safeFilterString } from '@/utils/jobFilters'
import { setSearchedQuery } from '@/redux/jobSlice'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 9;
const MAX_SEARCH_LENGTH = 200;

/* ------------------------------- helpers -------------------------------- */

const getPaginationItems = (currentPage, totalPages) => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);

    const items = [1];
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);

    if (start > 2) items.push('ellipsis-start');
    for (let pageNumber = start; pageNumber <= end; pageNumber += 1) items.push(pageNumber);
    if (end < totalPages - 1) items.push('ellipsis-end');
    items.push(totalPages);

    return items;
};

const paginationButtonClass =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:!bg-muted hover:!text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50';

/* -------------------------------- browse -------------------------------- */

const Browse = () => {
    const api = useApi();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { searchedQuery } = useSelector((store) => store.job);
    const [searchParams, setSearchParams] = useSearchParams();

    const query = searchParams.get('query') ?? searchParams.get('keyword') ?? searchedQuery ?? '';
    const page = safePage(searchParams.get('page') || 1);
    const keyword = query.trim().slice(0, MAX_SEARCH_LENGTH);

    const [searchInput, setSearchInput] = useState(query);
    const [jobs, setJobs] = useState([]);
    const [pagination, setPagination] = useState({ totalJobs: 0, totalPages: 1, currentPage: 1 });
    const [isFetching, setIsFetching] = useState(true);
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    const [error, setError] = useState('');

    /* keep the Browse search bar synchronized with Hero / CategoryCarousel / URL */
    useEffect(() => {
        setSearchInput(query);
    }, [query]);

    useEffect(() => {
        let cancelled = false;

        const fetchJobs = async () => {
            try {
                setIsFetching(true);
                setError('');

                const res = await api.get(`${JOB_API_END_POINT}/get`, {
                    query: {
                        keyword,
                        page,
                        limit: PAGE_SIZE,
                    },
                });

                if (cancelled) return;

                if (res.data.success) {
                    const returnedPagination = res.data.pagination || {};
                    const currentPage = returnedPagination.currentPage ?? page;
                    const returnedJobs = Array.isArray(res.data.jobs) ? res.data.jobs : [];

                    setJobs(returnedJobs);
                    setPagination({
                        totalJobs: returnedPagination.totalJobs ?? returnedJobs.length ?? 0,
                        totalPages: returnedPagination.totalPages ?? 1,
                        currentPage,
                    });
                    setHasLoadedOnce(true);

                    if (currentPage !== page) {
                        const params = new URLSearchParams(searchParams);
                        params.set('page', String(currentPage));
                        setSearchParams(params);
                    }
                } else {
                    setError(res.data.message || 'Unable to load jobs.');
                }
            } catch (fetchError) {
                if (cancelled) return;
                setError(fetchError.message || 'Unable to load jobs.');
            } finally {
                if (!cancelled) setIsFetching(false);
            }
        };

        fetchJobs();
        return () => { cancelled = true; };
    }, [api, keyword, page, searchParams, setSearchParams]);

    const handleBack = () => {
        /* React Router stores its position in history.state.idx. */
        if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
        else navigate('/');
    };

    const applySearch = (value) => {
        const nextQuery = safeFilterString(value).slice(0, MAX_SEARCH_LENGTH);
        const params = new URLSearchParams();
        if (nextQuery) params.set('query', nextQuery);
        params.set('page', '1');

        dispatch(setSearchedQuery(nextQuery));
        setSearchParams(params);
    };

    const goToPage = (pageNumber) => {
        const requestedPage = Number.isInteger(pageNumber) ? pageNumber : 1;
        const totalPages = Math.max(1, pagination.totalPages || 1);
        const nextPage = Math.min(Math.max(1, requestedPage), totalPages);
        const params = new URLSearchParams(searchParams);
        params.set('page', String(nextPage));
        if (keyword) params.set('query', keyword); // keep shared query; leave `keyword` alias untouched if supplied
        setSearchParams(params);
    };

    const currentPage = pagination.currentPage || page || 1;
    const totalPages = Math.max(1, pagination.totalPages || 1);
    const totalJobs = pagination.totalJobs || 0;
    const firstShown = totalJobs === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
    const lastShown = Math.min(currentPage * PAGE_SIZE, totalJobs);
    const pageItems = getPaginationItems(currentPage, totalPages);

    return (
        <div>
            <Navbar />
            <div className='mx-auto my-8 max-w-7xl px-4 sm:my-10'>
                <div className='mb-6 flex flex-col  gap-4 sm:flex-row items-center '>
                    
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleBack}
                    className='mb-5 rounded-full border-border bg-card px-4 hover:!bg-muted hover:!text-foreground'
                    aria-label="Go back"
                >
                    <ArrowLeft className='h-4 w-4' aria-hidden="true" />
                    Back
                </Button>

                <div className='mb-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
                    <div>
                        <h1 className='lg:text-2xl font-bold text-foreground sm:text-3xl'>
                            Search Results ({totalJobs})
                        </h1>
                        <p className='mt-1 text-sm text-muted-foreground'>
                            {keyword ? `Showing matching jobs for “${keyword}”.` : 'Search by job, category, location, type, or experience.'}
                        </p>
                    </div>
                </div>
</div>
                {/* one Browse search bar */}
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        applySearch(searchInput);
                    }}
                    className='mb-7  bg-card p-3 '
                >
                    <div className='flex flex-col gap-3 sm:flex-row'>
                        <div className='relative min-w-0 flex-1'>
                            {/* <Search className='pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground' aria-hidden="true" /> */}
                            <Input
                                type="text"
                                value={searchInput}
                                onChange={(event) => setSearchInput(event.target.value.slice(0, MAX_SEARCH_LENGTH))}
                                placeholder='Search job, category, location, type, experience...'
                                className='h-11 rounded-full border-border pl-5 focus-visible:ring-offset-0'
                                aria-label="Search jobs"
                            />
                        </div>
                        <div className='flex gap-2'>
                            <Button type="submit" className='h-11 rounded-full bg-primary px-6'>
                                <Search className='h-4 w-4' aria-hidden="true" />
                                Search
                            </Button>
                            {(keyword || searchInput) && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className='h-11 rounded-full'
                                    onClick={() => applySearch('')}
                                >
                                    Clear
                                </Button>
                            )}
                        </div>
                    </div>
                </form>

                <div aria-busy={isFetching} aria-live="polite" className='relative'>
                    <p className='sr-only' aria-atomic="true">
                        {isFetching ? 'Updating jobs.' : totalJobs === 0 ? 'No jobs found.' : `${totalJobs} jobs found. Showing ${firstShown} to ${lastShown}.`}
                    </p>

                    {isFetching && hasLoadedOnce && (
                        <p className='mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground'>
                            <Loader2 className='h-3.5 w-3.5 animate-spin motion-reduce:animate-none' aria-hidden="true" />
                            Updating…
                        </p>
                    )}

                    {isFetching && !hasLoadedOnce ? (
                        <div className='flex min-h-56 items-center justify-center gap-3 rounded-xl border border-border bg-card p-8 text-muted-foreground' role="status">
                            <Loader2 className='h-5 w-5 animate-spin text-primary motion-reduce:animate-none' aria-hidden="true" />
                            Loading jobs…
                        </div>
                    ) : (
                        <>
                            {error && jobs.length <= 0 ? (
                                <div className='rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center text-destructive'>{error}</div>
                            ) : jobs.length <= 0 ? (
                                <div className='rounded-xl border border-border bg-card p-8 text-center text-muted-foreground'>Job not found</div>
                            ) : (
                                <>
                                    {error && <div className='mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive'>{error}</div>}
                                    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
                                        {jobs.map((job) => <Job key={job?._id} job={job} />)}
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>

                {!isFetching && jobs.length > 0 && totalPages > 0 && (
                    <nav aria-label="Job pagination" className='mt-8 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 sm:flex-row'>
                        <p className='text-sm text-muted-foreground' aria-live="polite">
                            Showing <span className='font-medium text-foreground'>{firstShown}</span>{' '}–{' '}
                            <span className='font-medium text-foreground'>{lastShown}</span>{' '}of{' '}
                            <span className='font-medium text-foreground'>{totalJobs}</span> jobs
                        </p>

                        <div className='flex flex-wrap items-center justify-center gap-1.5'>
                            <button type="button" className={cn(paginationButtonClass, 'gap-1')} onClick={() => goToPage(currentPage - 1)} disabled={currentPage <= 1} aria-label="Go to previous page">
                                <ChevronLeft className='h-4 w-4' aria-hidden="true" />
                                <span className='hidden sm:inline'>Previous</span>
                            </button>

                            {pageItems.map((item) => item === 'ellipsis-start' || item === 'ellipsis-end' ? (
                                <span key={item} className='flex h-9 min-w-9 items-center justify-center px-2 text-sm text-muted-foreground' aria-hidden="true">…</span>
                            ) : (
                                <button
                                    type="button"
                                    key={item}
                                    className={cn(paginationButtonClass, 'px-0', item === currentPage && 'border-primary bg-primary text-primary-foreground hover:!bg-primary hover:!text-primary-foreground')}
                                    onClick={() => goToPage(item)}
                                    aria-label={`Go to page ${item}`}
                                    aria-current={item === currentPage ? 'page' : undefined}
                                >
                                    {item}
                                </button>
                            ))}

                            <button type="button" className={cn(paginationButtonClass, 'gap-1')} onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= totalPages} aria-label="Go to next page">
                                <span className='hidden sm:inline'>Next</span>
                                <ChevronRight className='h-4 w-4' aria-hidden="true" />
                            </button>
                        </div>
                    </nav>
                )}
            </div>
        </div>
    )
}

export default Browse
