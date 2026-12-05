import React from 'react'
import LatestJobCards from '../ui/LatestJobCards';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Heading from '../ui/heading';
import { Button } from '../ui/button';

// const randomJobs = [1, 2, 3, 4, 5, 6, 7, 8];

const LATEST_JOBS_LIMIT = 8;

const LatestJobs = () => {
    const {allJobs} = useSelector(store=>store.job);
    const navigate = useNavigate();

    // Show latest first; never mutate redux state
    const latestJobs = [...(allJobs || [])].sort(
        (a, b) => new Date(b?.createdAt || 0) - new Date(a?.createdAt || 0)
    );
    const visibleJobs = latestJobs.slice(0, LATEST_JOBS_LIMIT);
    const hasMoreJobs = latestJobs.length > LATEST_JOBS_LIMIT;

    return (
        <div className='max-w-7xl mx-auto my-20'>
            <Heading
                    text="Featured Job "
                    subText="Opportunities"
                    className="text-center mt-20"
                    subTextClassname="pl-2 text-[#6A38C2]"
                    smallText="Discover the latest job openings from top companies, find roles that match your skills"
                  />

            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 my-5 mt-14 mx-4 sm:mx-8 lg:mx-14'>
                {
                    latestJobs.length <= 0 ? <span>No Job Available</span> : visibleJobs.map((job, index) => (
                        <div key={job._id} className={index >= 4 ? 'hidden sm:block' : ''}>
                            <LatestJobCards item={job} imageRight/>
                        </div>
                    ))
                }
            </div>

            {hasMoreJobs && (
                <div className='flex justify-center mt-8'>
                    <Button
                        onClick={() => navigate('/jobs')}
                        className='rounded-lg bg-[#6A38C2] px-8 py-5 text-base hover:bg-[#5629a6]'
                    >
                        Show More
                    </Button>
                </div>
            )}
        </div>
    )
}


export default LatestJobs;
