import { setAllJobs } from '@/redux/jobSlice'
import { JOB_API_END_POINT } from '@/utils/constant'
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import useApi from '@/hooks/useApi'

const useGetAllJobs = () => {
    const dispatch = useDispatch();
    const {searchedQuery} = useSelector(store=>store.job);
    const api = useApi();
    useEffect(()=>{
        const fetchAllJobs = async () => {
            try {
                const res = await api.get(`${JOB_API_END_POINT}/get`, { query: { keyword: searchedQuery } });
                if(res.data.success){
                    dispatch(setAllJobs(res.data.jobs));
                }
            } catch (error) {
                console.error(error);
            }
        }
        fetchAllJobs();
    },[api])
}

export default useGetAllJobs
