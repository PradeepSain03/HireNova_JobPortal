import { setCompanies, setAllCompanies } from "@/redux/companySlice";
import { COMPANY_API_END_POINT } from "@/utils/constant";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import useApi from "@/hooks/useApi";

const useGetAllCompanies = () => {
  const dispatch = useDispatch();
  const api = useApi();
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const res = await api.get(`${COMPANY_API_END_POINT}/allCompanies`);
        if (res.data.success) {
          dispatch(setAllCompanies(res.data.companies));
        }

        const res1 = await api.get(`${COMPANY_API_END_POINT}/get`);
        if (res1.data.success) {
          dispatch(setCompanies(res1.data.companies));
        }
      } catch (error) {
        console.error(error);
      }
    };
    fetchCompanies();
  }, [api, dispatch]);
};

export default useGetAllCompanies;
