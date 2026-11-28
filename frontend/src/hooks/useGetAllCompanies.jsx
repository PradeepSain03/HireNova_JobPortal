import { setCompanies, setAllCompanies } from "@/redux/companySlice";
import { COMPANY_API_END_POINT } from "@/utils/constant";
import axios from "axios";
import { useEffect } from "react";
import { useDispatch } from "react-redux";

const useGetAllCompanies = () => {
  const dispatch = useDispatch();
  console.log("useGetAllCompanies called");
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
       
            console.log("withCredentials is false");
          const res = await axios.get(`${COMPANY_API_END_POINT}/allCompanies`);
          console.log("called withoutCredentials");
          if (res.data.success) {
            dispatch(setAllCompanies(res.data.companies));
          }
        
       
          const res1 = await axios.get(`${COMPANY_API_END_POINT}/get`, {
            withCredentials: true,
          });
          console.log("called withCredentials");
          if (res1.data.success) {
            dispatch(setCompanies(res1.data.companies));
          }
        
      } catch (error) {
        console.log(error);
      }
    };
    fetchCompanies();
  }, []);
};

export default useGetAllCompanies;
