import React, { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Heading from "../ui/heading";
import Testimonial from "./Testimonial";

const defaultTestimonials = [
  {
    id: 1,
    name: "Sarah Johnson",
    designation: "Frontend Developer",
    title: "Found my dream job in two weeks",
    description:
      "Job Hunt made job hunting effortless. I built my profile in minutes, got matched with great roles, and landed an offer from a top tech company. The process felt smooth from start to finish.",
    rating: 5,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR38PfJPiHfcvpbrza5Bml_QHrGDtbooGtCaVoxnLX5Lg&s=10",
  },
  {
    id: 2,
    name: "Michael Chen",
    designation: "Product Manager",
    title: "A career-changing opportunity",
    description:
      "After months of searching, Job Hunt connected me with a company that valued my skills. The interview prep tips and application tracking helped me land my first product role.",
    rating: 5,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRArtD0CDiEjLudfj5O33FNm2WfOut42JJEw3Y1oWzrzg&s=10",
  },
  {
    id: 3,
    name: "Priya Sharma",
    designation: "UI/UX Designer",
    title: "From freelance to full-time",
    description:
      "I was underemployed for a while. Within a month on Job Hunt I had several interviews and secured a full-time design position with a great salary bump. Highly recommend it.",
    rating: 5,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT-rEs7H0t3kXTUK0aVx-gbciZWSKNph1JKqIxA4Y_IoQ&s=10",
  },
  {
    id: 4,
    name: "David Wilson",
    designation: "Backend Engineer",
    title: "Best recruiter experience I've had",
    description:
      "Recruiters on Job Hunt were responsive and honest. I got clear feedback, fast replies, and a role that matches my goals. My job search finally feels like it's working for me.",
    rating: 5,
    image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQpI8vxG-gcRPDnKjx-5esuOoSJ5qEjOvS0v68wWe0-Cg&s=10",
  },
];

/**
 * "Real stories, real success" testimonial carousel.
 * Horizontal 3-area layout:
 *   Left   — heading + prev/next controller buttons
 *   Center — rounded square profile image
 *   Right  — 5-star rating, testimonial heading, description, name, designation
 * Smooth carousel transitions + reusable testimonials.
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

  useEffect(() => {
    setIndex((i) => (count ? i % count : 0));
  }, [count]);

  const prev = () => setIndex((i) => ((i - 1 + count) % count));
  const next = () => setIndex((i) => (i + 1) % count);

  useEffect(() => {
    if (!autoPlay || paused || count <= 1) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), interval);
    return () => clearInterval(id);
  }, [autoPlay, paused, count, interval]);

  if (count === 0) return null;

  return (
    <section
      className={`bg-card ${className}`}
      aria-roledescription="carousel"
      aria-label="Testimonials"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="mx-4 sm:mx-8 lg:mx-16 max-w-7xl px-4  ">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-3 lg:gap-12">
          {/* LEFT: heading + controller buttons */}
          <div className="text-center lg:text-left">
            <Heading
              text="Real stories,"
              subText="real success"
              className="text-3xl sm:text-4xl font-bold"
              subTextClassname="pl-1 text-primary sm:pl-2"
            />

            {count > 1 ? (
              <div className="mt-6 flex items-center justify-center gap-3 lg:justify-start">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous testimonial"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-primary text-muted-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground hover:bg-foreground hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <ChevronLeft className="h-5 w-5 text-white" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next testimonial"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-primary text-muted-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground hover:bg-foreground hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <ChevronRight className="h-5 w-5 text-white" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>

          {/* CENTER + RIGHT: sliding testimonial (spans 2 columns on desktop) */}
          <div className="overflow-hidden lg:col-span-2" aria-live="polite">
            <div
              className="flex transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(-${index * 100}%)` }}
            >
              {items.map((item, i) => (
                <div
                  key={item.id ?? item.name ?? i}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${count}`}
                  aria-hidden={i !== index}
                  className="w-full shrink-0"
                >
                  <Testimonial
                    image={item.image}
                    name={item.name}
                    designation={item.designation}
                    title={item.title}
                    description={item.description}
                    quote={item.quote}
                    rating={item.rating ?? 5}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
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
      title: PropTypes.string,
      description: PropTypes.string,
      quote: PropTypes.string,
      rating: PropTypes.number,
    })
  ),
  autoPlay: PropTypes.bool,
  interval: PropTypes.number,
  className: PropTypes.string,
};

export default Testimonials;
