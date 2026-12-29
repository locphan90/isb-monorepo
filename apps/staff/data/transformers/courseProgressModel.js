// Báo cáo Progress (Create Course > nút Progress). Chỉ có hàm thuần: nhận dữ liệu đã đọc, trả các dòng Excel.
const str = (v) => String(v ?? '').trim()

export const NO_STUDENT = 'No Student Enrolled'

// 'YYYYQn': ưu tiên obj_json.Q của khóa (nhận '2026Q4', 'Q4/2026', 'Q426'), không có thì suy từ start_date
export const courseQuarter = (course) => {
  const q = str(course.obj_json?.Q).toUpperCase().replace(/\s+/g, '')
  let m = /^(\d{4})[-_/]?Q([1-4])$/.exec(q)
  if (m) return `${m[1]}Q${m[2]}`
  if ((m = /^Q([1-4])[-_/]?(\d{4})$/.exec(q))) return `${m[2]}Q${m[1]}`
  if ((m = /^Q([1-4])(\d{2})$/.exec(q))) return `20${m[2]}Q${m[1]}`
  const d = /^(\d{4})-(\d{2})/.exec(str(course.start_date))
  return d ? `${d[1]}Q${Math.ceil(Number(d[2]) / 3)}` : ''
}

// Báo cáo chỉ lấy khóa i_status 1 và 2 (trống coi là 1); 0 (đã hủy) không lấy. 2 = Completed, 1 = Enrolled
export const courseStatus = (course) => Number(course.i_status ?? 1)
export const isProgressCourse = (course) => [1, 2].includes(courseStatus(course))

export const isEapCourse = (course) => str(course.subject).toUpperCase().startsWith('EAP')

// Môn của khóa trong tbl_subject: theo mã ở đầu tên khóa (<mã môn>_Q...), không thấy thì theo cột subject
const findSubject = (course, subjects) => {
  const name = str(course.course_name).toUpperCase()
  const subject = str(course.subject).toUpperCase()
  return (
    subjects.find((s) => str(s.subj_code) && name.startsWith(`${str(s.subj_code).toUpperCase()}_Q`)) ??
    subjects.find((s) => subject && [s.subj_code, s.obj_json?.SubjName].some((v) => str(v).toUpperCase() === subject))
  )
}

// grades: [{ course_id, mssv }] ; klassByMssv: Map mssv -> Klass (sinh viên đã xóa không có trong Map)
export const buildProgressRows = ({ courses, subjects, grades, klassByMssv }) => {
  const studentsOf = new Map()
  for (const g of grades) {
    if (!klassByMssv.has(g.mssv)) continue
    if (!studentsOf.has(g.course_id)) studentsOf.set(g.course_id, new Set())
    studentsOf.get(g.course_id).add(g.mssv)
  }

  const rows = []
  for (const c of courses) {
    const students = [...(studentsOf.get(c.id) ?? [])]
    if (!isProgressCourse(c)) continue

    const subject = findSubject(c, subjects)?.obj_json ?? {}
    const base = {
      course: str(c.course_name),
      unitType: str(subject.Type),
      stage: subject.Stage ?? '',
      progress: courseStatus(c) === 2 ? 'Completed' : 'Enrolled',
      lecturer: (Array.isArray(c.obj_lecturer) ? c.obj_lecturer : []).map((l) => str(l?.name) || str(l?.email)).filter(Boolean).join(', '),
      q: str(c.obj_json?.Q) || courseQuarter(c),
      pic: str(c.pic ?? c.obj_json?.pic),
    }
    if (!students.length) {
      rows.push({ ...base, klass: NO_STUDENT, count: 0 })
      continue
    }
    const byKlass = new Map()
    for (const m of students) byKlass.set(klassByMssv.get(m), (byKlass.get(klassByMssv.get(m)) ?? 0) + 1)
    for (const [klass, count] of byKlass) rows.push({ ...base, klass, count })
  }
  return rows.sort((a, b) => a.course.localeCompare(b.course) || a.klass.localeCompare(b.klass))
}
