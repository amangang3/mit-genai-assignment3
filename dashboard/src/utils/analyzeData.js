

const MAX_ROWS = 500
const CHART_POINTS = 80
const SCATTER_POINTS = 150

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}(T.*)?$|^\d{1,2}\/\d{1,2}\/\d{4}$|^\d{1,2}-\d{1,2}-\d{4}$/

function looksLikeDateCol(values) {
  const sample = values.filter(v => v !== '' && v != null).slice(0, 30)
  if (sample.length === 0) return false
  const matches = sample.filter(v => DATE_REGEX.test(String(v).trim())).length
  return matches / sample.length > 0.7
}

export function filterRowsByDateRange(rows, dateColName, startDate, endDate) {
  if (!dateColName || (!startDate && !endDate)) return rows
  const start = startDate ? new Date(startDate) : null
  const end   = endDate   ? new Date(endDate)   : null
  return rows.filter(row => {
    const val = row[dateColName]
    if (val == null || val === '') return true
    const d = new Date(String(val).trim())
    if (isNaN(d)) return true
    if (start && d < start) return false
    if (end   && d > end)   return false
    return true
  })
}

export function analyzeColumns(headers, rows) {
  const limited = rows.slice(0, MAX_ROWS)

  const cols = headers.map((header) => {
    const rawValues = limited.map((r) => r[header])
    const values = rawValues.filter((v) => v !== '' && v != null)
    const nums = values
      .map((v) => parseFloat(String(v).replace(/[$,%]/g, '').replace(/,/g, '')))
      .filter((v) => !isNaN(v) && isFinite(v))

    const isDate = looksLikeDateCol(values)
    const isNumeric = !isDate && nums.length > 0 && nums.length / values.length > 0.7
    const unique = [...new Set(values)]
    const mean = nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0

    return {
      name: header,
      isNumeric,
      isDate,
      values,
      nums,
      unique,
      mean,
      sum: nums.reduce((a, b) => a + b, 0),
      min: nums.length > 0 ? Math.min(...nums) : 0,
      max: nums.length > 0 ? Math.max(...nums) : 0,
      count: values.length,
    }
  })

  const numericCols = cols.filter((c) => c.isNumeric)
  const catCols = cols.filter(
    (c) => !c.isNumeric && !c.isDate && c.unique.length >= 2 && c.unique.length <= 20
  )
  const dateCols = cols.filter((c) => c.isDate)

  return { cols, numericCols, catCols, dateCols, rows: limited }
}


