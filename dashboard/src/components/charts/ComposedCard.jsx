import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'

function ComposedCard({ config }) {
  if (!config) return <div className="chart-empty">Need at least 2 numeric columns</div>

  const { data, barKey, lineKey, xKey, title } = config

  return (
    <>
      <p className="chart-title">{title}</p>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={data} margin={{ top: 4, right: 32, bottom: 40, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey={xKey} tick={{ fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
          <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
          <Tooltip formatter={(v) => v.toLocaleString()} />
          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px' }} />
          <Bar yAxisId="left" dataKey={barKey} fill="#4361ee" fillOpacity={0.75} radius={[4, 4, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey={lineKey} stroke="#f72585" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </>
  )
}

export default ComposedCard
