import { useState } from 'react'
import PropTypes from 'prop-types'
import { Button } from '../ui/button'
import { Bookmark, BookmarkCheck, Building2, Loader2, MapPin } from 'lucide-react'
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar'
import { Badge } from '../ui/badge'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'sonner'
import useApi from '@/hooks/useApi'
import { SAVED_JOBS_API_END_POINT } from '@/utils/constant'
import { addSavedJobId } from '@/redux/jobSlice'

const Job = ({ job }) => {
    const navigate = useNavigate();
    const api = useApi();
    const dispatch = useDispatch();
    const { user } = useSelector(store => store.auth);
    const savedJobIds = useSelector(store => (Array.isArray(store.job?.savedJobIds) ? store.job.savedJobIds : []));
    const [isSaving, setIsSaving] = useState(false);

    const jobId = job?._id === null || job?._id === undefined ? '' : String(job._id);
    // Saved state comes from the server-backed store, not per-card local state,
    // so it survives refresh/browser close and stays in sync across pages.
    const isSaved = Boolean(jobId) && savedJobIds.map(String).includes(jobId);

    const daysAgoFunction = (mongodbTime) => {
        if (!mongodbTime) return null;
        const createdAt = new Date(mongodbTime);
        if (isNaN(createdAt.getTime())) return null;
        const currentTime = new Date();
        const timeDifference = currentTime - createdAt;
        return Math.floor(timeDifference / (1000 * 24 * 60 * 60));
    }

    const daysAgo = daysAgoFunction(job?.createdAt);
    const postedLabel = daysAgo === null ? null : daysAgo === 0 ? "Today" : `${daysAgo} days ago`;

    const saveForLaterHandler = async () => {
        if (!user || !jobId || isSaving || isSaved) return;

        try {
            setIsSaving(true);
            const res = await api.post(`${SAVED_JOBS_API_END_POINT}/${jobId}`);
            if (!res.data.success) throw new Error(res.data.message || "Failed to save job.");

            // Server confirmed (created or already saved); mark it saved everywhere.
            dispatch(addSavedJobId(jobId));
            toast.success(res.data.message || "Job saved for later.");
        } catch (error) {
            toast.error(error.message || "Failed to save job.");
        } finally {
            setIsSaving(false);
        }
    };

    const location =  job?.location;
    const numericSalary = Number(job?.salary);
    const salaryInLakh = Number.isFinite(numericSalary)
        ? +(numericSalary / 100000).toFixed(2)
        : job?.salary;
    const isInternship = job?.opportunityType === 'Internship';
    const isFreelance = job?.opportunityType === 'Freelance';
    const numericStipend = Number(job?.stipend);
    const numericBudget = Number(job?.freelanceBudget);
    const budgetUnit = job?.freelanceBudgetUnit === 'Hour'
        ? 'hr'
        : job?.freelanceBudgetUnit === 'Day'
            ? 'day'
            : 'wk';
    const salaryBadgeLabel = isInternship
        ? (job?.stipendType === 'Paid' && Number.isFinite(numericStipend) && numericStipend > 0
            ? `₹${Math.round(numericStipend).toLocaleString('en-IN')}/mo`
            : 'Unpaid')
        : isFreelance
            ? (Number.isFinite(numericBudget) && numericBudget > 0
                ? `₹${Math.round(numericBudget).toLocaleString('en-IN')}/${budgetUnit}`
                : 'Budget N/A')
            : `${salaryInLakh}LPA`;

    return (
        <div className='flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-xl'>
            {/* header: posted date + bookmark */}
            <div className='flex items-center justify-between'>
                <p className='text-sm text-muted-foreground'>{postedLabel || 'Recently posted'}</p>
            </div>

            {/* company */}
            <div className='flex items-center gap-3 my-3'>
                <Avatar className="h-12 w-12 shrink-0 rounded-xl border border-border bg-primary/5">
                    <AvatarImage src={job?.company?.logo} className="object-cover" />
                    <AvatarFallback className="rounded-xl bg-primary/10 text-primary"><Building2 className="h-6 w-6" aria-hidden="true" /></AvatarFallback>
                </Avatar>
                <div className='min-w-0'>
                    <h1 className='truncate font-semibold text-foreground'>{job?.company?.name}</h1>
                    {location ? (
                        <p className='flex items-center gap-1 text-sm text-muted-foreground'>
                            <MapPin className='h-3.5 w-3.5 shrink-0' aria-hidden="true" />
                            <span className='truncate'>{location}</span>
                        </p>
                    ) : null}
                </div>
            </div>

            {/* title + description */}
            <div className='flex flex-1 flex-col'>
                <h1 className='line-clamp-2 text-lg font-bold text-foreground transition-colors hover:text-primary'>{job?.title}</h1>
                <p className='mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground'>{job?.description}</p>
            </div>

            {/* badges */}
            <div className='flex flex-wrap items-center gap-2 mt-4'>
                <Badge className='rounded-full border-transparent bg-primary/10 font-semibold text-primary hover:bg-primary/10' variant="ghost">{job?.position} Positions</Badge>
                {job?.opportunityType && job.opportunityType !== 'Job' ? (
                    <Badge className='rounded-full border-transparent bg-info/10 font-semibold text-info hover:bg-info/10' variant="ghost">{job.opportunityType}</Badge>
                ) : null}
                <Badge className='rounded-full border-transparent bg-accent/10 font-semibold text-accent hover:bg-accent/10' variant="ghost">{job?.jobType}</Badge>
                {job?.workMode ? (
                    <Badge className='rounded-full border-transparent bg-muted font-semibold text-muted-foreground hover:bg-muted' variant="ghost">{job.workMode}</Badge>
                ) : null}
                <Badge className='rounded-full border-transparent bg-secondary/10 font-semibold text-secondary hover:bg-secondary/10' variant="ghost">{salaryBadgeLabel}</Badge>
            </div>

            {/* footer actions */}
            <div className='flex items-center gap-4 mt-4 border-t border-border pt-4'>
                <Button onClick={() => navigate(`/description/${job?._id}`)} variant="outline" className="flex-1 rounded-full border-border text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-white">Details</Button>
                {user ? (
                    <Button
                        type="button"
                        onClick={saveForLaterHandler}
                        disabled={isSaving || !jobId || isSaved}
                        className="flex-1 rounded-full bg-primary transition-colors hover:bg-primary/90"
                        aria-label={isSaved ? `${job?.title || 'Job'} saved for later` : `Save ${job?.title || 'job'} for later`}
                    >
                        {isSaving ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : isSaved ? (
                            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                        ) : (
                            <Bookmark className="h-4 w-4" aria-hidden="true" />
                        )}
                        {isSaved ? 'Saved' : 'Save For Later'}
                    </Button>
                ) : null}
            </div>
        </div>
    )
}

Job.propTypes = {
    job: PropTypes.shape({
        _id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        createdAt: PropTypes.string,
        location: PropTypes.string,
        salary: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        title: PropTypes.string,
        description: PropTypes.string,
        position: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        jobType: PropTypes.string,
        opportunityType: PropTypes.string,
        workMode: PropTypes.string,
        stipendType: PropTypes.string,
        stipend: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        freelanceBudget: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        freelanceBudgetUnit: PropTypes.string,
        company: PropTypes.shape({
            logo: PropTypes.string,
            name: PropTypes.string,
        }),
    }).isRequired,
}

export default Job
