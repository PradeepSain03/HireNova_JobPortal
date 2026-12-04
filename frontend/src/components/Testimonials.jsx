import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Heading from "./ui/heading";
import Testimonial from "./Testimonial";

const defaultTestimonials = [
  {
    id: 1,
    name: "Sarah Johnson",
    designation: "Frontend Developer",
    quote:
      "Job Hunt made finding my dream role effortless. Within two weeks I had multiple interviews and landed an offer I loved.",
    rating: 5,
    image: "https://randomuser.me/api/portraits/women/44.jpg",
  },
  {
    id: 2,
    name: "Michael Chen",
    designation: "Product Manager",
    quote:
      "The quality of listings is incredible. Recruiters here are responsive, professional, and genuinely care about the right fit.",
    rating: 5,
    image: "https://randomuser.me/api/portraits/men/32.jpg",
  },
  {
    id: 3,
    name: "Priya Sharma",
    designation: "UI/UX Designer",
    quote:
      "As a recruiter, I found amazing talent fast. The platform streamlines hiring and saves me hours every week.",
    rating: 5,
    image: "https://randomuser.me/api/portraits/women/68.jpg",
  },
  {
    id: 4,
    name: "David Wilson",
    designation: "Backend Engineer",
    quote:
      "Clean interface, great matches, and a real community. I recommend Job Hunt to everyone starting their job search.",
    rating: 5,
    image: "https://randomuser.me/api/portraits/men/46.jpg",
  },
];

/**
 * "Real stories, real success" testimonial carousel.
 * Reusable: pass your own `items`. Prev/next arrows + dots + autoplay.
 */
const Testimonials = ({
  items = defaultTestimonials,
  autoPlay = true,
  interval = 5000,
  className = "",
}) => {
  const count = items.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Keep index in range if items change.
  useEffect(() => {
    setIndex((i) => (count ? i % count : 0));
  }, [count]);

  const goTo = (i) => setIndex(((i % count) + count) % count);
  const prev = () => goTo(index - 1);
  const next = () => goTo(index + 1);

  // Autoplay (pauses on hover/focus, respects reduced motion via CSS).
  useEffect(() => {
    if (!autoPlay || paused || count <= 1) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), interval);
    return () => clearInterval(id);
  }, [autoPlay, paused, count, interval]);

  if (count === 0) return null;

  return (
    <section
      className={`mx-auto max-w-7xl px-4 py-16 sm:py-20 ${className}`}
      aria-roledescription="carousel"
      aria-label="Testimonials"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Header + navigation */}
      <div className="mb-8 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Heading
          text="Real stories, "
          subText="real success"
          className="text-center sm:text-left"
          subTextClassname="pl-1 text-[#6A38C2] sm:pl-2"
          smallText="Hear from the people who found their next opportunity with us."
        />

        {count > 1 ? (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous testimonial"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#6A38C2] hover:bg-[#6A38C2] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A38C2] focus-visible:ring-offset-2"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next testimonial"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#6A38C2] hover:bg-[#6A38C2] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6A38C2] focus-visible:ring-offset-2"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Carousel */}
      <div className="overflow-hidden" aria-live="polite">
        <div
          className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {items.map((item, i) => (
            <div
              key={item.id ?? item.name ?? i}
              className="w-full shrink-0"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={i !== index}
            >
              <Testimonial
                image={item.image}
                name={item.name}
                designation={item.designation}
                quote={item.quote}
                rating={item.rating ?? 5}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Dots */}
      {count > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-2">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to testimonial ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index
                  ? "w-6 bg-[#6A38C2]"
                  : "w-2 bg-gray-300 hover:bg-[#6A38C2]/50"
              }`}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
};

Testimonials.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      image: PropTypes.string,
      name: PropTypes.string.isRequired,
      designation: PropTypes.string,
      quote: PropTypes.string.isRequired,
      rating: PropTypes.number,
    })
  ),
  autoPlay: PropTypes.bool,
  interval: PropTypes.number,
  className: PropTypes.string,
};

export default Testimonials;
