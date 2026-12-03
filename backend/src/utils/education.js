import { calculateAge, calculateGrade } from './calculations.js'

export const EDUCATION_SKILLS = [
  ['reading', 'Reading'],
  ['writing', 'Writing'],
  ['speaking', 'Speaking'],
  ['confidence', 'Confidence'],
  ['understanding', 'Understanding'],
  ['critical_thinking', 'Critical Thinking']
]

const hasVal = v => v !== undefined && v !== null && String(v).trim() !== ''
const hasNum = v => v !== undefined && v !== null && v !== '' && !Number.isNaN(Number(v))

function toPct(obtained, total) {
  if (!hasNum(obtained) || !hasNum(total) || Number(total) <= 0) return null
  return Math.round((Number(obtained) / Number(total)) * 1000) / 10
}

export function computeEducationStats(s = {}) {
  const age = calculateAge(s.date_of_birth)
  const pre_percentage = toPct(s.pre_obtained_marks, s.pre_total_marks)
  const pre_grade = pre_percentage != null ? calculateGrade(pre_percentage) : '–'
  const post_percentage = toPct(s.post_obtained_marks, s.post_total_marks)
  const post_grade = post_percentage != null ? calculateGrade(post_percentage) : '–'
  const improvement =
    pre_percentage != null && post_percentage != null
      ? Math.round((post_percentage - pre_percentage) * 10) / 10
      : null

  const skill_changes = {}
  for (const [k] of EDUCATION_SKILLS) {
    const pre = s[`pre_${k}`]
    const post = s[`post_${k}`]
    skill_changes[k] = hasNum(pre) && hasNum(post) ? Number(post) - Number(pre) : null
  }

  const sec1Complete = [
    s.center_id,
    s.school_no,
    s.gr_no,
    s.application_date,
    s.class_selected,
    s.student_name,
    s.gender,
    s.date_of_birth
  ].every(hasVal)

  const sec2Complete = [s.present_address, s.permanent_address, s.contact_no].every(hasVal)

  const sec3Complete =
    pre_percentage != null && EDUCATION_SKILLS.every(([k]) => hasNum(s[`pre_${k}`]))
  const sec4Complete =
    post_percentage != null && EDUCATION_SKILLS.every(([k]) => hasNum(s[`post_${k}`]))

  const sections_completed = [sec1Complete, sec2Complete, sec3Complete, sec4Complete].filter(
    Boolean
  ).length

  let status = 'Draft'
  if (sec1Complete && sec2Complete) {
    status = sec4Complete ? 'Complete' : 'Post-test pending'
  }

  return {
    age,
    pre_percentage,
    pre_grade,
    post_percentage,
    post_grade,
    improvement,
    skill_changes,
    sections_completed,
    status
  }
}

export function hydrateEducationStudent(s) {
  if (!s) return null
  return { ...s, ...computeEducationStats(s) }
}
