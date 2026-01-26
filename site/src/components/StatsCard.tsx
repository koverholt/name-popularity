interface StatsCardProps {
  name: string;
  totalCount: string;
  topYear: number;
}

export function StatsCard({ name, totalCount, topYear }: StatsCardProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
      <p className="text-xl mb-4">
        There have been <strong>{totalCount}</strong> people named{' '}
        <em>{name}</em>
      </p>
      <p className="text-xl">
        <em>{name}</em>'s most popular year was <strong>{topYear}</strong>
      </p>
    </div>
  );
}
