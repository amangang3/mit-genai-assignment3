import { useState } from 'react'

const CHART_OPTIONS = [
  { key: 'bar',        label: 'Bar Chart',       desc: 'Compare averages across categories' },
  { key: 'line',       label: 'Line Chart',       desc: 'Show trends across rows' },
  { key: 'pie',        label: 'Pie Chart',        desc: 'Show proportions of a category' },
  { key: 'scatter',    label: 'Scatter Plot',     desc: 'Correlate two numeric columns' },
  { key: 'area',       label: 'Distribution',     desc: 'Histogram of value spread' },
  { key: 'radar',      label: 'Radar Chart',      desc: 'Multi-axis column profile' },
  { key: 'stackedBar', label: 'Stacked Bar',      desc: 'Stacked composition by category' },
  { key: 'composed',   label: 'Bar + Line',       desc: 'Two metrics side by side' },
]

const MAX = 5

function ChartPicker({ fileName, onConfirm }) {
  const defaultSelected = CHART_OPTIONS.slice(0, MAX).map(o => o.key)
  const [selected, setSelected] = useState(defaultSelected)

  const toggle = (key) => {
    setSelected(prev => {
      if (prev.includes(key)) return prev.filter(k => k !== key)
      if (prev.length >= MAX) return prev
      return [...prev, key]
    })
  }

  return (
    <div className="chart-picker-page">
      <div className="chart-picker-card">
        <div className="chart-picker-header">
          <h2>Choose your charts</h2>
          <p>Select exactly <strong>5</strong> charts to display for <em>{fileName}</em></p>
        </div>
        <div className="chart-picker-grid">
          {CHART_OPTIONS.map(({ key, label, desc }) => {
            const isSelected = selected.includes(key)
            const isDisabled = !isSelected && selected.length >= MAX
            return (
              <button
                key={key}
                className={`chart-option${isSelected ? ' selected' : ''}${isDisabled ? ' disabled' : ''}`}
                onClick={() => !isDisabled && toggle(key)}
                disabled={isDisabled}
              >
                <span className="chart-option-check">{isSelected ? '✓' : ''}</span>
                <span className="chart-option-label">{label}</span>
                <span className="chart-option-desc">{desc}</span>
              </button>
            )
          })}
        </div>
        <div className="chart-picker-footer">
          <span className="chart-picker-count">{selected.length} / {MAX} selected</span>
          <button
            className="btn-view-dashboard"
            disabled={selected.length !== MAX}
            onClick={() => onConfirm(selected)}
          >
            View Dashboard →
          </button>
        </div>
      </div>
    </div>
  )
}

export { CHART_OPTIONS }
export default ChartPicker
