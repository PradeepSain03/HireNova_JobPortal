import PropTypes from 'prop-types'
import { Button } from '../ui/button'
import { Bookmark, MapPin, Building2 } from 'lucide-react'
import { Avatar, AvatarImage, AvatarFallback } from '../ui/avatar'
import { Badge } from '../ui/badge'
import { useNavigate } from 'react-router-dom'

const Job = ({ job }) => {
    const navigate = useNavigate();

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
    const location =  job?.location;
    const numericSalary = Number(job?.salary);
    const salaryInLakh = Number.isFinite(numericSalary)
        ? +(numericSalary / 100000).toFixed(2)
        : job?.salary;

    return (
        <div className='flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-xl'>
            {/* header: posted date + bookmark */}
            <div className='flex items-center justify-between'>
                <p className='text-sm text-muted-foreground'>{postedLabel || 'Recently posted'}</p>
                <Button variant="outline" className="rounded-full border-border text-muted-foreground transition-colors hover:border-primary hover:text-primary" size="icon"><Bookmark /></Button>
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
                <Badge className='rounded-full border-transparent bg-accent/10 font-semibold text-accent hover:bg-accent/10' variant="ghost">{job?.jobType}</Badge>
                <Badge className='rounded-full border-transparent bg-secondary/10 font-semibold text-secondary hover:bg-secondary/10' variant="ghost">{salaryInLakh}LPA</Badge>
            </div>

            {/* footer actions */}
            <div className='flex items-center gap-4 mt-4 border-t border-border pt-4'>
                <Button onClick={() => navigate(`/description/${job?._id}`)} variant="outline" className="flex-1 rounded-full border-border text-foreground transition-colors hover:border-primary hover:bg-primary hover:text-white">Details</Button>
                <Button className="flex-1 rounded-full bg-primary transition-colors hover:bg-primary/90">Save For Later</Button>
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
        company: PropTypes.shape({
            logo: PropTypes.string,
            name: PropTypes.string,
        }),
    }).isRequired,
}

export default Job
