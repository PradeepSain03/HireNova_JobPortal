import React, { useEffect } from "react";
import Navbar from "./shared/Navbar";
import HeroSection from "./HeroSection";
import CategoryCarousel from "./CategoryCarousel";
import LatestJobs from "./LatestJobs";
import FooterSection from "./FooterSection";
import Testimonials from "./Testimonials";
import CTABanner from "./CTABanner";
import useGetAllJobs from "@/hooks/useGetAllJobs";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import LatestCompany from "./LatestCompany";
import useGetAllCompanies from "@/hooks/useGetAllCompanies";
import expense from "../assets/heroBackground.jpg";
import flight from "../assets/flight.png";
import Heading from "./ui/heading";
import StepCard from "./StepCard";
import { Briefcase, Search, Upload, UserPlus } from "lucide-react";

const hiredSteps = [
  {
    title: "Create Account",
    description:
      "Create your account in seconds and start building your job profile.",
    icon: UserPlus,
    className: "lg:-translate-y-3",
  },
  {
    title: "Search Job",
    description:
      "Browse roles that match your skills, preferences, and experience.",
    icon: Search,
    className: "lg:translate-y-3",
  },
  {
    title: "Upload CV",
    description:
      "Upload your CV so recruiters can discover your qualifications.",
    icon: Upload,
    className: "lg:-translate-y-3",
  },
  {
    title: "Get Job",
    description:
      "Apply confidently and get hired for your next opportunity.",
    icon: Briefcase,
    className: "lg:translate-y-3",
  },
];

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
      <Heading
        text="Get Hired in"
        subText="4 Quick Easy Steps"
        className="text-center mt-20"
        subTextClassname="pl-2 text-[#6A38C2]"
        smallText="The quickest and most effective way to get hired by the top firm working in your  career interest area."
      />

      <section
        className="   bg-cover  bg-no-repeat   sm:p-5"
        style={{ backgroundImage: `url(${flight})` , minHeight: "40vh" }}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ml-20 mr-20 mt-16">
          {hiredSteps.map((step) => (
            <StepCard key={step.title} {...step} />
          ))}
        </div>
      </section>

      <LatestCompany />
      <LatestJobs />

      <Testimonials />
      <CTABanner />

      <FooterSection />
    </div>
  );
};

export default Home;
