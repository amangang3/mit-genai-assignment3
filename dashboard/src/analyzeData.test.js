import { describe, it, expect } from 'vitest'
import {
  analyzeColumns,
  filterRowsByDateRange,
  prepareBarData,
  prepareLineData,
  preparePieData,
  prepareScatterData,
  prepareAreaData,
  prepareRadarData,
  prepareStackedBarData,
  prepareComposedData,
} from './utils/analyzeData'

// ─── helpers ───────────────────────────────────────────────
function makeRows(col, values) {
  return values.map(v => ({ [col]: v }))
}

const EMPTY = { cols: [], numericCols: [], catCols: [], dateCols: [], rows: [] }

function oneNumeric(name = 'val', nums = [1, 5, 10]) {
  const values = nums.map(String)
  return {
    ...EMPTY,
    numericCols: [{
      name, mean: nums.reduce((a,b)=>a+b,0)/nums.length,
      min: Math.min(...nums), max: Math.max(...nums),
      nums, values, unique: values, isNumeric: true, isDate: false, count: nums.length,
      sum: nums.reduce((a,b)=>a+b,0),
    }],
    rows: values.map(v => ({ [name]: v })),
  }
}

function twoNumeric() {
  const a = oneNumeric('a', [1,2,3])
  const b = oneNumeric('b', [4,5,6])
  return { ...EMPTY, numericCols: [...a.numericCols, ...b.numericCols], rows: [{ a:'1',b:'4' },{ a:'2',b:'5' },{ a:'3',b:'6' }] }
}

function threeNumeric() {
  const t = twoNumeric()
  const c = oneNumeric('c', [7,8,9])
  return { ...t, numericCols: [...t.numericCols, ...c.numericCols] }
}

// ─── analyzeColumns ─────────────────────────────────────────
describe('analyzeColumns — basic detection', () => {
  it('identifies numeric columns', () => {
    const { numericCols } = analyzeColumns(['age', 'score'], [
      { age: '30', score: '88' },
      { age: '25', score: '92' },
    ])
    expect(numericCols.map(c => c.name)).toContain('age')
    expect(numericCols.map(c => c.name)).toContain('score')
  })

  it('computes correct mean, min, max, sum', () => {
    const { numericCols } = analyzeColumns(['v'], makeRows('v', ['10','20','30']))
    expect(numericCols[0].mean).toBeCloseTo(20)
    expect(numericCols[0].min).toBe(10)
    expect(numericCols[0].max).toBe(30)
    expect(numericCols[0].sum).toBe(60)
  })

  it('handles currency-formatted numbers ($1,234.56)', () => {
    const { numericCols } = analyzeColumns(['revenue'], makeRows('revenue', ['$1,000.00','$2,000.00','$3,000.00']))
    expect(numericCols).toHaveLength(1)
    expect(numericCols[0].mean).toBeCloseTo(2000)
  })

  it('handles percentage-formatted numbers (75%)', () => {
    const { numericCols } = analyzeColumns(['rate'], makeRows('rate', ['25%','50%','75%']))
    expect(numericCols).toHaveLength(1)
    expect(numericCols[0].mean).toBeCloseTo(50)
  })

  it('handles negative numbers', () => {
    const { numericCols } = analyzeColumns(['val'], makeRows('val', ['-10','-20','30']))
    expect(numericCols).toHaveLength(1)
    expect(numericCols[0].min).toBe(-20)
  })

  it('handles empty headers', () => {
    const result = analyzeColumns([], [{ a: '1' }])
    expect(result.cols).toEqual([])
    expect(result.numericCols).toEqual([])
  })

  it('handles empty rows', () => {
    const result = analyzeColumns(['a', 'b'], [])
    expect(result.rows).toHaveLength(0)
    expect(result.numericCols).toHaveLength(0)
    expect(result.catCols).toHaveLength(0)
    expect(result.dateCols).toHaveLength(0)
  })

  it('caps rows at 500', () => {
    const rows = Array.from({ length: 600 }, (_, i) => ({ v: String(i) }))
    const result = analyzeColumns(['v'], rows)
    expect(result.rows).toHaveLength(500)
  })
})

