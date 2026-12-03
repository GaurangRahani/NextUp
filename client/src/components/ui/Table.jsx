import Spinner from './Spinner';

const Table = ({ columns, data = [], loading = false, emptyMessage = 'No data found.' }) => {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-[22px] border-[1.5px] border-[#13294B] bg-[#EFE6D8]">
      <table className="min-w-full divide-y-[1.5px] divide-[#13294B] text-sm">
        <thead className="bg-[#EFE6D8]">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-left font-mono text-[12px] font-medium text-[#4A5B78] uppercase tracking-[0.08em]"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y-[1.5px] divide-[#13294B] bg-[#F5EFE6]">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-[#4A5B78]">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, rowIdx) => (
              <tr key={row._id || rowIdx} className="hover:bg-[#EFE6D8] transition-colors">
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3 text-[#13294B]">
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
