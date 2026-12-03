const Timeline = ({ items = [], emptyText = 'No recent activity.', className = '' }) => {
  if (!items.length) {
    return <p className={`text-sm text-[#4A5B78] ${className}`}>{emptyText}</p>;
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
