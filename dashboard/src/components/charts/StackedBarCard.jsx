import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'

const COLORS = ['#4361ee', '#06d6a0', '#f72585', '#ff9f1c', '#7209b7']

function StackedBarCard({ config }) {
  if (!config) return <div className="chart-empty">Need 1 categorical + 2 numeric columns</div>

  const { data, keys, xKey, title } = config

  return (
    <>
      <p className="chart-title">{title}</p>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 4, right: 16, bottom: 40, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v) => v.toLocaleString()} />
          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
          {keys.map((k, i) => (
            <Bar key={k} dataKey={k} stackId="stack" fill={COLORS[i % COLORS.length]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </>
  )
}

export default StackedBarCard
