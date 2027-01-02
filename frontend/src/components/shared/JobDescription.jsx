import { useEffect, useState } from "react";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Link, useNavigate, useParams } from "react-router-dom";
import useApi from "@/hooks/useApi";
import { APPLICATION_API_END_POINT, JOB_API_END_POINT } from "@/utils/constant";
import { setSingleJob } from "@/redux/jobSlice";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import PropTypes from "prop-types";
import { cn } from "@/lib/utils";
import { getProfileCompletion } from "@/utils/profileCompletion";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  Clock,
  ExternalLink,
  Gift,
  GraduationCap,
  Loader2,
  MapPin,
  MessageSquare,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

/* ------------------------------- helpers -------------------------------- */

const getScreeningQuestions = (jobData) =>
  Array.isArray(jobData?.screeningQuestions)
    ? jobData.screeningQuestions.filter(
        (item) => typeof item?.question === "string" && item.question.trim(),
      )
    : [];

const normalizeRequirements = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item || "").trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const getInitials = (name = "") => {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
  return initials || "C";
};

const getApplicantId = (application) => {
  const applicant = application?.applicant;
  return typeof applicant === "object" ? applicant?._id : applicant;
};

const hasApplicant = (applications, userId) => {
  if (!userId || !Array.isArray(applications)) return false;
  return applications.some(
    (application) =>
      String(getApplicantId(application) || "") === String(userId),
  );
};

const formatDate = (value) => {
  if (!value) return "Not specified";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not specified";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatSalary = (value) => {
  if (value === null || value === undefined || value === "")
    return "Not specified";
  const numericSalary = Number(value);
  if (!Number.isFinite(numericSalary)) return "Not specified";
  const salaryInLakh = +(numericSalary / 100000).toFixed(2);
  return `${salaryInLakh} LPA`;
};

const formatExperience = (value) => {
  if (value === null || value === undefined || value === "")
    return "Not specified";
  const numericExperience = Number(value);
  if (!Number.isFinite(numericExperience)) return "Not specified";
  return `${numericExperience} ${numericExperience === 1 ? "year" : "years"}`;
};

const safeWebsite = (value = "") => {
  const website = typeof value === "string" ? value.trim() : "";
  return /^https?:\/\//i.test(website) ? website : "";
};

const JobInformationItem = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-2">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary/10 text-primary">
      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
    </span>
    <div className="min-w-0">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-foreground">
        {value || "Not specified"}
      </p>
    </div>
  </div>
);

JobInformationItem.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
};

/* ------------------------------ component ------------------------------- */

