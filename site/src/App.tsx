import { useMemo } from 'react';
import { Header } from './components/Header';
import { SearchForm } from './components/SearchForm';
import { StatsCard } from './components/StatsCard';
import { Chart } from './components/Chart';
import { useNameData } from './hooks/useNameData';
import type { ChartDataPoint } from './types';

function App() {
  const params = new URLSearchParams(window.location.search);
  const name = params.get('name') || 'Kristopher';

  const { data, loading, error } = useNameData(name);

  const chartData = useMemo<ChartDataPoint[]>(() => {
    if (!data) return [];

    const yearMap = new Map<number, ChartDataPoint>();

    data.male_year.forEach((year, i) => {
      yearMap.set(year, {
        year,
        male: data.male_count[i],
        female: 0,
      });
    });

    data.female_year.forEach((year, i) => {
      const existing = yearMap.get(year);
      if (existing) {
        existing.female = data.female_count[i];
      } else {
        yearMap.set(year, {
          year,
          male: 0,
          female: data.female_count[i],
        });
      }
    });

    return Array.from(yearMap.values()).sort((a, b) => a.year - b.year);
  }, [data]);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {loading && (
        <div className="p-8">
          <div className="w-full h-2 bg-gray-200 rounded overflow-hidden">
            <div className="h-full bg-slate-600 animate-pulse w-full"></div>
          </div>
        </div>
      )}

      {error && (
        <section className="p-8">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <SearchForm defaultValue={name} />
              <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
                <p className="text-xl text-gray-600">
                  No data found for "<em>{name}</em>"
                </p>
                <p className="text-gray-500 mt-2">Try searching for another name</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {data && !loading && (
        <section className="p-8">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-2 gap-8 items-center mb-8">
              <SearchForm defaultValue={data.input_name} />
              <StatsCard
                name={data.input_name}
                totalCount={data.formatted_name_sum}
                topYear={data.top_year}
              />
            </div>

            <Chart data={chartData} />
          </div>
        </section>
      )}
    </div>
  );
}

export default App;
