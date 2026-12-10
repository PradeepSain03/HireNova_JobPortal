import { setAllAppliedJobs } from "@/redux/jobSlice";
import { APPLICATION_API_END_POINT } from "@/utils/constant";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import useApi from "@/hooks/useApi";

const useGetAppliedJobs = () => {
    const dispatch = useDispatch();
    const api = useApi();
    const { user } = useSelector(store => store.auth);

    useEffect(()=>{
        if (!user) return;

        const fetchAppliedJobs = async () => {
            try {
                const res = await api.get(`${APPLICATION_API_END_POINT}/get`);
                if(res.data.success){
                    dispatch(setAllAppliedJobs(res.data.application));
                }
            } catch (error) {
                console.error(error);
            }
        }
        fetchAppliedJobs();
    },[api,user,dispatch])
};
export default useGetAppliedJobs;
