import { useState } from "react";
import {
  BadgeCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  Quote,
  Target,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import PropTypes from "prop-types";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import Heading from "../ui/heading";

const impactStats = [
  { value: "1.5M+", label: "Impressions", icon: Eye },
  { value: "100K+", label: "Applications", icon: FileText },
  { value: "500+", label: "Candidates Shortlisted", icon: UserCheck },
  { value: "200+", label: "Successful Hires", icon: BadgeCheck },
];

const successStories = [
  {
    id: "northstar-technologies",
    companyName: "Northstar Technologies",
    companyLogo:
      "https://api.dicebear.com/9.x/initials/svg?seed=Northstar%20Technologies&backgroundColor=6a38c2&color=ffffff",
    challenge:
      "Northstar was hiring across engineering, sales, and customer success, but limited recruiting capacity slowed every hiring manager. Manual candidate sourcing and shortlisting made it difficult to reach enough qualified applicants.",
    quote:
      "HireNova helped us reach qualified candidates faster, improve applicant quality, and fill critical roles without expanding our recruiting team. Our hiring managers now spend time interviewing people who actually fit the role.",
    managerImage: "https://i.pravatar.cc/96?img=32",
    managerName: "Priya Sharma",
    managerDesignation: "VP, Talent Acquisition",
  },
  {
    id: "meridian-labs",
    companyName: "Meridian Labs",
    companyLogo:
      "https://api.dicebear.com/9.x/initials/svg?seed=Meridian%20Labs&backgroundColor=4f46e5&color=ffffff",
    challenge:
      "Meridian Labs needed to scale engineering hiring while maintaining a consistent interview experience. Existing job boards produced high application volume but too few candidates with relevant product and technical experience.",
    quote:
      "The quality of applicants improved noticeably. Our team can review a focused shortlist and move strong candidates into interviews without spending days filtering irrelevant profiles.",
    managerImage: "https://i.pravatar.cc/96?img=15",
    managerName: "Aarav Mehta",
    managerDesignation: "Head of People",
  },
  {
    id: "summit-retail-group",
    companyName: "Summit Retail Group",
    companyLogo:
      "https://api.dicebear.com/9.x/initials/svg?seed=Summit%20Retail%20Group&backgroundColor=7c3aed&color=ffffff",
    challenge:
      "Summit Retail Group was opening roles in store leadership, operations, and customer service across multiple locations. Recruiters needed a faster way to reach local talent and compare applicants consistently.",
    quote:
      "We shortened our hiring cycles and improved regional hiring visibility. Managers can quickly identify suitable candidates and bring them forward with confidence.",
    managerImage: "https://i.pravatar.cc/96?img=45",
    managerName: "Elena Torres",
    managerDesignation: "Director of Human Resources",
  },
  {
    id: "bluepeak-financial",
    companyName: "BluePeak Financial",
    companyLogo:
      "https://api.dicebear.com/9.x/initials/svg?seed=BluePeak%20Financial&backgroundColor=3730a3&color=ffffff",
    challenge:
      "BluePeak Financial required careful, high-volume hiring for analysts, compliance, and customer service roles. Its recruiting team wanted better candidate discovery without increasing administrative workload.",
    quote:
      "HireNova gives us a clearer pipeline and stronger candidate engagement. We can focus on evaluating talent instead of repeatedly rebuilding candidate lists.",
    managerImage: "https://i.pravatar.cc/96?img=53",
    managerName: "Rohan Gupta",
    managerDesignation: "Chief People Officer",
  },
];

const ImpactStat = ({ value, label, icon: Icon }) => (
  <div className="group rounded-2xl border border-border bg-gradient-to-br from-primary/5 via-card to-info/5 p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md motion-reduce:hover:translate-y-0 dark:from-primary/10 dark:to-info/10">
    <div className="mb-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon
          className="h-4 w-4 transition-transform duration-300 group-hover:scale-110 motion-reduce:group-hover:scale-100"
          aria-hidden="true"
        />
      </span>
    </div>
    <p className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
      {value}
    </p>
    <p className="mt-1 text-xs font-medium leading-5 text-muted-foreground sm:text-sm">
      {label}
    </p>
  </div>
);

ImpactStat.propTypes = {
  value: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  icon: PropTypes.elementType.isRequired,
};

const CustomerStoryCard = ({ story }) => (
  <article className="rounded-2xl border border-border bg-card p-5 shadow-lg shadow-primary/5 transition-all duration-300 hover:shadow-xl sm:p-8 lg:p-10">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary">
        <BadgeCheck className="h-4 w-4" aria-hidden="true" />
        Success Story
      </span>

      <div className="flex min-w-0 items-center gap-3 sm:justify-end">
        <Avatar className="h-11 w-11 shrink-0 rounded-xl border border-border bg-primary/5">
          <AvatarImage
            src={story.companyLogo}
            alt={`${story.companyName} logo`}
            className="object-contain"
          />
          <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>
        <p className="truncate text-sm font-semibold text-foreground sm:text-base">
          {story.companyName}
        </p>
      </div>
    </header>

    <section
      className="mt-8 rounded-2xl border border-border bg-muted/40 p-4 sm:p-5"
      aria-label="Challenge"
    >
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary">
        <Target className="h-4 w-4" aria-hidden="true" />
        Challenge
      </h3>
      <p className="max-w-4xl text-sm leading-7 text-muted-foreground sm:text-base">
        {story.challenge}
      </p>
    </section>

    <section className="mt-8" aria-label="Impact">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-primary">
        <TrendingUp className="h-4 w-4" aria-hidden="true" />
        Impact
      </h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {impactStats.map((stat) => (
          <ImpactStat key={stat.label} {...stat} />
        ))}
      </div>
    </section>

    <blockquote className="relative mt-8 overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-r from-primary/5 via-secondary/5 to-info/5 p-5 sm:p-6">
      <Quote
        className="absolute -right-2 -top-2 h-12 w-12 text-primary/10"
        aria-hidden="true"
      />
      <p className="relative lg:text-lg font-medium leading-8 text-foreground sm:text-sm sm:leading-9">
        “{story.quote}”
      </p>
    </blockquote>

    <footer className="mt-7 flex items-center gap-4 border-t border-border pt-6">
      <Avatar className="h-12 w-12 shrink-0 border border-border">
        <AvatarImage
          src={story.managerImage}
          alt={`${story.managerName}, ${story.managerDesignation}`}
          className="object-cover"
        />
        <AvatarFallback className="bg-primary/10 text-primary">
          {story.managerName.charAt(0)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate font-semibold text-foreground">
          {story.managerName}
        </p>
        <p className="truncate text-sm text-muted-foreground">
          {story.managerDesignation}
        </p>
      </div>
    </footer>
  </article>
);

CustomerStoryCard.propTypes = {
  story: PropTypes.shape({
    id: PropTypes.string.isRequired,
    companyName: PropTypes.string.isRequired,
    companyLogo: PropTypes.string.isRequired,
    challenge: PropTypes.string.isRequired,
    quote: PropTypes.string.isRequired,
    managerImage: PropTypes.string.isRequired,
    managerName: PropTypes.string.isRequired,
    managerDesignation: PropTypes.string.isRequired,
  }).isRequired,
};

const EmployerTestimonials = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const totalStories = successStories.length;
  const activeStory = successStories[activeIndex];

  const showPrevious = () =>
    setActiveIndex((current) => (current - 1 + totalStories) % totalStories);
  const showNext = () =>
    setActiveIndex((current) => (current + 1) % totalStories);

  const handleKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showNext();
    }
  };

  return (
    <section
      className="w-full  transition-colors duration-300 dark:from-background dark:via-background dark:to-primary/10"
      aria-labelledby="employer-testimonials-title"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Heading
          text="What Companies Achieve"
          subText="with HireNova"
          smallText="Real companies. Real hiring challenges. Meaningful results"
          className="text-center mt-4"
          subTextClassname="pl-2 text-primary"
        />
        

        <div
          className="mx-auto mt-20 max-w-6xl"
          role="region"
          aria-roledescription="carousel"
          aria-label="Customer success stories"
          onKeyDown={handleKeyDown}
        >
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p
              className="text-sm font-medium text-muted-foreground"
              aria-live="polite"
            >
              Customer story{" "}
              <span className="font-semibold text-primary">
                {activeIndex + 1}
              </span>{" "}
              of {totalStories}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={showPrevious}
                aria-label="Previous customer story"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition-colors duration-200 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label="Next customer story"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition-colors duration-200 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            key={activeStory.id}
            className="transition-opacity duration-300"
            role="group"
            aria-roledescription="slide"
            aria-label={`${activeIndex + 1} of ${totalStories}`}
            aria-live="polite"
          >
            <CustomerStoryCard story={activeStory} />
          </div>

          <div
            className="mt-5 flex flex-wrap items-center justify-center gap-2"
            aria-label="Choose customer story"
          >
            {successStories.map((story, index) => (
              <button
                key={story.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Go to customer story ${index + 1}: ${story.companyName}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className={`h-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  index === activeIndex
                    ? "w-7 bg-primary"
                    : "w-2 bg-muted hover:bg-primary/50"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmployerTestimonials;
