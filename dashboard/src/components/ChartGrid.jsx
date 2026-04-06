import BarCard        from './charts/BarCard'
import LineCard       from './charts/LineCard'
import PieCard        from './charts/PieCard'
import ScatterCard    from './charts/ScatterCard'
import AreaCard       from './charts/AreaCard'
import RadarCard      from './charts/RadarCard'
import StackedBarCard from './charts/StackedBarCard'
import ComposedCard   from './charts/ComposedCard'

const CHART_COMPONENTS = {
  bar:        BarCard,
  line:       LineCard,
  pie:        PieCard,
  scatter:    ScatterCard,
  area:       AreaCard,
  radar:      RadarCard,
  stackedBar: StackedBarCard,
  composed:   ComposedCard,
}

function ChartGrid({ charts, selectedCharts }) {
  const keys = selectedCharts || Object.keys(CHART_COMPONENTS)

  return (
    <div className="chart-grid">
      {keys.map((key, i) => {
        const Component = CHART_COMPONENTS[key]
        if (!Component) return null
        const isLast = i === keys.length - 1 && keys.length % 2 !== 0
        return (
          <div key={key} className={`chart-card${isLast ? ' full-width' : ''}`}>
            <Component config={charts[key]} />
          </div>
        )
      })}
    </div>
  )
}

export default ChartGrid
