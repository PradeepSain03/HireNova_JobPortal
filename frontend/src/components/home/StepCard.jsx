import React from "react";
import PropTypes from "prop-types";

const StepCard = ({
  icon,
  iconClassName = "h-6 w-6",
  title,
  description,
  step,
  className = "",
}) => {
  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) return icon;
    if (typeof icon === "string") {
      return (
        <span className="text-xl" aria-hidden="true">
          {icon}
        </span>
      );
    }

    const IconComponent = icon;
    return <IconComponent className={iconClassName} aria-hidden="true" />;
  };

  return (
    <article
      className={`mx-auto w-[95%] rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-[#6A38C2] hover:shadow-md ${className}`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#6A38C2]/10 text-[#6A38C2]">
          {renderIcon()}
        </div>
        {step ? (
          <span className="text-sm font-semibold text-gray-400">{step}</span>
        ) : null}
      </div>

      <h3 className="mb-2 text-lg font-semibold text-gray-900">{title}</h3>
      {description ? (
        <p className="text-sm leading-6 text-gray-600">{description}</p>
      ) : null}
    </article>
  );
};

StepCard.propTypes = {
  icon: PropTypes.oneOfType([PropTypes.node, PropTypes.func]),
  iconClassName: PropTypes.string,
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  step: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  className: PropTypes.string,
};

export default StepCard;
