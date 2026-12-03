import { Building2, ExternalLink, Globe, MapPin } from "lucide-react";
import PropTypes from "prop-types";

const getWebsiteUrl = (website) => {
  if (!website) return null;
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
};

const LatestCompanyCard = ({ company }) => {
  const name = company?.name || "Company";
  const logo = company?.logo;
  const location = company?.location;
  const description = company?.description;
  const websiteUrl = getWebsiteUrl(company?.website);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-[#6A38C2]/30 hover:shadow-lg">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
          {logo ? (
            <img
              src={logo}
              alt={`${name} logo`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <Building2 className="h-7 w-7 text-[#6A38C2]" aria-hidden="true" />
          )}
        </div>

        {location ? (
          <span className="inline-flex max-w-[150px] items-center gap-1.5 rounded-full bg-[#6A38C2]/10 px-2.5 py-1 text-xs font-medium text-[#6A38C2]">
            <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{location}</span>
          </span>
        ) : null}
      </div>

      <h3 className="truncate text-lg font-semibold text-gray-900" title={name}>
        {name}
      </h3>

      {description ? (
        <p className="mt-2 line-clamp-3 text-sm leading-6 text-gray-600">
          {description}
        </p>
      ) : null}

      <div className="mt-auto border-t border-gray-100 pt-4">
        {websiteUrl ? (
          <a
            href={websiteUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6A38C2] transition-colors hover:text-[#5629a6]"
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            Visit website
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="text-sm font-medium text-gray-500">
            Company profile
          </span>
        )}
      </div>
    </article>
  );
};

LatestCompanyCard.propTypes = {
  company: PropTypes.shape({
    _id: PropTypes.string,
    name: PropTypes.string,
    description: PropTypes.string,
    website: PropTypes.string,
    location: PropTypes.string,
    logo: PropTypes.string,
  }).isRequired,
};

export default LatestCompanyCard;
