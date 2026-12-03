const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatMonth(d) {
  if (!d) return null
  const x = new Date(d)
  if (Number.isNaN(x.getTime())) return null
  return `${MONTHS[x.getMonth()]}-${x.getFullYear()}`
}

export function calculateAge(dob) {
  if (!dob) return null
  const dt = new Date(dob)
  if (Number.isNaN(dt.getTime())) return null
  return Math.floor((Date.now() - dt.getTime()) / 31557600000)
}

export function calculateAgeCategory(ageVal) {
  if (ageVal == null) return '–'
  if (ageVal <= 25) return '18–25'
  if (ageVal <= 35) return '26–35'
  return '36+'
}

export function calculateGrade(percentage) {
  if (percentage == null) return '–'
  if (percentage >= 80) return 'A'
  if (percentage >= 60) return 'B'
  if (percentage >= 40) return 'C'
  return 'D'
}

export function applyTrainingCalculations(record) {
  const pre = Number(record.pre_marks) || 0
  const mid = Number(record.mid_marks) || 0
  const post = Number(record.post_marks) || 0
  const total_marks = pre + mid + post
  const percentage = Math.round((total_marks / 4.5) * 10) / 10
  const grade = calculateGrade(percentage)
  return { ...record, total_marks, percentage, grade }
}

export function applyEnrollmentCalculations(record, existingCount = 0) {
  const age = calculateAge(record.dob)
  const age_category = calculateAgeCategory(age)
  const enrollment_no =
    record.enrollment_no || `NJS-2026-${String(existingCount + 1).padStart(5, '0')}`
  return { ...record, enrollment_no, age, age_category }
}

export function applyBatchCalculations(record) {
  return {
    ...record,
    start_month: record.start_date ? formatMonth(record.start_date) : null,
    end_month: record.end_date ? formatMonth(record.end_date) : null
  }
}

export function applyPlacementCalculations(record) {
  return {
    ...record,
    joining_month: record.joining_date ? formatMonth(record.joining_date) : null
  }
}
