const people = [
  { bg: '#3B7A9E', height: 'h-[56px]' },
  { bg: '#E06D2B', height: 'h-[56px]' },
  { bg: '#B9D3E0', height: 'h-[56px]' },
  { bg: '#3B7A9E', height: 'h-[56px]' },
  { bg: '#13294B', height: 'h-[56px]' },
  { bg: '#E06D2B', height: 'h-[56px]' },
  { bg: '#B9D3E0', height: 'h-[56px]' },
];

const QueueCrowd = ({ className = '' }) => (
  <div className={`w-full pt-3 ${className}`} aria-hidden="true">
    <div className="flex items-end justify-between gap-2 border-b-[4px] border-[#13294B] px-1">
      {people.map((person, idx) => (
        <div key={idx} className="flex flex-col items-center">
          <span
            className="h-[34px] w-[34px] rounded-full border-[1.5px] border-[#13294B] mb-1"
            style={{ backgroundColor: person.bg }}
          />
          <span
            className={`w-[54px] max-w-full ${person.height} rounded-t-[20px] border-x-[1.5px] border-t-[1.5px] border-[#13294B]`}
            style={{ backgroundColor: person.bg }}
          />
        </div>
      ))}
    </div>
  </div>
);

export default QueueCrowd;
