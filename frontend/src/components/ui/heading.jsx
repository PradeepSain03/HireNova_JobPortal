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
      <h1 className={`text-3xl font-bold sm:text-4xl ${className}`}>
        {text}
        {subText && (
          <span className={`text-3xl font-bold sm:text-4xl ${subTextClassname}`}>
            {subText}
          </span>
        )}
      </h1>

      {smallText && (
        <p className="text-sm text-foreground mt-3 text-center max-w-md mx-auto leading-6">
          {smallText}
        </p>
      )}
    </div>
  );
};

export default Heading;