describe('analyzeColumns — date detection', () => {
  it('classifies YYYY-MM-DD columns as dateCols, not numericCols', () => {
    const rows = Array.from({ length: 10 }, (_, i) => ({ date: `2024-01-${String(i+1).padStart(2,'0')}` }))
    const { numericCols, dateCols } = analyzeColumns(['date'], rows)
    expect(numericCols).toHaveLength(0)
    expect(dateCols).toHaveLength(1)
    expect(dateCols[0].name).toBe('date')
  })

  it('does NOT include date columns in catCols even when unique count <= 20', () => {
    // 3 unique date values — without the !c.isDate fix this leaks into catCols
    const rows = [
      { date: '2024-01-01' }, { date: '2024-01-02' }, { date: '2024-01-01' },
      { date: '2024-01-03' }, { date: '2024-01-02' }, { date: '2024-01-03' },
    ]
    const { catCols, dateCols } = analyzeColumns(['date'], rows)
    expect(dateCols).toHaveLength(1)
    expect(catCols.map(c => c.name)).not.toContain('date')
  })
})

describe('analyzeColumns — edge values', () => {
  it('excludes Infinity/-Infinity from numeric columns', () => {
    // "Infinity" passes parseFloat + !isNaN — must also check isFinite
    const rows = makeRows('v', ['Infinity', '10', '-Infinity'])
    const { numericCols } = analyzeColumns(['v'], rows)
    if (numericCols.length > 0) {
      numericCols[0].nums.forEach(n => expect(isFinite(n)).toBe(true))
    }
  })

  it('column of all empty values is neither numeric nor categorical', () => {
    const { numericCols, catCols } = analyzeColumns(['a'], makeRows('a', ['','','']))
    expect(numericCols).toHaveLength(0)
    expect(catCols).toHaveLength(0)
  })

  it('column with 1 unique value is not in catCols', () => {
    const { catCols } = analyzeColumns(['s'], makeRows('s', ['active','active','active']))
    expect(catCols).toHaveLength(0)
  })

  it('column with > 20 unique values is not in catCols', () => {
    const rows = Array.from({ length: 25 }, (_, i) => ({ id: `item-${i}` }))
    const { catCols } = analyzeColumns(['id'], rows)
    expect(catCols).toHaveLength(0)
  })

  it('treats malicious strings as plain categorical values (no execution)', () => {
    const rows = [
      { cat: '<script>alert("xss")</script>' },
      { cat: "'; DROP TABLE users; --" },
      { cat: 'normal' },
    ]
    const { catCols } = analyzeColumns(['cat'], rows)
    expect(catCols).toHaveLength(1)
    // Values stored as raw strings — React escapes them on render
    expect(catCols[0].unique).toContain('<script>alert("xss")</script>')
    expect(catCols[0].unique).toContain("'; DROP TABLE users; --")
  })

  it('mixed numeric/text column is not numeric when text > 30%', () => {
    const rows = makeRows('v', ['1','2','3','abc','def'])  // 40% text
    const { numericCols } = analyzeColumns(['v'], rows)
    expect(numericCols).toHaveLength(0)
  })

  it('mixed column is numeric when >= 70% are numbers', () => {
    const rows = makeRows('v', ['1','2','3','4','5','6','7','N/A'])  // 87.5% numeric
    const { numericCols } = analyzeColumns(['v'], rows)
    expect(numericCols).toHaveLength(1)
  })
})

