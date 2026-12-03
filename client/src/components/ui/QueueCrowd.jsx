const lightPeople = [
  { bg: '#3B7A9E', height: 'h-[56px]' },
  { bg: '#E06D2B', height: 'h-[56px]' },
  { bg: '#B9D3E0', height: 'h-[56px]' },
  { bg: '#3B7A9E', height: 'h-[56px]' },
  { bg: '#13294B', height: 'h-[56px]' },
  { bg: '#E06D2B', height: 'h-[56px]' },
  { bg: '#B9D3E0', height: 'h-[56px]' },
];

const darkPeople = [
  { bg: '#3B7A9E', height: 'h-[58px]' },
  { bg: '#E06D2B', height: 'h-[58px]' },
  { bg: '#B9D3E0', height: 'h-[58px]' },
  { bg: '#F5EFE6', height: 'h-[58px]' },
  { bg: '#E06D2B', height: 'h-[58px]' },
  { bg: '#3B7A9E', height: 'h-[58px]' },
  { bg: '#B9D3E0', height: 'h-[58px]' },
];

const QueueCrowd = ({ className = '', onDark = false }) => {
  const people = onDark ? darkPeople : lightPeople;
  const lineClass = onDark ? 'border-[#F5EFE6]' : 'border-[#13294B]';
  const outlineClass = onDark ? 'border-[#13294B]' : 'border-[#13294B]';

  return (
    <div className={`w-full pt-3 ${className}`} aria-hidden="true">
      <div className={`flex items-end justify-center sm:justify-between gap-2.5 border-b-[4px] ${lineClass} px-2`}>
        {people.map((person, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <span
              className={`h-[32px] w-[32px] rounded-full border-[1.5px] ${outlineClass} mb-1`}
              style={{ backgroundColor: person.bg }}
            />
            <span
              className={`w-[50px] max-w-full ${person.height} rounded-t-[20px] border-x-[1.5px] border-t-[1.5px] ${outlineClass}`}
              style={{ backgroundColor: person.bg }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default QueueCrowd;
