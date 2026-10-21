export function InsightsSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex justify-center mb-4">
          <div className="h-7 w-32 bg-gray-200 rounded"></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="text-center">
              <div className="h-6 w-16 bg-gray-200 rounded mx-auto mb-1"></div>
              <div className="h-3 w-12 bg-gray-100 rounded mx-auto"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="animate-pulse mt-8">
      <div className="bg-white border border-gray-200 rounded-lg p-4 h-[400px] flex items-end gap-1">
        {/* Fake bar chart */}
        {Array.from({ length: 40 }).map((_, i) => {
          const height = 35 + Math.sin(i * 0.3) * 25 + Math.cos(i * 1.3) * 15;
          return (
            <div
              key={i}
              className="flex-1 bg-gray-200 rounded-t"
              style={{ height: `${height}%` }}
            ></div>
          );
        })}
      </div>
    </div>
  );
}
