import { useState, useCallback, useMemo } from 'react'
import Papa from 'papaparse'
import { addItem, getTotal, getItemCount, findItem } from './engine'
import { loadItems, saveItems, loadDashboard, saveDashboard, clearDashboard } from './storage'
import { analyzeColumns, prepareBarData, prepareLineData, preparePieData, prepareScatterData, prepareAreaData, prepareRadarData, prepareStackedBarData, prepareComposedData, filterRowsByDateRange } from './utils/analyzeData'
import FileUpload from './components/FileUpload'
import StatsBar from './components/StatsBar'
import ChartGrid from './components/ChartGrid'
import ChartPicker from './components/ChartPicker'
import './App.css'

function App() {
  const { fileName: savedFileName, dashData: savedDashData } = loadDashboard()
  const [fileName, setFileName] = useState(savedFileName)
  const [dashData, setDashData] = useState(savedDashData) // { analysis, charts }
  const [stats, setStats] = useState(loadItems)            // engine-managed column stats
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [columnFilter, setColumnFilter] = useState('')
  const [dateRange, setDateRange] = useState({ start: '', end: '' })
  const [showPicker, setShowPicker] = useState(false)
  const [selectedCharts, setSelectedCharts] = useState(null)

  const handleFile = useCallback((file) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const headers = meta.fields || []
        const analysis = analyzeColumns(headers, data)

        let newStats = []
        for (const col of analysis.numericCols) {
          newStats = addItem(newStats, col.name, parseFloat(col.mean.toFixed(2)), col.count)
        }
        saveItems(newStats)
        setStats(newStats)

        const nextDashData = {
          headers,
          rowCount: analysis.rows.length,
          analysis,
          charts: {
            bar:        prepareBarData(analysis),
            line:       prepareLineData(analysis),
            pie:        preparePieData(analysis),
            scatter:    prepareScatterData(analysis),
            area:       prepareAreaData(analysis),
            radar:      prepareRadarData(analysis),
            stackedBar: prepareStackedBarData(analysis),
            composed:   prepareComposedData(analysis),
          },
        }
        saveDashboard(file.name, nextDashData)
        setFileName(file.name)
        setDashData(nextDashData)
        setSelectedCharts(null)
        setShowPicker(true)
      },
    })
  }, [])

  const reset = () => {
    clearDashboard()
    setDashData(null)
    setFileName(null)
    setStats([])
    setShowPicker(false)
    setSelectedCharts(null)
    setDateRange({ start: '', end: '' })
  }

  const toggleDarkMode = () => {
    setIsDarkMode((d) => !d)
    setColumnFilter('')
  }

  const handleExport = () => {
    if (!dashData) return
    const csv = dashData.headers.join(',')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = (fileName || 'data').replace('.csv', '_export.csv')
    a.click()
    URL.revokeObjectURL(url)
  }

  const filteredStats = columnFilter
    ? stats.filter((item) =>
        item.name.toLowerCase().includes(columnFilter.toLowerCase())
      )
    : stats

  // Prefer dateCols from analysis; fall back to scanning cols for date-like values
  // (handles old cached dashData that predates date detection)
  const dateColName = dashData?.analysis?.dateCols?.[0]?.name
    ?? dashData?.analysis?.cols?.find(c => c.isDate)?.name
    ?? dashData?.analysis?.cols?.find(c => /date|time|day|month|year/i.test(c.name))?.name
    ?? null

  const activeCharts = useMemo(() => {
    if (!dashData) return null
    const { analysis } = dashData
    const filteredRows = filterRowsByDateRange(analysis.rows, dateColName, dateRange.start, dateRange.end)
    const filteredAnalysis = { ...analysis, rows: filteredRows }
    return {
      bar:        prepareBarData(filteredAnalysis),
      line:       prepareLineData(filteredAnalysis),
      pie:        preparePieData(filteredAnalysis),
      scatter:    prepareScatterData(filteredAnalysis),
      area:       prepareAreaData(filteredAnalysis),
      radar:      prepareRadarData(filteredAnalysis),
      stackedBar: prepareStackedBarData(filteredAnalysis),
      composed:   prepareComposedData(filteredAnalysis),
    }
  }, [dashData, dateColName, dateRange])

  return (
    <div className={`app${isDarkMode ? ' dark' : ''}`}>
      <header className="app-header">
        <div className="header-left">
          <h1>Data Dashboard</h1>
          {fileName && <span className="file-chip">{fileName}</span>}
        </div>
        <div className="header-actions">
          {dashData && !showPicker && (
            <button className="btn-dark-mode" onClick={() => setShowPicker(true)}>
              Change Charts
            </button>
          )}
          {dashData && (
            <button className="btn-export" onClick={handleExport}>
              Export CSV
            </button>
          )}
          <button className="btn-dark-mode" onClick={toggleDarkMode}>
            {isDarkMode ? 'Light Mode' : 'Dark Mode'}
          </button>
          {dashData && (
            <button className="btn-reset" onClick={reset}>
              Upload New File
            </button>
          )}
        </div>
      </header>

      {!dashData ? (
        <div className="upload-page">
          <FileUpload onFile={handleFile} />
        </div>
      ) : showPicker ? (
        <ChartPicker
          fileName={fileName}
          onConfirm={(keys) => { setSelectedCharts(keys); setShowPicker(false) }}
        />
      ) : (
        <main className="dashboard">
          <div className="filter-bar">
            <input
              className="column-filter"
              type="text"
              placeholder="Filter columns..."
              value={columnFilter}
              onChange={(e) => setColumnFilter(e.target.value)}
            />
            {dateColName && (
              <div className="date-range-filter">
                <label>Date range:</label>
                <input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange(r => ({ ...r, start: e.target.value }))}
                />
                <span>to</span>
                <input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange(r => ({ ...r, end: e.target.value }))}
                />
                {(dateRange.start || dateRange.end) && (
                  <button
                    className="btn-clear-dates"
                    onClick={() => setDateRange({ start: '', end: '' })}
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
          <StatsBar
            stats={filteredStats}
            rowCount={dashData.rowCount}
            colCount={dashData.headers.length}
          />
          <ChartGrid charts={activeCharts} selectedCharts={selectedCharts} />
        </main>
      )}
    </div>
  )
}

export default App
