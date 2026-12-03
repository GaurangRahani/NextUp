import OptionCard from './OptionCard';

const SlotGrid = ({
  slots = [],
  selectedTime,
  onSelect,
  name = 'time-slot',
  className = '',
}) => (
  <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 ${className}`}>
    {slots.map((slot) => {
      const timeVal = slot.startTime || slot.start;
      const isAvailable = slot.isAvailable !== false;
      const isChecked = selectedTime === timeVal;

      return (
        <OptionCard
          key={timeVal}
          name={name}
          value={timeVal}
          checked={isChecked}
          disabled={!isAvailable}
          onChange={() => isAvailable && onSelect && onSelect(timeVal)}
          className="text-center !py-2.5 !px-3"
        >
          <span className="font-mono text-[17px] font-medium text-[#13294B] block">
            {timeVal}
          </span>
        </OptionCard>
      );
    })}
  </div>
);

export default SlotGrid;
