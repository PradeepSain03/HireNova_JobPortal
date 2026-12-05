import { setSingleCompany } from '@/redux/companySlice'
import { COMPANY_API_END_POINT } from '@/utils/constant'
import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import useApi from '@/hooks/useApi'

const useGetCompanyById = (companyId) => {
    const dispatch = useDispatch();
    const api = useApi();
    useEffect(()=>{
        const fetchSingleCompany = async () => {
            try {
                const res = await api.get(`${COMPANY_API_END_POINT}/get/${companyId}`);
                if(res.data.success){
                    dispatch(setSingleCompany(res.data.company));
                }
            } catch (error) {
                console.error(error);
            }
        }
        fetchSingleCompany();
    },[companyId, dispatch, api])
}

export default useGetCompanyById
