const Input = ({
  label,
  name,
  type = 'text',
  error,
  className = '',
  labelClassName = 'text-[#13294B]',
  ...rest
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={name} className={`text-sm font-medium ${labelClassName}`}>
          {label}
        </label>
      )}
      <input
        id={name}
        name={name}
        type={type}
        className={`w-full rounded-[14px] border-[1.5px] border-[#13294B] px-[14px] py-[12px] text-[15px] text-[#13294B] placeholder:text-[#4A5B78] transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
          error ? 'bg-[#F7D5BF]' : 'bg-[#F5EFE6]'
        } ${className}`}
        {...rest}
      />
      {error && (
        <p className="rounded-[10px] border-[1.5px] border-[#13294B] bg-[#F7D5BF] px-2.5 py-1 text-xs font-medium text-[#13294B]">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
