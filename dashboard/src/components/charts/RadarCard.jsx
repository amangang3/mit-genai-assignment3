import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Tooltip,
} from 'recharts'

const COLOR = '#7209b7'

function RadarCard({ config }) {
  if (!config) return <div className="chart-empty">Need at least 3 numeric columns for radar chart</div>

  const { data, title } = config

  return (
    <>
      <p className="chart-title">{title}</p>
      <ResponsiveContainer width="100%" height={260}>
        <RadarChart data={data} margin={{ top: 8, right: 24, bottom: 8, left: 24 }}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} tickCount={4} />
          <Radar dataKey="value" stroke={COLOR} fill={COLOR} fillOpacity={0.35} strokeWidth={2} />
          <Tooltip formatter={(v) => [`${v}%`, 'Mean / Max']} />
        </RadarChart>
      </ResponsiveContainer>
    </>
  )
}

export default RadarCard
