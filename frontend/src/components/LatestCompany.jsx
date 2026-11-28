import React from 'react'
import LatestJobCards from './LatestJobCards';
import { useSelector } from 'react-redux'; 

// const randomJobs = [1, 2, 3, 4, 5, 6, 7, 8];

const LatestCompany = () => {
    const {allCompanies} = useSelector(store=>store.company);
    console.log("allCompanies",allCompanies);
   
    return (
        <div className='max-w-7xl mx-auto my-20'>
            <h1 className='text-4xl font-bold'><span className='text-[#6A38C2]'>Latest & Top </span> Companies</h1>
            <div className='grid grid-cols-3 gap-4 my-5'>
                {
                    allCompanies?.length <= 0 ? <span>No Company Available</span> : allCompanies?.slice(0,6).map((company) => <LatestJobCards key={company._id} company={company}/>)
                }
            </div>
        </div>
    )
}

export default LatestCompany