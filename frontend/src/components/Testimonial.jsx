import React, { useState } from "react";
import PropTypes from "prop-types";
import { Star } from "lucide-react";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";

/**
 * Reusable testimonial card.
 * Works for a job portal: candidate / recruiter quotes, profile image,
 * 5-star rating, name and designation. Falls back to initials if the
 * image is missing or fails to load.
 */
const Testimonial = ({
  image,
  name,
  designation,
  quote,
  rating = 5,
  className = "",
}) => {
  const [imgError, setImgError] = useState(false);
  const stars = Math.max(0, Math.min(5, Number(rating) || 0));

  return (
    <figure
      className={`group flex h-full flex-col gap-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#6A38C2] hover:shadow-lg sm:flex-row sm:items-center sm:gap-8 sm:p-8 ${className}`}
    >
      {/* Profile image */}
      <div className="mx-auto h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-gray-100 bg-[#6A38C2]/5 shadow-sm sm:mx-0 sm:h-28 sm:w-28">
        {image && !imgError ? (
          <img
            src={image}
            alt={name ? `${name}'s photo` : "Testimonial author"}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-[#6A38C2]/10 text-2xl font-bold text-[#6A38C2]"
          >
            {getInitials(name)}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col text-center sm:text-left">
        {/* 5-star rating */}
        <div
          className="mb-3 flex items-center justify-center gap-1 sm:justify-start"
          role="img"
          aria-label={`Rated ${stars} out of 5 stars`}
        >
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              aria-hidden="true"
              className={`h-5 w-5 ${
                i < stars
                  ? "fill-yellow-400 text-yellow-400"
                  : "fill-transparent text-gray-300"
              }`}
            />
          ))}
        </div>

        <blockquote className="flex-1 text-lg leading-relaxed text-gray-700 sm:text-xl">
          <span className="text-[#6A38C2]" aria-hidden="true">
            &ldquo;
          </span>
          {quote}
          <span className="text-[#6A38C2]" aria-hidden="true">
            &rdquo;
          </span>
        </blockquote>

        <figcaption className="mt-5">
          <p className="font-semibold text-gray-900">{name}</p>
          {designation ? (
            <p className="mt-0.5 text-sm text-gray-500">{designation}</p>
          ) : null}
        </figcaption>
      </div>
    </figure>
  );
};

Testimonial.propTypes = {
  image: PropTypes.string,
  name: PropTypes.string.isRequired,
  designation: PropTypes.string,
  quote: PropTypes.string.isRequired,
  rating: PropTypes.number,
  className: PropTypes.string,
};

export default Testimonial;
