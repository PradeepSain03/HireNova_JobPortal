import React, { useEffect } from "react";
import Navbar from "./shared/Navbar";
import HeroSection from "./HeroSection";
import CategoryCarousel from "./CategoryCarousel";
import LatestJobs from "./LatestJobs";
import Footer from "./shared/Footer";
import useGetAllJobs from "@/hooks/useGetAllJobs";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import LatestCompany from "./LatestCompany";
import useGetAllCompanies from "@/hooks/useGetAllCompanies";
import expense from "../assets/heroBackground.jpg";

const Home = () => {
  useGetAllCompanies();
  useGetAllJobs();

  const { user } = useSelector((store) => store.auth);
  const navigate = useNavigate();
  useEffect(() => {
    if (user?.role === "recruiter") {
      navigate("/admin/companies");
    }
  }, []);
  return (
    <div>
      <div
        style={{
          backgroundImage: ` linear-gradient(   rgba(255, 255, 255, 0.91),  rgba(255, 255, 255, 0.84) ),url(${expense})`,
          minHeight: "calc(100vh - 50px)",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <Navbar />
        <HeroSection />
      </div>

      <CategoryCarousel />
      <LatestCompany />
      <LatestJobs />

      <Footer />
    </div>
  );
};

export default Home;
