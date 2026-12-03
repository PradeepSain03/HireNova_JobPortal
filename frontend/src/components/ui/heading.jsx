import React from "react";

const Heading = ({
  text,
  className = "",
  subText,
  subTextClassname = "",
  smallText,
}) => {
  return (
    <div >
      <h1 className={`text-4xl font-bold ${className}`}>
        {text}
        {subText && (
          <span className={`text-4xl font-bold ${subTextClassname}`}>
            {subText}
          </span>
        )}
      </h1>

      {smallText && (
        <p className="text-sm text-gray-700 mt-3 text-center max-w-md mx-auto leading-6">
          {smallText}
        </p>
      )}
    </div>
  );
};

export default Heading;
