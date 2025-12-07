import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

interface AnalysisChartProps {
  data: number[];
}

const AnalysisChart: React.FC<AnalysisChartProps> = ({ data }) => {
  const chartData = data.map((length, index) => ({
    sentence: `S${index + 1}`,
    length: length,
  }));

  return (
    <div className="h-48 w-full mt-4 bg-slate-800/50 rounded-lg p-4 border border-slate-700">
      <h3 className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
        Sentence Length Variation (Burstiness)
      </h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <XAxis 
            dataKey="sentence" 
            stroke="#94a3b8" 
            fontSize={10} 
            tickLine={false}
            axisLine={false}
          />
          <YAxis hide />
          <Tooltip 
            cursor={{ fill: '#334155', opacity: 0.4 }}
            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f8fafc' }}
          />
          <Bar dataKey="length" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={index % 2 === 0 ? '#10b981' : '#3b82f6'} 
                fillOpacity={0.8}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AnalysisChart;
