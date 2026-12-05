import React from "react";
import { Building2, MapPin } from "lucide-react";
import { Badge } from "./ui/badge";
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

  const target =
    to === undefined ? (title && item?._id ? `/description/${item._id}` : null) : to;
  const clickable = Boolean(target);

  const image = (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
      {logo ? (
        <img src={logo} alt={name} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        <Building2 className="h-6 w-6 text-[#6A38C2]" aria-hidden="true" />
      )}
    </div>
  );

  const info = (
    <div className="min-w-0">
      <h3 className="truncate font-semibold text-gray-900">{name}</h3>
      {location ? (
        <p className="flex items-center gap-1 text-sm text-gray-500">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{location}</span>
        </p>
      ) : null}
    </div>
  );

  return (
    <div
      onClick={clickable ? () => target && navigate(target) : undefined}
      className={`flex h-full flex-col rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 hover:border-[#6A38C2] hover:shadow-lg max-w-[300px] ${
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
        {title ? <h3 className="mt-3 line-clamp-2 text-[16px] font-[500] text-gray-900">{title}</h3> : null}
        {description ? <p className="mt-1 line-clamp-3 text-sm text-gray-600">{description}</p> : null}
      </div>

      {/* job badges (companies don't have these fields) */}
      {item?.position ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
          <Badge className="border-transparent bg-blue-50 font-semibold text-blue-700" variant="ghost">{item.position} Positions</Badge>
          {/* <Badge className="border-transparent bg-[#F83002]/10 font-semibold text-[#F83002]" variant="ghost">{item?.jobType}</Badge> */}
          <Badge className="border-transparent bg-[#7209b7]/10 font-semibold text-[#7209b7]" variant="ghost">{item?.salary}LPA</Badge>
        </div>
      ) : null}
    </div>
  );
};

export default LatestJobCards;
