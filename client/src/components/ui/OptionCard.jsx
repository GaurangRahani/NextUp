const OptionCard = ({
  name,
  value,
  checked = false,
  disabled = false,
  onChange,
  onClick,
  pill = false,
  className = '',
  children,
  ...rest
}) => {
  const handleChange = (e) => {
    if (disabled) return;
    if (onChange) onChange(e);
    if (onClick) onClick(e);
  };

  return (
    <label
      data-checked={checked ? 'true' : 'false'}
      data-disabled={disabled ? 'true' : 'false'}
      className={`nu-option block select-none ${
        pill ? '!rounded-full px-4 py-2' : 'px-4 py-3.5'
      } ${
        disabled
          ? 'bg-[#EFE6D8] text-[#13294B] opacity-45 line-through cursor-not-allowed'
          : checked
          ? 'bg-[#E06D2B] text-[#13294B] cursor-pointer shadow-[4px_4px_0_#13294B]'
          : 'bg-[#EFE6D8] text-[#13294B] cursor-pointer'
      } ${className}`}
      {...rest}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />
      {children}
    </label>
  );
};

export default OptionCard;