export function prepareBarData(analysis) {
  const { catCols, numericCols, rows } = analysis

  if (catCols.length > 0 && numericCols.length > 0) {
    const catCol = catCols[0]
    const numCol = numericCols[0]

    const groups = {}
    rows.forEach((row) => {
      const cat = row[catCol.name]
      const num = parseFloat(String(row[numCol.name]).replace(/[$,%,]/g, ''))
      if (cat && !isNaN(num)) {
        if (!groups[cat]) groups[cat] = { sum: 0, count: 0 }
        groups[cat].sum += num
        groups[cat].count++
      }
    })

    return {
      data: Object.entries(groups)
        .map(([name, { sum, count }]) => ({
          name,
          value: parseFloat((sum / count).toFixed(2)),
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 12),
      xKey: 'name',
      yKey: 'value',
      title: `${numCol.name} by ${catCol.name}`,
      yLabel: `Avg ${numCol.name}`,
    }
  }

  if (numericCols.length > 0) {
    const col = numericCols[0]
    return {
      data: rows.slice(0, 15).map((row, i) => ({
        name: `#${i + 1}`,
        value: parseFloat(String(row[col.name]).replace(/[$,%,]/g, '')) || 0,
      })),
      xKey: 'name',
      yKey: 'value',
      title: col.name,
      yLabel: col.name,
    }
  }
  return null
}

export function prepareLineData(analysis) {
  const { numericCols, rows } = analysis
  if (numericCols.length === 0) return null

  const col = numericCols[0]
  const step = Math.max(1, Math.floor(rows.length / CHART_POINTS))

  return {
    data: rows
      .filter((_, i) => i % step === 0)
      .map((row, i) => ({
        index: i * step + 1,
        value: parseFloat(String(row[col.name]).replace(/[$,%,]/g, '')) || 0,
      })),
    xKey: 'index',
    yKey: 'value',
    title: `${col.name} — Row Trend`,
    yLabel: col.name,
    xLabel: 'Row',
  }
}

export function preparePieData(analysis) {
  const { catCols, numericCols, rows } = analysis

  const goodCat =
    catCols.find((c) => c.unique.length >= 2 && c.unique.length <= 8) || catCols[0]

  if (goodCat) {
    const counts = {}
    rows.forEach((row) => {
      const val = row[goodCat.name]
      if (val != null && val !== '') counts[val] = (counts[val] || 0) + 1
    })
    return {
      data: Object.entries(counts)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8),
      title: `${goodCat.name} Breakdown`,
    }
  }

  if (numericCols.length > 0) {
    const col = numericCols[0]
    const sorted = [...col.nums].sort((a, b) => a - b)
    const q = Math.floor(sorted.length / 4)
    return {
      data: [
        { name: 'Bottom 25%', value: q },
        { name: 'Q2',         value: q },
        { name: 'Q3',         value: q },
        { name: 'Top 25%',    value: sorted.length - 3 * q },
      ],
      title: `${col.name} — Quartiles`,
    }
  }
  return null
}

export function prepareScatterData(analysis) {
  const { numericCols, rows } = analysis
  if (numericCols.length < 2) return null

  const colX = numericCols[0]
  const colY = numericCols[1]
  const step = Math.max(1, Math.floor(rows.length / SCATTER_POINTS))

  return {
    data: rows
      .filter((_, i) => i % step === 0)
      .map((row) => ({
        x: parseFloat(String(row[colX.name]).replace(/[$,%,]/g, '')) || 0,
        y: parseFloat(String(row[colY.name]).replace(/[$,%,]/g, '')) || 0,
      }))
      .filter((p) => !isNaN(p.x) && !isNaN(p.y)),
    title: `${colX.name} vs ${colY.name}`,
    xLabel: colX.name,
    yLabel: colY.name,
  }
}

export function prepareAreaData(analysis) {
  const { numericCols } = analysis
  const col = numericCols.length >= 2 ? numericCols[1] : numericCols[0]
  if (!col) return null

  const BIN_COUNT = 14
  const range = col.max - col.min || 1
  const binSize = range / BIN_COUNT

  const bins = Array.from({ length: BIN_COUNT }, (_, i) => {
    const lo = col.min + i * binSize
    const hi = lo + binSize
    return { range: `${lo.toFixed(1)}`, count: 0 }
  })

  col.nums.forEach((v) => {
    const idx = Math.min(Math.floor((v - col.min) / binSize), BIN_COUNT - 1)
    if (idx >= 0) bins[idx].count++
  })

  return {
    data: bins,
    xKey: 'range',
    yKey: 'count',
    title: `${col.name} — Distribution`,
    yLabel: 'Count',
    xLabel: col.name,
  }
}

export function prepareRadarData(analysis) {
  const { numericCols } = analysis
  if (numericCols.length < 3) return null
  const cols = numericCols.slice(0, 6)
  return {
    data: cols.map(c => ({
      subject: c.name,
      value: c.max > 0 ? parseFloat(((c.mean / c.max) * 100).toFixed(1)) : 0,
      fullMark: 100,
    })),
    title: 'Column Profiles (mean as % of max)',
  }
}

export function prepareStackedBarData(analysis) {
  const { catCols, numericCols, rows } = analysis
  if (catCols.length === 0 || numericCols.length < 2) return null
  const catCol = catCols[0]
  const numCols = numericCols.slice(0, 3)
  const groups = {}
  rows.forEach(row => {
    const cat = row[catCol.name]
    if (!cat) return
    if (!groups[cat]) groups[cat] = { name: cat }
    numCols.forEach(nc => {
      const v = parseFloat(String(row[nc.name]).replace(/[$,%]/g, '').replace(/,/g, ''))
      if (!isNaN(v)) groups[cat][nc.name] = (groups[cat][nc.name] || 0) + v
    })
  })
  return {
    data: Object.values(groups).slice(0, 12),
    keys: numCols.map(c => c.name),
    xKey: 'name',
    title: `${catCol.name} — Stacked Comparison`,
  }
}

export function prepareComposedData(analysis) {
  const { catCols, numericCols, rows } = analysis
  if (numericCols.length < 2) return null
  const barCol = numericCols[0]
  const lineCol = numericCols[1]
  const catCol = catCols[0]
  if (catCol) {
    const groups = {}
    rows.forEach(row => {
      const cat = row[catCol.name]
      const bv = parseFloat(String(row[barCol.name]).replace(/[$,%]/g, '').replace(/,/g, ''))
      const lv = parseFloat(String(row[lineCol.name]).replace(/[$,%]/g, '').replace(/,/g, ''))
      if (cat && !isNaN(bv) && !isNaN(lv)) {
        if (!groups[cat]) groups[cat] = { bar: 0, line: 0, count: 0 }
        groups[cat].bar += bv
        groups[cat].line += lv
        groups[cat].count++
      }
    })
    return {
      data: Object.entries(groups).map(([name, { bar, line, count }]) => ({
        name,
        [barCol.name]: parseFloat((bar / count).toFixed(2)),
        [lineCol.name]: parseFloat((line / count).toFixed(2)),
      })).slice(0, 12),
      barKey: barCol.name,
      lineKey: lineCol.name,
      xKey: 'name',
      title: `${barCol.name} & ${lineCol.name} by ${catCol.name}`,
    }
  }
  return {
    data: rows.slice(0, 20).map((row, i) => ({
      name: `#${i + 1}`,
      [barCol.name]: parseFloat(String(row[barCol.name]).replace(/[$,%]/g, '').replace(/,/g, '')) || 0,
      [lineCol.name]: parseFloat(String(row[lineCol.name]).replace(/[$,%]/g, '').replace(/,/g, '')) || 0,
    })),
    barKey: barCol.name,
    lineKey: lineCol.name,
    xKey: 'name',
    title: `${barCol.name} & ${lineCol.name}`,
  }
}