const JobDescription = ({ employerView = false }) => {
  const { singleJob } = useSelector((store) => store.job);
  const { user } = useSelector((store) => store.auth);
  const [isApplied, setIsApplied] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [isApplyDialogOpen, setIsApplyDialogOpen] = useState(false);
  const [screeningAnswers, setScreeningAnswers] = useState([]);
  const [screeningErrors, setScreeningErrors] = useState([]);

  const params = useParams();
  const jobId = params.id;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const api = useApi();

  const handleBack = () => {
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1);
    else navigate(employerView ? "/employer/jobs" : "/jobs");
  };

  const profileCompletion = getProfileCompletion(user || {});
  const isProfileComplete = profileCompletion.isComplete;

  const submitApplication = async (answers = []) => {
    try {
      setIsApplying(true);
      const questions = getScreeningQuestions(singleJob);
      const screeningAnswersPayload = questions.map((question, index) => ({
        question: question.question,
        answer: String(answers[index] || "").trim(),
      }));
      const res = await api.post(`${APPLICATION_API_END_POINT}/apply/${jobId}`, {
        screeningAnswers: screeningAnswersPayload,
      });

      if (res.data.success) {
        setIsApplied(true);
        setIsApplyDialogOpen(false);
        const currentApplications = Array.isArray(singleJob?.applications)
          ? singleJob.applications
          : [];
        const updatedSingleJob = {
          ...singleJob,
          applications: [...currentApplications, { applicant: user?._id }],
        };
        dispatch(setSingleJob(updatedSingleJob));
        toast.success(res.data.message);
      }
    } catch (error) {
      toast.error(error.message || "Failed to apply");
    } finally {
      setIsApplying(false);
    }
  };

  const applyJobHandler = () => {
    if (isApplied || isApplying) return;

    if (!user) {
      toast.error("Please log in to apply for jobs.");
      navigate("/login");
      return;
    }

    if (!isProfileComplete) {
      toast.error("Please complete your profile before applying for jobs.");
      navigate("/profile");
      return;
    }

    const questions = getScreeningQuestions(singleJob);
    if (questions.length === 0) {
      submitApplication([]);
      return;
    }

    setScreeningAnswers(questions.map(() => ""));
    setScreeningErrors(questions.map(() => ""));
    setIsApplyDialogOpen(true);
  };

  const handleScreeningSubmit = (event) => {
    event.preventDefault();
    if (isApplying) return;

    const questions = getScreeningQuestions(singleJob);
    const errors = questions.map((question, index) => {
      const answer = String(screeningAnswers[index] || "").trim();
      if (question.required !== false && !answer) return "This question is required.";
      if (answer.length > 1000) return "Answer must be 1000 characters or fewer.";
      return "";
    });

    setScreeningErrors(errors);
    if (errors.some(Boolean)) {
      toast.error("Please answer all required screening questions.");
      return;
    }
    submitApplication(screeningAnswers);
  };

  useEffect(() => {
    let cancelled = false;

    const fetchSingleJob = async () => {
      try {
        setIsFetching(true);
        setFetchError("");
        dispatch(setSingleJob(null));

        const res = await api.get(`${JOB_API_END_POINT}/get/${jobId}`);
        if (cancelled) return;

        if (res.data.success) {
          const job = res.data.job || null;
          dispatch(setSingleJob(job));
          setIsApplied(hasApplicant(job?.applications, user?._id));
        } else {
          setFetchError(res.data.message || "Job not found.");
        }
      } catch (error) {
        if (cancelled) return;
        setFetchError(error.message || "Failed to load job.");
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    };

    fetchSingleJob();
    return () => {
      cancelled = true;
    };
  }, [jobId, dispatch, user?._id, api]);

  const job = singleJob;
  const requirements = normalizeRequirements(job?.requirements);
  const skills = normalizeRequirements(
    Array.isArray(job?.skills) && job.skills.length > 0 ? job.skills : job?.requirements,
  );
  const perks = normalizeRequirements(job?.perks);
  const candidatePreferences = normalizeRequirements(job?.candidatePreferences);
  const screeningQuestions = getScreeningQuestions(job);
  const opportunityType = job?.opportunityType || "Job";
  const isInternship = opportunityType === "Internship";
  const isFreelance = opportunityType === "Freelance";
  const isProjectBased = isInternship || isFreelance;
  const workMode = job?.workMode || "";
  const incentive = typeof job?.incentive === "string" ? job.incentive.trim() : "";
  const stipendNumber = Number(job?.stipend);
  const internshipDuration = Number(job?.internshipDuration);
  const internshipDurationLabel = Number.isFinite(internshipDuration) && internshipDuration > 0
    ? `${internshipDuration} ${internshipDuration === 1 ? "month" : "months"}`
    : "Not specified";
  const internshipStartLabel = isProjectBased
    ? (job?.internshipStartType === "Later" && (job?.internshipStartFrom || job?.internshipStartTo)
        ? `${formatDate(job?.internshipStartFrom)} – ${formatDate(job?.internshipStartTo)}`
        : "Immediately (within 30 days)")
    : "";
  const completionTimeNumber = Number(job?.completionTime);
  const completionTimeUnit = typeof job?.completionTimeUnit === "string" ? job.completionTimeUnit : "";
  const completionTimeLabel = Number.isFinite(completionTimeNumber) && completionTimeNumber > 0 && completionTimeUnit
    ? `${completionTimeNumber} ${completionTimeUnit.toLowerCase()}`
    : "Not specified";
  const budgetNumber = Number(job?.freelanceBudget);
  const budgetUnit = typeof job?.freelanceBudgetUnit === "string" ? job.freelanceBudgetUnit : "";
  const budgetUnitWord = budgetUnit === "Hour" ? "hour" : budgetUnit === "Day" ? "day" : budgetUnit === "Week" ? "week" : "";
  const freelanceBudgetLabel = Number.isFinite(budgetNumber) && budgetNumber > 0 && budgetUnitWord
    ? `₹${Math.round(budgetNumber).toLocaleString("en-IN")} / ${budgetUnitWord}`
    : "Not specified";
  const freelanceCategory = typeof job?.freelanceCategory === "string" ? job.freelanceCategory.trim() : "";
  const scopeOfWork = typeof job?.scopeOfWork === "string" ? job.scopeOfWork.trim() : "";
  const salaryLabel = isInternship
    ? (job?.stipendType === "Paid" && Number.isFinite(stipendNumber) && stipendNumber > 0
        ? `₹${Math.round(stipendNumber).toLocaleString("en-IN")} / month`
        : "Unpaid")
    : formatSalary(job?.salary);
  const primaryDescription = isInternship
    ? (job?.responsibilities || job?.description)
    : isFreelance
      ? (scopeOfWork || job?.description)
      : job?.description;
  const descriptionHeading = isInternship
    ? "Intern's Responsibilities"
    : isFreelance
      ? "Scope of Work"
      : "Job Description";
  const company = job?.company || {};
  const companyName = company?.name || "Company";
  const jobTitle = job?.title || "Job opportunity";
  const jobType = job?.jobType || "Not specified";
  const location = job?.location || company?.location || "";
  const experience = formatExperience(job?.experienceLevel);
  const salary = salaryLabel;
  const safeCompanyWebsite = safeWebsite(company?.website);
  const mapLocation = location || company?.location || "";
  const mapsUrl = mapLocation
    ? `https://www.google.com/maps?q=${encodeURIComponent(mapLocation)}&output=embed`
    : "";

  const workProfile = job?.title || job?.jobType || "Not specified";

  if (isFetching && !job) {
    return (
      <div
        className="mx-auto flex min-h-[55vh] max-w-7xl items-center justify-center px-4"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-8 py-7 text-center shadow-sm">
          <span
            className="h-8 w-8 animate-spin rounded-full border-4 border-primary/20 border-t-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-muted-foreground">
            Loading job details…
          </p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-foreground">
            {fetchError || "Job not found"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The requested job couldn’t be loaded.
          </p>
          <Link
            to={employerView ? "/employer/jobs" : "/jobs"}
            className="mt-5 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {employerView ? "Back to jobs" : "Browse jobs"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <article className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleBack}
          className="rounded-full border-border bg-card px-4 hover:!bg-muted hover:!text-foreground"
          aria-label="Go back"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Button>
      </div>

      <div className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8 sm:mt-10 md:mt-14">
        {/* Summary card */}
        <section
          className="relative z-10 -mt-10 rounded-2xl border border-border bg-card p-2 shadow-lg shadow-primary/5 sm:p-6"
          aria-label="Job summary"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <Avatar className="h-14 w-14 shrink-0 rounded-xl border border-border bg-primary/5">
                <AvatarImage
                  src={company?.logo}
                  alt={`${companyName} logo`}
                  className="object-cover"
                />
                <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
                  {getInitials(companyName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h2 className="mt-1 truncate text-lg font-bold text-foreground sm:text-xl">
                  {jobTitle}
                </h2>
                <p className="truncate text-sm font-medium text-muted-foreground">
                  {companyName}
                </p>
                
                 {safeCompanyWebsite ? (
                  <a
                    href={safeCompanyWebsite}
                    target="_blank"
                    rel="noreferrer noopener"
                    className=" inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    Company website{" "}
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Badge
                    variant="outline"
                    className="rounded-full border-primary/30 bg-primary/10 text-primary"
                  >
                    {opportunityType}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="rounded-full border-border bg-muted/50 text-foreground"
                  >
                    {jobType}
                  </Badge>
                  {workMode ? (
                    <Badge
                      variant="outline"
                      className="rounded-full border-border bg-background text-muted-foreground"
                    >
                      {workMode}
                    </Badge>
                  ) : null}
                  {location ? (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      {location}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>

            {employerView ? (
              <Button
                asChild
                className="h-11 shrink-0 rounded-xl px-6 font-semibold"
              >
                <Link to={`/employer/jobs/${job?._id || jobId}/applicants`}>
                  <Users className="mr-2 h-4 w-4" aria-hidden="true" />
                  View Applicants
                </Link>
              </Button>
            ) : (
              <Button
                type="button"
                onClick={isApplied ? undefined : applyJobHandler}
                disabled={isApplied || isApplying || Boolean(user && !isProfileComplete)}
                title={
                  user && !isProfileComplete
                    ? `Complete your profile (${profileCompletion.percentage}%) before applying.`
                    : undefined
                }
                className={cn(
                  "h-11 shrink-0 rounded-xl px-6 font-semibold",
                  isApplied
                    ? "bg-muted text-muted-foreground hover:!bg-muted hover:!text-muted-foreground"
                    : "bg-primary text-primary-foreground hover:!bg-primary/90 hover:!text-primary-foreground",
                )}
              >
                {isApplied ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : null}
                {isApplied
                  ? "Already Applied"
                  : isApplying
                    ? "Applying…"
                    : "Apply Now"}
              </Button>
            )}
          </div>
        </section>

        {fetchError && (
          <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {fetchError}
          </p>
        )}

        <div className="grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
          {/* Main content */}
          <div className="min-w-0 space-y-6 rounded-2xl border border-border bg-card p-2 shadow-sm sm:p-7">
            <section aria-labelledby="job-description-title">
              <div className="mb-5 flex items-center gap-3 border-b border-border pb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Building2 className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h2
                  id="job-description-title"
                  className="text-xl font-bold text-foreground"
                >
                  {descriptionHeading}
                </h2>
              </div>
              {primaryDescription ? (
                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground sm:text-base">
                  {primaryDescription}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {isInternship
                    ? "No responsibilities were listed for this internship."
                    : isFreelance
                      ? "No scope of work was provided."
                      : "No job description was provided."}
                </p>
              )}
            </section>

            {!isProjectBased ? (
              <>
                <section aria-labelledby="responsibilities-title">
              <div className="mb-5 flex items-center gap-3 border-b border-border pb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h2
                  id="responsibilities-title"
                  className="text-xl font-bold text-foreground"
                >
                  Responsibilities
                </h2>
              </div>
              {requirements.length ? (
                <ul className="space-y-3">
                  {requirements.map((item, index) => (
                    <li
                      key={`${item}-${index}`}
                      className="flex items-start gap-3 text-sm leading-6 text-muted-foreground"
                    >
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No specific responsibilities were listed.
                </p>
              )}
            </section>

            <section aria-labelledby="qualification-title">
              <div className="mb-5 flex items-center gap-3 border-b border-border pb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h2
                  id="qualification-title"
                  className="text-xl font-bold text-foreground"
                >
                  Qualification
                </h2>
              </div>
              {requirements.length ? (
                <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground sm:text-base">
                  {requirements.join(", ")}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No qualification information was provided.
                </p>
              )}
            </section>
              </>
            ) : null}
            <section aria-labelledby="background-skills-title">
              <div className="mb-5 flex items-center gap-3 border-b border-border pb-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h2
                  id="background-skills-title"
                  className="text-xl font-bold text-foreground"
                >
                  {isInternship
                    ? "Internship Skills & Details"
                    : isFreelance
                      ? "Freelance Project Skills & Details"
                      : "Background, Skills & Experience"}
                </h2>
              </div>
              <div className="space-y-4">
                {isInternship ? (
                  <>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Internship duration
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {internshipDurationLabel}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Start date
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {internshipStartLabel}
                      </p>
                    </div>
                  </>
                ) : isFreelance ? (
                  <>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Freelance job category
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {freelanceCategory || "Not specified"}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Job completion time
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {completionTimeLabel}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Job start date
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {internshipStartLabel}
                      </p>
                    </div>
                  </>
                ) : (
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Experience required
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      {experience}
                    </p>
                  </div>
                )}
                {skills.length ? (
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {isProjectBased ? "Skills required" : "Skills & requirements"}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {skills.map((item, index) => (
                        <Badge
                          key={`${item}-${index}`}
                          variant="outline"
                          className="rounded-full bg-muted/50 text-foreground"
                        >
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}
                {candidatePreferences.length ? (
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      Candidate preferences
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {candidatePreferences.map((item, index) => (
                        <Badge
                          key={`${item}-${index}`}
                          variant="outline"
                          className="rounded-full border-primary/20 bg-primary/5 text-foreground"
                        >
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    Work profile
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {workProfile}
                  </p>
                </div>
              </div>
            </section>

            {perks.length > 0 || incentive ? (
              <section aria-labelledby="perks-title">
                <div className="mb-5 flex items-center gap-3 border-b border-border pb-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Gift className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <h2
                    id="perks-title"
                    className="text-xl font-bold text-foreground"
                  >
                    {isInternship ? "Stipend, Perks & Benefits" : "Salary, Perks & Benefits"}
                  </h2>
                </div>
                <div className="space-y-4">
                  {incentive ? (
                    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                        Incentive
                      </p>
                      <p className="mt-1 text-sm leading-6 text-foreground">
                        {incentive}
                      </p>
                    </div>
                  ) : null}
                  {perks.length ? (
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">
                        Perks &amp; benefits
                      </h3>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {perks.map((perk, index) => (
                          <div
                            key={`${perk}-${index}`}
                            className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <span className="min-w-0 break-words">{perk}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {screeningQuestions.length ? (
              <section aria-labelledby="screening-questions-title">
                <div className="mb-5 flex items-center gap-3 border-b border-border pb-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <h2
                    id="screening-questions-title"
                    className="text-xl font-bold text-foreground"
                  >
                    Screening Questions
                  </h2>
                </div>
                <p className="mb-3 text-sm text-muted-foreground">
                  You&apos;ll answer these quick questions when you apply.
                </p>
                <ol className="space-y-2.5">
                  {screeningQuestions.map((item, index) => (
                    <li
                      key={`${item.question}-${index}`}
                      className="flex items-start gap-3 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 break-words leading-6">
                        {item.question}
                        {item.required === false ? (
                          <span className="ml-2 text-xs text-muted-foreground">
                            (optional)
                          </span>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
          </div>

          {/* Right sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24">
            <section
              className="rounded-2xl border border-border bg-card p-5 shadow-sm"
              aria-labelledby="job-information-title"
            >
              <h2
                id="job-information-title"
                className="mb-4 text-lg font-bold text-foreground"
              >
                Job Information
              </h2>
              <div className="space-y-3">
                {isInternship ? (
                  <JobInformationItem
                    icon={Banknote}
                    label="Stipend"
                    value={salary}
                  />
                ) : null}
                {isFreelance ? (
                  <JobInformationItem
                    icon={Banknote}
                    label="Budget"
                    value={freelanceBudgetLabel}
                  />
                ) : null}
                {!isProjectBased ? (
                  <JobInformationItem
                    icon={Banknote}
                    label="Salary"
                    value={salary}
                  />
                ) : null}
                {incentive ? (
                  <JobInformationItem
                    icon={Gift}
                    label="Incentive"
                    value={incentive}
                  />
                ) : null}
                {isInternship ? (
                  <>
                    <JobInformationItem
                      icon={CalendarDays}
                      label="Duration"
                      value={internshipDurationLabel}
                    />
                    <JobInformationItem
                      icon={CalendarDays}
                      label="Start date"
                      value={internshipStartLabel}
                    />
                  </>
                ) : null}
                {isFreelance ? (
                  <>
                    <JobInformationItem
                      icon={BadgeCheck}
                      label="Category"
                      value={freelanceCategory || "Not specified"}
                    />
                    <JobInformationItem
                      icon={Clock}
                      label="Completion time"
                      value={completionTimeLabel}
                    />
                    <JobInformationItem
                      icon={CalendarDays}
                      label="Start date"
                      value={internshipStartLabel}
                    />
                  </>
                ) : null}
                {workMode ? (
                  <JobInformationItem
                    icon={Briefcase}
                    label="Work mode"
                    value={workMode}
                  />
                ) : null}
                {opportunityType ? (
                  <JobInformationItem
                    icon={BadgeCheck}
                    label="Opportunity type"
                    value={opportunityType}
                  />
                ) : null}
                {!isProjectBased ? (
                  <JobInformationItem
                    icon={Clock}
                    label="Experience"
                    value={experience}
                  />
                ) : null}
                <JobInformationItem
                  icon={Users}
                  label="Openings"
                  value={job?.position ?? "Not specified"}
                />
                <JobInformationItem
                  icon={CalendarDays}
                  label="Posted date"
                  value={formatDate(job?.createdAt)}
                />
              </div>
            </section>

            <section
              className="rounded-2xl border border-border bg-card p-5 shadow-sm"
              aria-labelledby="job-location-title"
            >
              <h2
                id="job-location-title"
                className="mb-3 text-lg font-bold text-foreground"
              >
                Job Location
              </h2>
              {mapLocation ? (
                <>
                  <p className="mb-4 flex items-start gap-2 text-sm leading-5 text-muted-foreground">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {mapLocation}
                  </p>
                  <iframe
                    title={`Map showing ${mapLocation}`}
                    src={mapsUrl}
                    className="h-56 w-full rounded-xl border border-border"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </>
              ) : (
                <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
                  No location was provided.
                </p>
              )}
            </section>

         
          </aside>
        </div>
      </div>

      <Dialog
        open={isApplyDialogOpen}
        onOpenChange={(open) => {
          if (!isApplying) setIsApplyDialogOpen(open);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Screening questions</DialogTitle>
            <DialogDescription>
              Answer these quick questions from {companyName} before submitting your application.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleScreeningSubmit} className="space-y-4">
            {screeningQuestions.map((item, index) => (
              <div key={`${item.question}-${index}`} className="space-y-1.5">
                <label
                  htmlFor={`screening-answer-${index}`}
                  className="block text-sm font-medium leading-6 text-foreground"
                >
                  {index + 1}. {item.question}
                  {item.required !== false ? (
                    <span className="ml-1 text-accent" aria-hidden="true">*</span>
                  ) : (
                    <span className="ml-1 text-xs font-normal text-muted-foreground">(optional)</span>
                  )}
                </label>
                <textarea
                  id={`screening-answer-${index}`}
                  rows={2}
                  maxLength={1000}
                  value={screeningAnswers[index] || ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    setScreeningAnswers((current) =>
                      current.map((answer, answerIndex) =>
                        answerIndex === index ? value : answer,
                      ),
                    );
                    setScreeningErrors((current) =>
                      current.map((error, errorIndex) =>
                        errorIndex === index ? "" : error,
                      ),
                    );
                  }}
                  placeholder="Type your answer…"
                  className={cn(
                    "w-full resize-y rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    screeningErrors[index] ? "border-destructive" : "border-input",
                  )}
                />
                {screeningErrors[index] ? (
                  <p className="text-xs font-medium text-destructive">
                    {screeningErrors[index]}
                  </p>
                ) : null}
              </div>
            ))}
            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsApplyDialogOpen(false)}
                disabled={isApplying}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isApplying}
                className="hover:!bg-primary/90"
              >
                {isApplying ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                {isApplying ? "Submitting…" : "Submit application"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </article>
  );
};

JobDescription.propTypes = {
  employerView: PropTypes.bool,
};

export default JobDescription;
