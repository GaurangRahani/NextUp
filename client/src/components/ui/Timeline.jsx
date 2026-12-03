const Timeline = ({
  items = [],
  emptyText = 'No recent activity.',
  horizontal = false,
  className = '',
}) => {
  if (!items.length) {
    return <p className={`text-sm text-[#4A5B78] ${className}`}>{emptyText}</p>;
  }

  if (horizontal) {
    return (
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
        {items.map((item, idx) => (
          <div
            key={item.id || idx}
            className="rounded-[16px] border-[1.5px] border-[#13294B] bg-[#F5EFE6] px-4 py-3.5 flex items-start gap-3"
          >
            <span
              className="mt-1 h-[12px] w-[12px] shrink-0 rounded-full bg-[#E06D2B] border-[1.5px] border-[#13294B]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-[#13294B] leading-snug">
                {item.title}
              </p>
              {item.time && (
                <p className="font-mono text-xs text-[#4A5B78] mt-1">{item.time}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <ul className={`relative border-l-[3px] border-[#13294B] ml-2 pl-5 space-y-4 ${className}`}>
      {items.map((item, idx) => (
        <li key={item.id || idx} className="relative">
          <span
            className="absolute -left-[28.5px] top-1 h-[14px] w-[14px] rounded-full bg-[#E06D2B] border-[1.5px] border-[#13294B]"
            aria-hidden="true"
          />
          <p className="text-[15px] font-semibold text-[#13294B] leading-snug">
            {item.title}
          </p>
          {item.time && (
            <p className="text-xs text-[#4A5B78] mt-0.5">{item.time}</p>
          )}
        </li>
      ))}
    </ul>
  );
};

export default Timeline;
