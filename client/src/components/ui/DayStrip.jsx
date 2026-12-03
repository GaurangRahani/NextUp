import OptionCard from './OptionCard';

const DayStrip = ({
  days = [],
  selectedDate,
  onSelect,
  name = 'day-strip',
  columnsClass = 'grid-cols-2 sm:grid-cols-5',
  dateSizeClass = 'text-[30px]',
  className = '',
}) => (
  <div className={`grid gap-3 ${columnsClass} ${className}`}>
    {days.map((day) => {
      const isChecked = selectedDate === day.dateStr;
      return (
        <OptionCard
          key={day.dateStr}
          name={name}
          value={day.dateStr}
          checked={isChecked}
          disabled={day.disabled}
          onChange={() => onSelect && onSelect(day.dateStr)}
          className="text-center flex flex-col items-center justify-center py-3"
        >
          <span
            className={`block font-mono text-[12px] uppercase tracking-[0.06em] ${
              isChecked ? 'text-[#13294B]' : 'text-[#4A5B78]'
            }`}
          >
            {day.weekday}
          </span>
          <span
            className={`block font-mono ${dateSizeClass} font-medium leading-tight text-[#13294B] mt-0.5`}
          >
            {day.dayNumber}
          </span>
          {day.hasBooking && (
            <span
              className="mt-1 inline-block h-1.5 w-1.5 rounded-full bg-[#13294B]"
              aria-label="Booked"
            />
          )}
        </OptionCard>
      );
    })}
  </div>
);

export default DayStrip;
