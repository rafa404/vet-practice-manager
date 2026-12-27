import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const chartData = [
  { name: 'Mon', visits: 7 },
  { name: 'Tue', visits: 11 },
  { name: 'Wed', visits: 8 },
  { name: 'Thu', visits: 13 },
  { name: 'Fri', visits: 10 },
  { name: 'Sat', visits: 6 },
];

export default function VisitChart() {
  return (
    <>
      <p className="sr-only">Daily visits, {chartData.map(day => day.name+' '+day.visits).join(', ')}.</p>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="name" stroke="#516479" fontSize={11} tickLine={false} />
          <YAxis allowDecimals={false} stroke="#516479" fontSize={11} tickLine={false} />
          <Tooltip
            contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}
            labelStyle={{ fontWeight: 'bold', color: '#1e293b' }}
          />
          <Bar isAnimationActive={false} dataKey="visits" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={45} />
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}
