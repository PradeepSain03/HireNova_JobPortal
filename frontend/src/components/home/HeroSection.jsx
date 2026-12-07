import { useState } from 'react'
import { Button } from '../ui/button'
import { Search } from 'lucide-react'
import { useDispatch } from 'react-redux';
import { setSearchedQuery } from '@/redux/jobSlice';
import { useNavigate } from 'react-router-dom';


const HeroSection = () => {
    const [query, setQuery] = useState("");
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const searchJobHandler = () => {
        const keyword = query.trim();
        dispatch(setSearchedQuery(keyword));
        navigate(keyword ? `/browse?query=${encodeURIComponent(keyword)}` : "/browse");
    }

    return (
        <div className='text-center ' >
            
            <div className='flex flex-col gap-5 my-10 mt-20'>
                <span className=' mx-auto px-4 py-2 rounded-full bg-muted text-accent font-medium'>No. 1 Job Search Website</span>
                <h1 className='text-3xl font-bold sm:text-4xl lg:text-5xl px-4'>Search, Apply & <br /> Get Your <span className='text-primary'>Dream Jobs</span></h1>
                <p className='px-4 text-sm text-muted-foreground sm:text-base'>Discover thousands of opportunities from top companies. Find the right role, apply with confidence .</p>
                <div className='flex w-[90%] max-w-md shadow-lg border border-border pl-3  rounded-full items-center gap-2 sm:gap-4 mx-auto transition-colors focus-within:border-primary sm:w-[60%] lg:w-[40%]'>
                    <input
                        type="text"
                        placeholder='Search job, category, location, type, experience...'
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                searchJobHandler();
                            }
                        }}
                        className='outline-none border-none w-full bg-transparent'

                    />
                    <Button type="button" onClick={searchJobHandler} className="rounded-r-full bg-primary ml-2" aria-label="Search jobs">
                        <Search className='h-5 w-5 ' />
                    </Button>
                </div>
            </div>
        </div>
    )
}

export default HeroSection