import { useState } from "react";
import PropTypes from "prop-types";
import { ChevronDown, ChevronUp } from "lucide-react";
import Heading from "../ui/heading";

const FAQS = [
  {
    id: "faq-1",
    category: "Platform",
    question: "What makes Hirenova different from other platforms for early talent hiring?",
    answer:
      "Hirenova focuses exclusively on freshers and interns. With over 34 million early-talent candidates, more than 13,000 college partnerships, and tools built specifically for campus hiring, we offer depth and targeting that general job platforms cannot match.",
  },
  {
    id: "faq-2",
    category: "Campus Marketing",
    question: "What kind of ROI can we expect from campus marketing campaigns?",
    answer:
      "Results vary by campaign type. Clients have seen up to 1.5Mn+ impressions and 190k+ registrations from targeted campaigns. We work with you to define KPIs upfront and optimize toward them throughout the campaign.",
  },
  {
    id: "faq-3",
    category: "Events",
    question: "Can we run a hackathon or quiz competition restricted to specific target colleges only?",
    answer:
      "Yes. You can restrict participation to specific institutes, college tiers, courses, or geographies — ideal for targeted campus programs or exclusive talent pipeline initiatives.",
  },
  {
    id: "faq-4",
    category: "Hiring",
    question: "Can I hire both interns and full-time freshers from the same platform?",
    answer:
      "Yes. Hirenova supports internship and fresher job hiring from one platform, giving you flexibility across your early talent strategy.",
  },
  {
    id: "faq-5",
    category: "Quality",
    question: "How do you handle candidate verification and quality screening?",
    answer:
      "All candidates undergo profile verification. For enterprise campaigns, we layer on additional filters, resume screening, skill assessments, and pre-screening questionnaires based on your requirements.",
  },
  {
    id: "faq-6",
    category: "Pricing",
    question: "How is pricing structured: per hire, per campaign, or subscription?",
    answer:
      "We offer flexible pricing models: per-hire, campaign-based, and annual subscription plans. The right model depends on your hiring volume and frequency. Contact us for a customized quote.",
  },
];



const FaqItem = ({ item, openId, setOpenId }) => {
  const isOpen = openId === item.id;
  const toggle = () => setOpenId(isOpen ? null : item.id);

  return (
    <div key={item.id} className="border-b border-border last:border-0">
      <button
        type="button"
        onClick={toggle}
        className="no-btn-hover flex w-full items-center justify-between rounded-lg px-2 py-4 text-left transition-colors hover:bg-primary/5 dark:hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        aria-expanded={isOpen}
        aria-controls={`faq-content-${item.id}`}
      >
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium uppercase tracking-wider text-primary">
            {item.category}
          </span>
          <h3 className="text-lg font-semibold text-foreground">{item.question}</h3>
        </div>
        <div className="h-5 w-5 shrink-0 transition-transform duration-200">
          {isOpen ? (
            <ChevronUp className="h-5 w-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
      </button>
      <div
        id={`faq-content-${item.id}`}
        className="overflow-hidden transition-all duration-300 ease-out"
        style={{ maxHeight: isOpen ? 1000 : 0 }}
      >
        <div className="px-4 py-0 sm:py-4 text-muted-foreground leading-relaxed">
          {item.answer}
        </div>
      </div>
    </div>
  );
};

FaqItem.propTypes = {
  item: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    category: PropTypes.string.isRequired,
    question: PropTypes.string.isRequired,
    answer: PropTypes.string.isRequired,
  }).isRequired,
  openId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  setOpenId: PropTypes.func.isRequired,
};

const Faq = ({ className = "" }) => {
  const [openId, setOpenId] = useState(null);

  return (
    <section
      id="faqs"
      className={`mx-auto max-w-7xl py-10 ${className}`}
    >
        <Heading
          text="Frequently Asked"
          subText="Questions"
          smallText="Things your team will ask before signing off"
          className="text-center text-3xl sm:text-4xl font-bold "
          subTextClassname="pl-1 text-primary sm:pl-2"
        />
      <div className="mx-8 lg:mx-18">

        <div className="space-y-0 mt-16">
          {FAQS.map((item) => (
            <FaqItem key={item.id} item={item} openId={openId} setOpenId={setOpenId} />
          ))}
        </div>
      </div>

      
    </section>
  );
};

Faq.propTypes = {
  className: PropTypes.string,
};

export default Faq
