import { useState, useMemo, useEffect } from 'react';
import { Header } from './components/Header';
import { NameInputs } from './components/NameInputs';
import { InsightsPanel } from './components/InsightsPanel';
import { Chart } from './components/Chart';
import { InsightsSkeleton, ChartSkeleton } from './components/LoadingSkeleton';
import { useMultiNameData } from './hooks/useMultiNameData';
import { calculateInsights } from './hooks/useNameInsights';
import type { MultiNameChartDataPoint, NameInsights } from './types';

function toTitleCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function parseNamesFromUrl(): string[] {
  const params = new URLSearchParams(window.location.search);
  // Support both ?names=a,b,c and legacy ?name=a
  const namesParam = params.get('names');
  if (namesParam) {
    return namesParam.split(',').map((n) => n.trim()).filter((n) => n.length > 0);
  }
  const nameParam = params.get('name');
  if (nameParam) {
    return [nameParam.trim()];
  }
  return ['Kristopher'];
}

function App() {
  const [names, setNames] = useState<string[]>(parseNamesFromUrl);

  // Handle browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setNames(parseNamesFromUrl());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const { data, loading, errors } = useMultiNameData(names);

  const insights = useMemo<NameInsights[]>(() => {
    const result: NameInsights[] = [];
    names.forEach((name) => {
      const nameData = data.get(name);
      if (nameData) {
        result.push(calculateInsights(nameData));
      }
    });
    return result;
  }, [data, names]);

  const { chartData, showGenderSplit } = useMemo(() => {
    if (data.size === 0) return { chartData: [], showGenderSplit: false };

    const yearMap = new Map<number, MultiNameChartDataPoint>();
    const isSingleName = data.size === 1;

    if (isSingleName) {
      // Single name: show male/female split
      const [, nameData] = [...data.entries()][0];

      nameData.male_year.forEach((year, i) => {
        if (!yearMap.has(year)) {
          yearMap.set(year, { year });
        }
        yearMap.get(year)!.male = nameData.male_count[i];
      });

      nameData.female_year.forEach((year, i) => {
        if (!yearMap.has(year)) {
          yearMap.set(year, { year });
        }
        yearMap.get(year)!.female = nameData.female_count[i];
      });
    } else {
      // Multiple names: show totals per name
      data.forEach((nameData, name) => {
        const yearTotals = new Map<number, number>();

        nameData.male_year.forEach((year, i) => {
          yearTotals.set(year, (yearTotals.get(year) || 0) + nameData.male_count[i]);
        });

        nameData.female_year.forEach((year, i) => {
          yearTotals.set(year, (yearTotals.get(year) || 0) + nameData.female_count[i]);
        });

        yearTotals.forEach((count, year) => {
          if (!yearMap.has(year)) {
            yearMap.set(year, { year });
          }
          yearMap.get(year)![toTitleCase(name)] = count;
        });
      });
    }

    return {
      chartData: Array.from(yearMap.values()).sort((a, b) => a.year - b.year),
      showGenderSplit: isSingleName,
    };
  }, [data]);

  const validNames = names.filter((n) => data.has(n)).map(toTitleCase);

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <section className="p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          {/* Search and Insights - stacks on mobile */}
          <div className="flex flex-col md:flex-row gap-6 mb-6">
            <div className="md:w-1/3">
              <NameInputs key={names.join(',')} initialNames={names} onSearch={setNames} />
            </div>

            <div className="md:w-2/3">
              {loading && <InsightsSkeleton />}

              {!loading && insights.length > 0 && (
                <InsightsPanel insights={insights} />
              )}

              {!loading && insights.length === 0 && errors.length === 0 && (
                <div className="bg-white border border-gray-200 rounded-lg p-6 text-center text-gray-500">
                  <p className="text-lg">Enter a name to see its popularity over time</p>
                  <p className="text-sm mt-1">Try names like Jennifer, Michael, or Emma</p>
                </div>
              )}

              {!loading && errors.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
                  <p className="text-yellow-800">
                    No data found for: {errors.join(', ')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Chart */}
          {loading && <ChartSkeleton />}
          {!loading && chartData.length > 0 && validNames.length > 0 && (
            <Chart data={chartData} names={validNames} showGenderSplit={showGenderSplit} />
          )}
        </div>
      </section>
    </div>
  );
}

export default App;
