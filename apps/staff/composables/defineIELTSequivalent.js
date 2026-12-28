const BAND_KEYS = ['Listening', 'Reading', 'Speaking', 'Writing']

// Step 1 placeholder map: other tests -> IELTS equivalent (replace with tbl_misc later)
const IELTS_CONVERSION_TABLE = {
  PTE: [
    { min: 58, ielts: 6.5 },
    { min: 50, ielts: 6.0 },
    { min: 42, ielts: 5.5 },
    { min: 36, ielts: 5.0 },
    { min: 30, ielts: 4.5 },
    { min: 23, ielts: 4.0 },
    { min: 0,  ielts: 3.5 }
  ],
  TOEFL: [
    { min: 79, ielts: 6.5 },
    { min: 60, ielts: 6.0 },
    { min: 46, ielts: 5.5 },
    { min: 35, ielts: 5.0 },
    { min: 32, ielts: 4.5 },
    { min: 0,  ielts: 4.0 }
  ]
}

// Step 2 placeholder rules: IELTS equivalent -> EAP level (ordered highest -> lowest)
const DEFAULT_IELTS_TO_EAP = [
  { level: 'EAP5', minOverall: 6.0, minBands: { Listening: 5.5, Reading: 5.5, Speaking: 5.5, Writing: 5.5 } },
  { level: 'EAP4', minOverall: 5.5, minBands: { Listening: 5.0, Reading: 5.0, Speaking: 5.0, Writing: 5.0 } },
  { level: 'EAP3', minOverall: 5.0, minBands: { Listening: 4.5, Reading: 4.5, Speaking: 4.5, Writing: 4.5 } },
  { level: 'EAP2', minOverall: 4.5, minBands: { Listening: 4.0, Reading: 4.0, Speaking: 4.0, Writing: 4.0 } },
  { level: 'EAP1', minOverall: 0,   minBands: {} }
]

// [MODIFIED] Renamed composable export to defineIELTSequivalent
export function defineIELTSequivalent() {
  function getLatestTest(student) {
    return student?.obj_english?.Current ?? student?.obj_english?.AtEntry ?? null
  }

  function hasRetake(student) {
    const c = student?.obj_english?.Current
    const e = student?.obj_english?.AtEntry
    return Boolean(c && e && c.Score !== e.Score)
  }

  function convertScoreToIelts(testName, rawScore, conversionTable = IELTS_CONVERSION_TABLE) {
    const num = Number(rawScore ?? 0)
    if (testName === 'IELTS') return num
    const table = conversionTable[testName]
    if (!table?.length) return num
    const hit = table.find((row) => num >= row.min)
    return hit ? hit.ielts : 0
  }

  function toIeltsEquivalent(test, conversionTable = IELTS_CONVERSION_TABLE) {
    if (!test) return null
    const testName = test.TestName
    return {
      sourceTest: testName,
      Score: convertScoreToIelts(testName, test.Score, conversionTable),
      Listening: convertScoreToIelts(testName, test.Listening, conversionTable),
      Reading: convertScoreToIelts(testName, test.Reading, conversionTable),
      Speaking: convertScoreToIelts(testName, test.Speaking, conversionTable),
      Writing: convertScoreToIelts(testName, test.Writing, conversionTable)
    }
  }

  function meetsBandThresholds(ieltsTest, minBands = {}) {
    return BAND_KEYS.filter((band) => {
      const min = minBands[band]
      if (min == null) return false
      return Number(ieltsTest?.[band] ?? 0) < min
    })
  }

  function mapIeltsToEapLevel(ieltsTest, rules = DEFAULT_IELTS_TO_EAP) {
    if (!ieltsTest || !rules?.length) return { level: 'EAP1', limitingBands: [] }

    const overall = Number(ieltsTest.Score ?? 0)
    const overallMatch = rules.find((r) => overall >= r.minOverall)
    const matched = rules.find(
      (r) => overall >= r.minOverall && meetsBandThresholds(ieltsTest, r.minBands).length === 0
    ) ?? rules[rules.length - 1]

    const limitingBands = overallMatch && overallMatch.level !== matched.level
      ? meetsBandThresholds(ieltsTest, overallMatch.minBands)
      : []

    return {
      level: matched.level,
      limitingBands
    }
  }

  return {
    getLatestTest,
    hasRetake,
    toIeltsEquivalent,
    mapIeltsToEapLevel
  }
}
