const DonutRing = ({ value = 0, max = 10, caption = 'IN LINE', className = '' }) => {
  const size = 150;
  const radius = 60;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;

  const safeMax = Math.max(1, Number(max) || 1);
  const numericVal = Math.max(0, Number(value) || 0);
  const ratio = numericVal === 0 ? 0 : Math.min(1, Math.max(0.15, numericVal / safeMax));
  const dashOffset = circumference * (1 - ratio);

  const formattedValue =
    numericVal < 10 ? `0${numericVal}` : String(numericVal);

  return (
    <div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#B9D3E0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E06D2B"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="butt"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[40px] font-medium leading-none tracking-[-0.04em] text-[#13294B]">
          {formattedValue}
        </span>
        <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.1em] text-[#4A5B78]">
          {caption}
        </span>
      </div>
    </div>
  );
};

export default DonutRing;
