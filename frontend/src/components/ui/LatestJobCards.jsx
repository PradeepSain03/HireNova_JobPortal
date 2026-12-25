import PropTypes from "prop-types";
import { Building2, MapPin } from "lucide-react";
import { Badge } from "./badge";
import { useNavigate } from "react-router-dom";

// Reusable card. `item` accepts either a job or a company object;
// shapes differ, so every field is read defensively.
const LatestJobCards = ({ item, to, imageRight = false }) => {
  const navigate = useNavigate();

  const company = item?.company || {};

  const name = company.name || item?.name || "Company";
  const logo = company.logo || item?.logo;
  const location =  item?.location;
  console.log("item", item);
  console.log("company", location);
  const title = item?.title;
  const description = item?.description;
  const isInternship = item?.opportunityType === "Internship";
  const isFreelance = item?.opportunityType === "Freelance";
  const numericSalary = Number(item?.salary);
  const salaryLabel = Number.isFinite(numericSalary) ? +(numericSalary / 100000).toFixed(2) : item?.salary;
  const numericStipend = Number(item?.stipend);
  const numericBudget = Number(item?.freelanceBudget);
  const budgetUnit = item?.freelanceBudgetUnit === "Hour"
    ? "hr"
    : item?.freelanceBudgetUnit === "Day"
      ? "day"
      : "wk";
  const payBadge = isInternship
    ? (item?.stipendType === "Paid" && Number.isFinite(numericStipend) && numericStipend > 0
        ? `₹${Math.round(numericStipend).toLocaleString("en-IN")}/mo`
        : "Unpaid")
    : isFreelance
      ? (Number.isFinite(numericBudget) && numericBudget > 0
          ? `₹${Math.round(numericBudget).toLocaleString("en-IN")}/${budgetUnit}`
          : "Budget N/A")
      : `${salaryLabel}LPA`;

  const target =
    to === undefined ? (title && item?._id ? `/description/${item._id}` : null) : to;
  const clickable = Boolean(target);

  const image = (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted">
      {logo ? (
        <img src={logo} alt={name} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <Building2 className="h-6 w-6 text-primary" aria-hidden="true" />
      )}
    </div>
  );

  const info = (
    <div className="min-w-0">
      <h3 className="truncate font-semibold text-foreground">{name}</h3>
      {location ? (
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{location}</span>
        </p>
      ) : null}
    </div>
  );

  return (
    <div
      onClick={clickable ? () => target && navigate(target) : undefined}
      className={`flex h-full w-full flex-col rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:border-primary hover:shadow-lg ${
        clickable ? "cursor-pointer" : ""
      }`}
    >
      {/* header */}
      <div className={`flex items-center gap-3 ${imageRight ? "justify-between" : ""}`}>
        {imageRight ? (
          <>
            {info}
            {image}
          </>
        ) : (
          <>
            {image}
            {info}
          </>
        )}
      </div>

      {/* title + description */}
      <div className="flex flex-1 flex-col">
        {title ? <h3 className="mt-3 line-clamp-2 text-[16px] font-[500] text-foreground">{title}</h3> : null}
        {description ? <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">{description}</p> : null}
      </div>

      {/* job badges (companies don't have these fields) */}
      {item?.position || item?.title ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {item?.position ? (
            <Badge className="border-transparent bg-info/10 font-semibold text-info" variant="ghost">{item.position} Positions</Badge>
          ) : null}
          {item?.opportunityType && item.opportunityType !== "Job" ? (
            <Badge className="border-transparent bg-primary/10 font-semibold text-primary" variant="ghost">{item.opportunityType}</Badge>
          ) : null}
          {item?.workMode ? (
            <Badge className="border-transparent bg-muted font-semibold text-muted-foreground" variant="ghost">{item.workMode}</Badge>
          ) : null}
          {item?.salary !== undefined || isInternship || isFreelance ? (
            <Badge className="border-transparent bg-secondary/10 font-semibold text-secondary" variant="ghost">{payBadge}</Badge>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

LatestJobCards.propTypes = {
  item: PropTypes.shape({
    _id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string,
    logo: PropTypes.string,
    location: PropTypes.string,
    title: PropTypes.string,
    description: PropTypes.string,
    opportunityType: PropTypes.string,
    workMode: PropTypes.string,
    stipendType: PropTypes.string,
    stipend: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    freelanceBudget: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    freelanceBudgetUnit: PropTypes.string,
    salary: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    position: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    company: PropTypes.shape({
      name: PropTypes.string,
      logo: PropTypes.string,
    }),
  }).isRequired,
  to: PropTypes.string,
  imageRight: PropTypes.bool,
};

export default LatestJobCards;