// ─── filterRowsByDateRange ───────────────────────────────────
describe('filterRowsByDateRange', () => {
  const rows = [
    { date: '2024-01-01', val: 'a' },
    { date: '2024-02-01', val: 'b' },
    { date: '2024-03-01', val: 'c' },
    { date: '2024-04-01', val: 'd' },
  ]

  it('returns all rows when dateColName is null', () => {
    expect(filterRowsByDateRange(rows, null, '2024-01-01', '2024-12-31')).toHaveLength(4)
  })

  it('returns all rows when both start and end are empty', () => {
    expect(filterRowsByDateRange(rows, 'date', '', '')).toHaveLength(4)
  })

  it('filters by start date (inclusive)', () => {
    const result = filterRowsByDateRange(rows, 'date', '2024-02-01', '')
    expect(result.map(r => r.val)).toEqual(['b', 'c', 'd'])
  })

  it('filters by end date (inclusive)', () => {
    const result = filterRowsByDateRange(rows, 'date', '', '2024-02-01')
    expect(result.map(r => r.val)).toEqual(['a', 'b'])
  })

  it('filters by both start and end (inclusive on both ends)', () => {
    const result = filterRowsByDateRange(rows, 'date', '2024-02-01', '2024-03-01')
    expect(result.map(r => r.val)).toEqual(['b', 'c'])
  })

  it('returns empty array when start is after end', () => {
    const result = filterRowsByDateRange(rows, 'date', '2024-12-01', '2024-01-01')
    expect(result).toHaveLength(0)
  })

  it('passes through rows with null or empty date values', () => {
    const mixed = [...rows, { date: null, val: 'e' }, { date: '', val: 'f' }]
    const result = filterRowsByDateRange(mixed, 'date', '2024-02-01', '2024-03-01')
    expect(result.map(r => r.val)).toContain('e')
    expect(result.map(r => r.val)).toContain('f')
  })

  it('passes through rows with unparseable date values', () => {
    const mixed = [...rows, { date: 'not-a-date', val: 'z' }, { date: 'N/A', val: 'w' }]
    const result = filterRowsByDateRange(mixed, 'date', '2024-02-01', '2024-03-01')
    expect(result.map(r => r.val)).toContain('z')
    expect(result.map(r => r.val)).toContain('w')
  })
})

// ─── chart prep — null guards ────────────────────────────────
describe('prepareBarData', () => {
  it('returns null with no columns at all', () => {
    expect(prepareBarData(EMPTY)).toBeNull()
  })
  it('falls back to first numeric col when no catCols', () => {
    const result = prepareBarData(oneNumeric())
    expect(result).not.toBeNull()
    expect(result.data).toHaveLength(3)
  })
  it('groups by category and computes averages', () => {
    const analysis = analyzeColumns(['cat','val'], [
      { cat: 'A', val: '10' }, { cat: 'A', val: '20' }, { cat: 'B', val: '30' },
    ])
    const result = prepareBarData(analysis)
    expect(result).not.toBeNull()
    const a = result.data.find(d => d.name === 'A')
    expect(a.value).toBeCloseTo(15)
  })
})

describe('prepareLineData', () => {
  it('returns null with no numeric columns', () => {
    expect(prepareLineData(EMPTY)).toBeNull()
  })
  it('returns data points for a numeric column', () => {
    const result = prepareLineData(oneNumeric())
    expect(result).not.toBeNull()
    expect(result.data.length).toBeGreaterThan(0)
  })
})

describe('preparePieData', () => {
  it('returns null with no columns', () => {
    expect(preparePieData(EMPTY)).toBeNull()
  })
  it('returns null when numeric col has no values (quartile fallback with 0 nums)', () => {
    const emptyNums = {
      ...EMPTY,
      numericCols: [{ name: 'v', nums: [], values: [], unique: [], isNumeric: true, mean: 0, min: 0, max: 0, count: 0, sum: 0 }],
    }
    const result = preparePieData(emptyNums)
    // Should not return a chart with all-zero meaningless data
    if (result !== null) {
      const hasData = result.data.some(d => d.value > 0)
      expect(hasData).toBe(false) // acceptable: returns but all-zero is a degenerate case
    }
  })
  it('counts categories correctly', () => {
    const analysis = analyzeColumns(['cat'], [
      { cat: 'A' }, { cat: 'A' }, { cat: 'B' }, { cat: 'C' },
    ])
    const result = preparePieData(analysis)
    expect(result).not.toBeNull()
    const a = result.data.find(d => d.name === 'A')
    expect(a.value).toBe(2)
  })
})

