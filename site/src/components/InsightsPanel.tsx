import type { NameInsights } from '../types';

interface InsightsPanelProps {
  insights: NameInsights[];
}

const COLORS = ['#4299e1', '#ed8936', '#48bb78'];

function SingleNameInsight({ insight }: { insight: NameInsights }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="text-center mb-4">
        <span
          className="text-2xl font-bold"
          style={{ color: COLORS[0] }}
        >
          {insight.name}
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div>
          <div className="text-lg font-bold text-gray-900">{insight.totalCount}</div>
          <div className="text-xs text-gray-500">total people</div>
        </div>
        <div>
          <div className="text-lg font-bold text-gray-900">{insight.topYear}</div>
          <div className="text-xs text-gray-500">peak year</div>
        </div>
        <div>
          <div className="text-lg font-bold text-gray-900">{insight.peakDecade}</div>
          <div className="text-xs text-gray-500">peak decade</div>
        </div>
        <div>
          <div className="text-lg font-bold text-gray-900 whitespace-nowrap">{insight.ageEstimate}</div>
          <div className="text-xs text-gray-500">typical age</div>
        </div>
      </div>
    </div>
  );
}

function MultiNameInsight({ insight, index }: { insight: NameInsights; index: number }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div
        className="text-lg font-semibold mb-2"
        style={{ color: COLORS[index % COLORS.length] }}
      >
        {insight.name}
      </div>

      <div className="space-y-1 text-sm text-gray-700">
        <p>
          <span className="text-gray-500">Total:</span>{' '}
          <strong>{insight.totalCount}</strong> people
        </p>
        <p>
          <span className="text-gray-500">Peak year:</span>{' '}
          <strong>{insight.topYear}</strong>
        </p>
        <p>
          <span className="text-gray-500">Peak decade:</span>{' '}
          <strong>{insight.peakDecade}</strong>
        </p>
        <p>
          <span className="text-gray-500">Typical age:</span>{' '}
          <strong>{insight.ageEstimate}</strong>
        </p>
      </div>
    </div>
  );
}

export function InsightsPanel({ insights }: InsightsPanelProps) {
  if (insights.length === 1) {
    return <SingleNameInsight insight={insights[0]} />;
  }

  const gridColsClass = insights.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';

  return (
    <div className={`grid gap-4 grid-cols-1 ${gridColsClass}`}>
      {insights.map((insight, index) => (
        <MultiNameInsight key={insight.name} insight={insight} index={index} />
      ))}
    </div>
  );
}
