import React from "react";
import { Building2, MapPin } from "lucide-react";
import { Badge } from "./ui/badge";
import { useNavigate } from "react-router-dom";

// Reusable card. The `item` prop accepts either a job or a company object;
// shapes differ (companies have no `title`/`position`, jobs nest company
// info under `company`), so every field is read defensively.
const LatestJobCards = ({ item, to }) => {
  const navigate = useNavigate();

  const company = item?.company || {};
  const name = company.name || item?.name || "Company";
  const logo = company.logo || item?.logo;
  const location = company.location || item?.location;
  const title = item?.title;
  const description = item?.description;

  // Only jobs have a detail page at /description/:id.
  // Pass `to` to override the target, or `to={null}` to disable navigation.
  const target =
    to === undefined ? (title && item?._id ? `/description/${item._id}` : null) : to;
  const clickable = Boolean(target);

  const handleClick = () => {
    if (target) navigate(target);
  };

  return (
    <div
      onClick={clickable ? handleClick : undefined}
      className={`group flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#6A38C2] hover:shadow-lg ${
        clickable ? "cursor-pointer" : ""
      }`}
    >
      {/* Header: logo + name + location */}
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-100 bg-gray-50">
          {logo ? (
            <img
              src={logo}
              alt={name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <Building2 className="h-6 w-6 text-[#6A38C2]" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-gray-900" title={name}>
            {name}
          </h3>
          {location ? (
            <p className="mt-0.5 flex items-center gap-1 text-sm text-gray-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{location}</span>
            </p>
          ) : null}
        </div>
      </div>

      {/* Body: title + description */}
      <div className="flex flex-1 flex-col">
        {title ? (
          <h3 className="mt-4 line-clamp-2 text-base font-bold text-gray-900 transition-colors group-hover:text-[#6A38C2]">
            {title}
          </h3>
        ) : null}
        {description ? (
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600">
            {description}
          </p>
        ) : null}
      </div>

      {/* Footer badges (jobs only; companies have no `position`/`jobType`/`salary`) */}
      {item?.position ? (
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
          <Badge
            className="gap-1 rounded-full border-transparent bg-[#6A38C2]/10 font-semibold text-[#6A38C2] hover:bg-[#6A38C2]/10"
            variant="ghost"
          >
            {item?.position} Positions
          </Badge>
          <Badge
            className="gap-1 rounded-full border-transparent bg-[#F83002]/10 font-semibold text-[#F83002] hover:bg-[#F83002]/10"
            variant="ghost"
          >
            {item?.jobType}
          </Badge>
          <Badge
            className="gap-1 rounded-full border-transparent bg-[#7209b7]/10 font-semibold text-[#7209b7] hover:bg-[#7209b7]/10"
            variant="ghost"
          >
            {item?.salary}LPA
          </Badge>
        </div>
      ) : null}
    </div>
  );
};

export default LatestJobCards;