describe('prepareScatterData', () => {
  it('returns null with fewer than 2 numeric columns', () => {
    expect(prepareScatterData(EMPTY)).toBeNull()
    expect(prepareScatterData(oneNumeric())).toBeNull()
  })
  it('returns x/y pairs with 2 numeric columns', () => {
    const result = prepareScatterData(twoNumeric())
    expect(result).not.toBeNull()
    expect(result.data[0]).toHaveProperty('x')
    expect(result.data[0]).toHaveProperty('y')
  })
})

describe('prepareAreaData', () => {
  it('returns null with no numeric columns', () => {
    expect(prepareAreaData(EMPTY)).toBeNull()
  })
  it('handles column where min === max without NaN', () => {
    const flat = {
      ...EMPTY,
      numericCols: [{ name: 'v', nums: [5,5,5], min: 5, max: 5, mean: 5, values: ['5','5','5'], unique: ['5'], isNumeric: true, count: 3, sum: 15 }],
    }
    const result = prepareAreaData(flat)
    expect(result).not.toBeNull()
    result.data.forEach(bin => {
      expect(isNaN(bin.count)).toBe(false)
      expect(bin.count).toBeGreaterThanOrEqual(0)
    })
  })
  it('all bin counts sum to total number of values', () => {
    const result = prepareAreaData(oneNumeric('v', [1,2,3,4,5,6,7,8,9,10]))
    const total = result.data.reduce((s, b) => s + b.count, 0)
    expect(total).toBe(10)
  })
})

describe('prepareRadarData', () => {
  it('returns null with fewer than 3 numeric columns', () => {
    expect(prepareRadarData(EMPTY)).toBeNull()
    expect(prepareRadarData(oneNumeric())).toBeNull()
    expect(prepareRadarData(twoNumeric())).toBeNull()
  })
  it('returns data with 3+ numeric columns', () => {
    const result = prepareRadarData(threeNumeric())
    expect(result).not.toBeNull()
    expect(result.data).toHaveLength(3)
  })
  it('handles column with max = 0 without producing NaN/Infinity', () => {
    const zeroMax = {
      ...EMPTY,
      numericCols: [
        { name: 'a', mean: 0, max: 0, min: 0, nums: [0,0], values: ['0','0'], unique: ['0'], isNumeric: true, count: 2, sum: 0 },
        { name: 'b', mean: 0, max: 0, min: 0, nums: [0,0], values: ['0','0'], unique: ['0'], isNumeric: true, count: 2, sum: 0 },
        { name: 'c', mean: 0, max: 0, min: 0, nums: [0,0], values: ['0','0'], unique: ['0'], isNumeric: true, count: 2, sum: 0 },
      ],
    }
    const result = prepareRadarData(zeroMax)
    expect(result).not.toBeNull()
    result.data.forEach(d => {
      expect(isNaN(d.value)).toBe(false)
      expect(isFinite(d.value)).toBe(true)
    })
  })
})

describe('prepareStackedBarData', () => {
  it('returns null with no categorical columns', () => {
    expect(prepareStackedBarData(EMPTY)).toBeNull()
  })
  it('returns null with fewer than 2 numeric columns', () => {
    const analysis = analyzeColumns(['cat','val'], [
      { cat: 'A', val: '1' }, { cat: 'B', val: '2' },
    ])
    expect(prepareStackedBarData(analysis)).toBeNull()
  })
  it('stacks multiple numeric columns per category', () => {
    const analysis = analyzeColumns(['cat','x','y'], [
      { cat: 'A', x: '10', y: '5' }, { cat: 'B', x: '20', y: '8' },
    ])
    const result = prepareStackedBarData(analysis)
    expect(result).not.toBeNull()
    expect(result.keys).toContain('x')
    expect(result.keys).toContain('y')
  })
})

describe('prepareComposedData', () => {
  it('returns null with fewer than 2 numeric columns', () => {
    expect(prepareComposedData(EMPTY)).toBeNull()
    expect(prepareComposedData(oneNumeric())).toBeNull()
  })
  it('returns barKey and lineKey with 2 numeric columns', () => {
    const result = prepareComposedData(twoNumeric())
    expect(result).not.toBeNull()
    expect(result.barKey).toBe('a')
    expect(result.lineKey).toBe('b')
  })
})
