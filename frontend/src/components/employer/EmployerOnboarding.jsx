import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ImagePlus,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import SearchSelect from "../shared/SearchSelect";
import useApi from "@/hooks/useApi";
import { COMPANY_API_END_POINT } from "@/utils/constant";
import { setUser } from "@/redux/authSlice";
import { useEmployerWorkspace } from "@/context/EmployerWorkspaceContext";
import {
  DESIGNATION_OPTIONS,
  EMPLOYEE_COUNT_OPTIONS,
  INDUSTRY_OPTIONS,
  MAX_DESCRIPTION_WORDS,
  MAX_INDUSTRIES,
  countWords,
  isValidEmail,
  isValidPhone,
  isValidWebsite,
} from "@/utils/employerOnboarding";
import { cn } from "@/lib/utils";

const steps = [
  { id: 1, label: "Your details", caption: "Who is hiring" },
  { id: 2, label: "Organization", caption: "Your company" },
];

const EmployerOnboarding = ({ onCompleted }) => {
  const { user } = useSelector((store) => store.auth);
  const dispatch = useDispatch();
  const api = useApi();
  const { refresh } = useEmployerWorkspace();

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [logoError, setLogoError] = useState("");
  const fileInputRef = useRef(null);

  const [details, setDetails] = useState({
    fullname: user?.fullname || "",
    email: user?.email || "",
    phoneNumber: String(user?.phoneNumber || "")
      .replace(/\D/g, "")
      .slice(0, 10),
    designation: user?.profile?.designation || "",
  });

  const [org, setOrg] = useState({
    name: "",
    website: "",
    description: "",
    location: "",
    industry: [],
    employeeCount: "",
  });

  const [logo, setLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  useEffect(
    () => () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    },
    [logoPreview],
  );

  const descriptionWords = countWords(org.description);

  const detailsValid = Boolean(
    details.fullname.trim() &&
    isValidEmail(details.email) &&
    isValidPhone(details.phoneNumber) &&
    details.designation,
  );

  const orgValid = Boolean(
    org.name.trim() &&
    isValidWebsite(org.website) &&
    org.description.trim() &&
    descriptionWords > 0 &&
    descriptionWords <= MAX_DESCRIPTION_WORDS &&
    org.location.trim() &&
    org.industry.length > 0 &&
    org.industry.length <= MAX_INDUSTRIES &&
    org.employeeCount,
  );

  const canSubmit = orgValid && Boolean(logo) && detailsValid;

  const stepsDone = useMemo(() => (step === 2 ? 1 : 0), [step]);

  // Keep the top of the card in view when moving between steps.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const changeDetails = (event) => {
    const { name, value } = event.target;
    setDetails((prev) => ({
      ...prev,
      [name]:
        name === "phoneNumber" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));
  };

  const changeOrg = (event) => {
    const { name, value } = event.target;
    setOrg((prev) => ({ ...prev, [name]: value }));
  };

  const changeLogo = (event) => {
    const file = event.target.files?.[0] || null;
    setLogoError("");

    if (!file) {
      setLogo(null);
      setLogoPreview("");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setLogoError("Upload an image file (PNG, JPG, SVG…).");
      setLogo(null);
      setLogoPreview("");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoError("Logo must be 5 MB or smaller.");
      setLogo(null);
      setLogoPreview("");
      return;
    }

    setLogo(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const submitHandler = async (event) => {
    event.preventDefault();
    if (!detailsValid) {
      setStep(1);
      return;
    }
    if (!canSubmit) return;

    const formData = new FormData();
    formData.append("fullname", details.fullname.trim());
    formData.append("email", details.email.trim());
    formData.append("phoneNumber", details.phoneNumber);
    formData.append("designation", details.designation);
    formData.append("name", org.name.trim());
    formData.append("website", org.website.trim());
    formData.append("description", org.description.trim());
    formData.append("location", org.location.trim());
    formData.append("industry", JSON.stringify(org.industry));
    formData.append("employeeCount", org.employeeCount);
    if (logo) formData.append("file", logo);

    try {
      setSaving(true);
      const res = await api.post(`${COMPANY_API_END_POINT}/setup`, formData);
      if (!res.data?.success)
        throw new Error(
          res.data?.message || "Unable to save organization profile.",
        );

      if (res.data.user) dispatch(setUser(res.data.user));
      await refresh();
      toast.success(res.data.message || "Organization profile saved.");
      onCompleted?.();
    } catch (error) {
      toast.error(error.message || "Unable to save organization profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-2xl">
      <div className="rounded-3xl border border-border/70 bg-card shadow-xl shadow-primary/5 ring-1 ring-black/[0.03] dark:ring-white/[0.06]">
        <div className="overflow-hidden rounded-t-3xl">
          <div
            className="h-1.5 w-full bg-primary/10"
            role="presentation"
            aria-hidden="true"
          >
            <div
              className="h-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: step === 1 ? "50%" : "100%" }}
            />
          </div>

          <div className="border-b border-border/70 bg-gradient-to-br from-primary/[0.08] via-transparent to-transparent px-6 pb-6 pt-7 sm:px-9">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Employer setup
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-[28px] sm:leading-9">
              {step === 1
                ? "Tell us about yourself"
                : "Tell us about your organization"}
            </h1>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              {step === 1
                ? "Two quick steps to unlock your employer workspace."
                : "This profile is shown on every job you post."}
            </p>

            <ol
              className="mt-6 flex items-center gap-3"
              aria-label="Onboarding progress"
            >
              {steps.map((item, index) => {
                const active = step === item.id;
                const done =
                  item.id <= stepsDone || (item.id === 1 && step === 2);
                return (
                  <li
                    key={item.id}
                    className="flex min-w-0 flex-1 items-center gap-2.5"
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-semibold transition-colors",
                        active &&
                          "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/30",
                        !active &&
                          done &&
                          "border-primary/40 bg-primary/10 text-primary",
                        !active &&
                          !done &&
                          "border-border bg-muted/60 text-muted-foreground",
                      )}
                      aria-current={active ? "step" : undefined}
                    >
                      {done && !active ? (
                        <Check className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        item.id
                      )}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          "block truncate text-sm font-semibold",
                          active ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {item.label}
                      </span>
                      <span className="hidden text-[11px] text-muted-foreground sm:block">
                        {item.caption}
                      </span>
                    </span>
                    {index === 0 ? (
                      <span
                        className="ml-1 hidden h-px flex-1 bg-border sm:block"
                        aria-hidden="true"
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {step === 1 ? (
          <div className="px-6 py-6 sm:px-9 sm:py-7">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="onboarding-fullname">
                  Full name{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="onboarding-fullname"
                  name="fullname"
                  value={details.fullname}
                  onChange={changeDetails}
                  placeholder="Alex Morgan"
                  className="mt-1.5"
                  autoComplete="name"
                  required
                />
              </div>

              <div>
                <Label htmlFor="onboarding-email">
                  Email{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="onboarding-email"
                  name="email"
                  type="email"
                  value={details.email}
                  onChange={changeDetails}
                  placeholder="recruiter@company.com"
                  className="mt-1.5"
                  autoComplete="email"
                  required
                />
                {details.email && !isValidEmail(details.email) ? (
                  <p className="mt-1.5 text-xs text-destructive">
                    Enter a valid email address.
                  </p>
                ) : null}
              </div>

              <SearchSelect
                id="onboarding-designation"
                label="Designation"
                placeholder="Search your designation"
                options={DESIGNATION_OPTIONS}
                value={details.designation}
                onChange={(value) =>
                  setDetails((prev) => ({ ...prev, designation: value }))
                }
                hint="Pick one designation from the list."
                required
              />

              <div>
                <Label htmlFor="onboarding-phone">
                  Mobile number{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="onboarding-phone"
                  name="phoneNumber"
                  type="tel"
                  inputMode="numeric"
                  value={details.phoneNumber}
                  onChange={changeDetails}
                  placeholder="9876543210"
                  className="mt-1.5"
                  maxLength={10}
                  autoComplete="tel-national"
                  required
                />
                {details.phoneNumber && !isValidPhone(details.phoneNumber) ? (
                  <p className="mt-1.5 text-xs text-destructive">
                    Enter a 10-digit mobile number.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Step 1 of 2 · All fields are required
              </p>
              <Button
                type="button"
                onClick={() => setStep(2)}
                disabled={!detailsValid}
                className="w-full gap-2 sm:w-auto"
              >
                Continue
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submitHandler} className="px-6 py-6 sm:px-9 sm:py-7">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="onboarding-org-name">
                  Organization name{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="onboarding-org-name"
                  name="name"
                  value={org.name}
                  onChange={changeOrg}
                  placeholder="Acme Technologies"
                  className="mt-1.5"
                  required
                />
              </div>

              <div>
                <Label htmlFor="onboarding-org-website">
                  Organization website{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="onboarding-org-website"
                  name="website"
                  value={org.website}
                  onChange={changeOrg}
                  placeholder="https://acme.com"
                  className="mt-1.5"
                  required
                />
                {org.website && !isValidWebsite(org.website) ? (
                  <p className="mt-1.5 text-xs text-destructive">
                    Enter a valid website, e.g. acme.com
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="onboarding-org-description">
                    Organization description{" "}
                    <span className="text-accent" aria-hidden="true">
                      *
                    </span>
                  </Label>
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      descriptionWords > MAX_DESCRIPTION_WORDS
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {descriptionWords}/{MAX_DESCRIPTION_WORDS} words
                  </span>
                </div>
                <textarea
                  id="onboarding-org-description"
                  name="description"
                  value={org.description}
                  onChange={changeOrg}
                  rows={5}
                  placeholder="What does your organization do, who do you hire, and why should candidates join?"
                  className="mt-1.5 w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  required
                />
                {descriptionWords > MAX_DESCRIPTION_WORDS ? (
                  <p className="mt-1.5 text-xs text-destructive">
                    Keep the description within {MAX_DESCRIPTION_WORDS} words.
                  </p>
                ) : null}
              </div>

              <div>
                <Label htmlFor="onboarding-org-city">
                  Organization city{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="onboarding-org-city"
                  name="location"
                  value={org.location}
                  onChange={changeOrg}
                  placeholder="Bengaluru"
                  className="mt-1.5"
                  required
                />
              </div>

              <SearchSelect
                id="onboarding-industry"
                label="Industry"
                placeholder="Search industries"
                options={INDUSTRY_OPTIONS}
                value={org.industry}
                onChange={(value) =>
                  setOrg((prev) => ({ ...prev, industry: value }))
                }
                multiple
                max={MAX_INDUSTRIES}
                hint={`Pick up to ${MAX_INDUSTRIES} industries.`}
                required
              />

              <div className="sm:col-span-2">
                <Label>
                  Number of employees{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <div
                  className="mt-2 flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label="Number of employees"
                >
                  {EMPLOYEE_COUNT_OPTIONS.map((option) => {
                    const active = org.employeeCount === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() =>
                          setOrg((prev) => ({ ...prev, employeeCount: option }))
                        }
                        className={cn(
                          "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                            : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-primary",
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="onboarding-logo">
                  Organization logo{" "}
                  <span className="text-accent" aria-hidden="true">
                    *
                  </span>
                </Label>
                <div className="mt-1.5 flex flex-col gap-3 rounded-2xl border border-dashed border-border bg-muted/30 p-4 transition-colors hover:border-primary/40 sm:flex-row sm:items-center">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-card">
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="Selected organization logo"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Building2
                        className="h-7 w-7 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Input
                      id="onboarding-logo"
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={changeLogo}
                      className="cursor-pointer file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary"
                    />
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {logo ? logo.name : "PNG, JPG or SVG · up to 5 MB"}
                    </p>
                    {logoError ? (
                      <p className="mt-1 text-xs text-destructive">
                        {logoError}
                      </p>
                    ) : null}
                  </div>
                  <ImagePlus
                    className="hidden h-5 w-5 shrink-0 text-muted-foreground sm:block"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                disabled={saving}
                className="w-full gap-2 sm:w-auto"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </Button>
              <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                <Button
                  type="submit"
                  disabled={!canSubmit || saving}
                  className="w-full gap-2 sm:w-auto"
                >
                  {saving ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  {saving ? "Saving…" : "Submit organization"}
                  {!saving ? (
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                </Button>
                {!canSubmit ? (
                  <p className="text-[11px] text-muted-foreground">
                    Fill every field to enable submit.
                  </p>
                ) : null}
              </div>
            </div>
          </form>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        You can update these details later from your employer profile.
      </p>
    </div>
  );
};

EmployerOnboarding.propTypes = {
  onCompleted: PropTypes.func,
};

export default EmployerOnboarding;
