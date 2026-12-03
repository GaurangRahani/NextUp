const defaultSteps = [
  { num: 1, code: '01', label: 'Service' },
  { num: 2, code: '02', label: 'Staff' },
  { num: 3, code: '03', label: 'Date & time' },
  { num: 4, code: '04', label: 'Review' },
];

const Stepper = ({ currentStep = 1, steps = defaultSteps, onStepClick, className = '' }) => (
  <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 ${className}`}>
    {steps.map((s) => {
      const isActive = currentStep === s.num;
      const isPast = currentStep > s.num;
      const canJump = isPast && typeof onStepClick === 'function';

      return (
        <button
          key={s.num}
          type="button"
          disabled={!canJump && !isActive}
          onClick={() => canJump && onStepClick(s.num)}
          className={`nu-option rounded-full px-4 py-2.5 text-center font-medium text-sm transition-all ${
            isActive
              ? 'bg-[#E06D2B] text-[#13294B] font-semibold shadow-[3px_3px_0_#13294B]'
              : isPast
              ? 'bg-[#EFE6D8] text-[#13294B] cursor-pointer'
              : 'bg-[#EFE6D8] text-[#4A5B78] cursor-default'
          }`}
        >
          <span className="font-mono text-xs mr-1.5">{s.code}</span>
          <span>{s.label}</span>
        </button>
      );
    })}
  </div>
);

export default Stepper;
