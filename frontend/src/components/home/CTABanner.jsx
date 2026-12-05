import React from "react";
import PropTypes from "prop-types";
import { ArrowRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "../ui/button";

/**
 * CTA banner: black rounded panel with heading, short description
 * and a yellow "Explore jobs" button. Reusable + responsive.
 */
const CTABanner = ({
  title = "Begin your new journey with us.",
  description = "Discover thousands of roles from top companies. Create your profile, apply in minutes, and take the next step in your career.",
  buttonLabel = "Explore jobs",
  to = "/jobs",
  onExplore,
  className = "",
}) => {
  const navigate = useNavigate();

  const handleExplore = () => {
    if (onExplore) onExplore();
    else navigate(to);
  };

  return (
    <section className={`mx-auto max-w-7xl px-4 py-10 sm:py-14 ${className}`}>
      <div className="relative overflow-hidden rounded-3xl bg-cta px-6 py-12 text-center shadow-xl sm:px-12 sm:py-16 lg:text-left rounded-r-none">
        {/* subtle purple accent glow (theme) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-primary/20 blur-3xl"
        />

        <div className="relative mx-auto flex  flex-col items-center gap-6 lg:mx-0 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div className="lg:flex-1">
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-accent ring-1 ring-white/10">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Your next chapter starts here
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-cta-foreground sm:text-4xl lg:text-5xl">
              {title}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-cta-foreground opacity-70 sm:text-base">
              {description}
            </p>
          </div>

          <Button
            onClick={handleExplore}
            size="lg"
            className="group h-12 w-full shrink-0 rounded-full bg-warning px-8 text-base font-semibold text-foreground shadow-lg shadow-yellow-400/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-warning hover:shadow-yellow-300/30 focus-visible:ring-warning sm:w-auto lg:mr-24"
          >
            {buttonLabel}
            <ArrowRight
              className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>
    </section>
  );
};

CTABanner.propTypes = {
  title: PropTypes.string,
  description: PropTypes.string,
  buttonLabel: PropTypes.string,
  to: PropTypes.string,
  onExplore: PropTypes.func,
  className: PropTypes.string,
};

export default CTABanner;
