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
 * Reusable testimonial.
 * Renders a rounded square profile image + content in a horizontal flex layout:
 * 5-star rating, testimonial heading, testimonial description, name, designation.
 */
const Testimonial = ({
  image,
  name,
  designation,
  title,
  description,
  quote,
  rating = 5,
  className = "",
}) => {
  const [imgError, setImgError] = useState(false);
  const stars = Math.max(0, Math.min(5, Number(rating) || 0));
  const body = description ?? quote;

  return (
    <div className={` shrink-0 ${className}`}>
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8 [&>*]:w-full sm:[&>*]:w-1/2">
        {/* Profile image (center): rounded, ~square */}
        <div className="mx-auto aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl border border-border bg-primary/5 shadow-sm sm:mx-0">
          {image && !imgError ? (
            <img
              src={image}
              alt={name ? `${name}, ${designation || "customer"}` : "Testimonial author"}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-50 object-cover transition-transform duration-500 hover:scale-105"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center bg-primary/10 text-4xl font-bold text-primary"
            >
              {getInitials(name)}
            </span>
          )}
        </div>

        {/* Content (right) */}
        <div className="text-center sm:text-left">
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
                    ? "fill-warning text-warning"
                    : "fill-transparent text-muted-foreground"
                }`}
              />
            ))}
          </div>

          {/* Testimonial heading */}
          {title ? (
            <h3 className="text-xl font-bold leading-snug text-foreground sm:text-2xl">
              {title}
            </h3>
          ) : null}

          {/* Testimonial description */}
          {body ? (
            <p className="mt-3 leading-relaxed text-muted-foreground">{body}</p>
          ) : null}

          {/* Customer name + designation */}
          <p className="mt-5 font-semibold text-foreground">{name}</p>
          {designation ? (
            <p className="mt-0.5 text-sm text-primary">{designation}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
};

Testimonial.propTypes = {
  image: PropTypes.string,
  name: PropTypes.string.isRequired,
  designation: PropTypes.string,
  title: PropTypes.string,
  description: PropTypes.string,
  quote: PropTypes.string,
  rating: PropTypes.number,
  className: PropTypes.string,
};

export default Testimonial;
