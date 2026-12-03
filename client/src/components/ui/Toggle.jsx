const Toggle = ({ checked = false, onChange, disabled = false, label, id, className = '' }) => {
  const handleToggle = () => {
    if (disabled) return;
    if (onChange) onChange(!checked);
  };

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={handleToggle}
      className={`relative inline-flex h-[30px] w-[54px] shrink-0 items-center rounded-full border-[1.5px] border-[#13294B] transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        checked ? 'bg-[#E06D2B]' : 'bg-[#F5EFE6]'
      } ${className}`}
    >
      <span
        className={`inline-block h-[20px] w-[20px] rounded-full transition-transform duration-150 ${
          checked
            ? 'translate-x-[27px] bg-[#F5EFE6]'
            : 'translate-x-[4px] bg-[#13294B]'
        }`}
      />
    </button>
  );
};

export default Toggle;
