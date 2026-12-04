import React from 'react'
import LatestJobCards from './LatestJobCards';
import { useSelector } from 'react-redux'; 
import Heading from './ui/heading';

// const randomJobs = [1, 2, 3, 4, 5, 6, 7, 8];

const LatestJobs = () => {
    const {allJobs} = useSelector(store=>store.job);
   
    return (
        <div className='max-w-7xl mx-auto my-20'>
            <Heading
                    text="Featured Job "
                    subText="Opportunities"
                    className="text-center mt-20"
                    subTextClassname="pl-2 text-[#6A38C2]"
                    smallText="Discover the latest job openings from top companies, find roles that match your skills"
                  />
           
            <div className='grid grid-cols-3 gap-4 my-5 mt-14'>
                {
                    allJobs.length <= 0 ? <span>No Job Available</span> : allJobs?.slice(0,6).map((job) => <LatestJobCards key={job._id} item={job}/>)
                }
            </div>
        </div>
    )
}


export default LatestJobs