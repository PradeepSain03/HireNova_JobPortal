import { setAllAdminJobs } from '@/redux/jobSlice'
import { JOB_API_END_POINT } from '@/utils/constant'
import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import useApi from '@/hooks/useApi'

const useGetAllAdminJobs = () => {
    const dispatch = useDispatch();
    const api = useApi();
    useEffect(()=>{
        const fetchAllAdminJobs = async () => {
            try {
                const res = await api.get(`${JOB_API_END_POINT}/getadminjobs`);
                if(res.data.success){
                    dispatch(setAllAdminJobs(res.data.jobs));
                }
            } catch (error) {
                console.error(error);
            }
        }
        fetchAllAdminJobs();
    },[api])
}

export default useGetAllAdminJobs
