import type { NameData, NameInsights } from '../types';

export function calculateInsights(data: NameData): NameInsights {
  const allYears = [...data.male_year, ...data.female_year];
  const allCounts = [...data.male_count, ...data.female_count];

  // Calculate weighted average birth year for age estimate
  let totalWeightedYear = 0;
  let totalCount = 0;

  data.male_year.forEach((year, i) => {
    totalWeightedYear += year * data.male_count[i];
    totalCount += data.male_count[i];
  });

  data.female_year.forEach((year, i) => {
    totalWeightedYear += year * data.female_count[i];
    totalCount += data.female_count[i];
  });

  const avgBirthYear = totalCount > 0 ? Math.round(totalWeightedYear / totalCount) : data.top_year;
  const currentYear = new Date().getFullYear();
  const avgAge = currentYear - avgBirthYear;

  // Age range estimate (±10 years from average)
  const minAge = Math.max(0, avgAge - 10);
  const maxAge = avgAge + 10;
  const ageEstimate = `${minAge}-${maxAge} years old`;

  // Calculate peak decade
  const decadeTotals = new Map<number, number>();

  data.male_year.forEach((year, i) => {
    const decade = Math.floor(year / 10) * 10;
    decadeTotals.set(decade, (decadeTotals.get(decade) || 0) + data.male_count[i]);
  });

  data.female_year.forEach((year, i) => {
    const decade = Math.floor(year / 10) * 10;
    decadeTotals.set(decade, (decadeTotals.get(decade) || 0) + data.female_count[i]);
  });

  let peakDecade = data.top_year;
  let maxDecadeCount = 0;

  decadeTotals.forEach((count, decade) => {
    if (count > maxDecadeCount) {
      maxDecadeCount = count;
      peakDecade = decade;
    }
  });

  return {
    name: data.input_name,
    totalCount: data.formatted_name_sum,
    topYear: data.top_year,
    ageEstimate,
    peakDecade: `${peakDecade}s`,
  };
}
