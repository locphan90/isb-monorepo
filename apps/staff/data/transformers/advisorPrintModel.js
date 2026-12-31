// Hàm THUẦN cho các mẫu in của Student Advisor: gộp điểm theo module, dựng dữ liệu từng mẫu, đặt tên file.
// Không import Vue / Nuxt / Supabase (import tương đối PHẢI có đuôi .js để chạy thử bằng Node).
import { SPECIAL_GRADES, GRADE_SCALE_NOTE } from '../schemas/advisorPrintSchema.js'
import { asciiName } from './applicationDocs.js'

const str = (v) => String(v ?? '').trim()
const low = (v) => str(v).toLowerCase()
const round = (v, d = 2) => Math.round((v + Number.EPSILON) * 10 ** d) / 10 ** d
const isAcademic = (s) => low(s?.type) === 'academic'

export const calcGrade = (mark) => {
  if (mark === null || mark === undefined) return ''
  return mark >= 85 ? 'HD' : mark >= 75 ? 'D' : mark >= 65 ? 'C' : mark >= 50 ? 'P' : 'F'
}

// Điểm môn = A1 + A2 + A3 + A4 (ô trống tính 0; cả 4 ô trống thì chưa có điểm) — giống báo cáo Grades
export const totalScore = (objResult) => {
  const values = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9']
    .map((k) => str(objResult?.[k]))
    .filter((v) => /^-?\d+(\.\d+)?$/.test(v))
    .map(Number)
  return values.length ? round(values.reduce((a, b) => a + b, 0)) : null
}

// tbl_subject của domain -> danh mục theo mã môn. Một mã có ở nhiều program thì ưu tiên program của sinh viên.
const buildCatalog = (subjectRows, prg) => {
  const map = new Map()
  for (const r of subjectRows) {
    const code = low(r.subj_code)
    if (!code) continue
    if (map.has(code) && low(r.prg) !== low(prg)) continue
    map.set(code, {
      code: str(r.subj_code),
      name: str(r.obj_json?.SubjName) || str(r.subj_code),
      type: str(r.obj_json?.Type),
      module: str(r.obj_json?.Module),
      credit: str(r.obj_json?.Credit), // form Subjects chưa có ô này: để trống nếu không có
    })
  }
  return map
}

// Mã môn của khóa = phần trước '_Q' của course_name; khóa đặt tên tay thì dò theo tên môn (cột subject)
const findSubject = (catalog, course) => {
  const m = /^(.+?)_Q/i.exec(str(course.course_name))
  if (m && catalog.has(low(m[1]))) return catalog.get(low(m[1]))
  return [...catalog.values()].find((s) => low(s.name) === low(course.subject)) || null
}

// Lần học mới nhất đứng sau (theo ngày bắt đầu khóa rồi id khóa)
const byAttempt = (a, b) => a.start.localeCompare(b.start) || a.courseId - b.courseId

// gradeRows: dòng tbl_grade đang dùng của MỘT sinh viên; courseRows: tbl_course đang dùng tương ứng.
// -> { units: [{ name, credit, mark, grade, academic, start }], warnings: [] }
export const buildUnits = ({ gradeRows, courseRows, subjectRows, prg, combine = true }) => {
  const warnings = []
  const catalog = buildCatalog(subjectRows, prg)
  const courses = new Map(courseRows.map((c) => [String(c.id), c]))

  let unlinked = 0
  const attempts = new Map() // mã môn (hoặc tên khóa) -> các lần học
  for (const g of gradeRows) {
    const course = courses.get(String(g.course_id))
    if (!course) { unlinked += 1; continue }
    const subject = findSubject(catalog, course)
    if (!subject) warnings.push(`Course ${course.course_name}: subject not found in the Subject list (its type is unknown).`)
    const key = subject ? low(subject.code) : low(course.subject || course.course_name)
    const coef = course.coef === null || course.coef === undefined ? 1 : round(Number(course.coef), 4)
    const item = {
      subject: subject || { code: '', name: str(course.subject) || str(course.course_name), type: '', module: '', credit: '' },
      courseId: Number(course.id),
      start: str(course.start_date),
      coef,
      score: totalScore(g.obj_json?.objResult),
      grade: str(g.obj_json?.Grade).toUpperCase(),
    }
    if (!attempts.has(key)) attempts.set(key, [])
    attempts.get(key).push(item)
  }
  if (unlinked) {
    warnings.push(`${unlinked} grade record(s) are not linked to an active course and are NOT included.`)
  }

  // Mỗi môn lấy lần học mới nhất CÓ KẾT QUẢ; chưa lần nào có thì lấy lần mới nhất
  const picked = [...attempts.values()].map((list) => {
    list.sort(byAttempt)
    return [...list].reverse().find((i) => i.score !== null || i.grade) || list[list.length - 1]
  })

  // Module có ít nhất một môn hệ số < 1 thì gộp thành một dòng
  const merged = new Set(combine ? picked.filter((i) => i.coef < 1 && i.subject.module).map((i) => i.subject.module) : [])

  const units = []
  for (const item of picked) {
    if (merged.has(item.subject.module)) continue
    const s = item.subject
    if (combine && item.coef < 1) {
      warnings.push(`${s.name}: coefficient ${item.coef} but the subject has no Module, so its mark cannot be calculated.`)
      units.push({ name: s.name, credit: s.credit, mark: null, grade: '', academic: isAcademic(s), start: item.start })
      continue
    }
    units.push({
      name: s.name, credit: s.credit, mark: item.score,
      grade: item.grade || calcGrade(item.score),
      academic: isAcademic(s), start: item.start,
    })
  }

  for (const moduleName of merged) {
    const parts = picked.filter((i) => i.subject.module === moduleName)
    const members = [...catalog.values()].filter((s) => s.module === moduleName)
    const academics = members.filter(isAcademic)
    // Tên dòng = tên môn type Academic của module
    let head = academics.length === 1 ? academics[0] : null
    if (!head) {
      head = [...parts].sort((a, b) => b.coef - a.coef)[0].subject
      warnings.push(`Module ${moduleName} should have exactly one Academic subject (found ${academics.length}); using "${head.name}".`)
    }

    const coefSum = round(parts.reduce((s, p) => s + p.coef, 0), 4)
    const complete = parts.length === 2 && coefSum === 1 && parts.every((p) => p.score !== null)
    const special = parts.map((p) => p.grade).find((g) => SPECIAL_GRADES.includes(g)) || ''
    const mark = complete ? round(parts.reduce((s, p) => s + p.score * p.coef, 0)) : null

    if (!complete && parts.some((p) => p.score !== null)) {
      const why = parts.length !== 2 ? 'the student is not enrolled in exactly 2 subjects of the module'
        : coefSum !== 1 ? `the coefficients add up to ${coefSum}, not 1`
          : 'one subject has no mark yet'
      warnings.push(`${head.name} (module ${moduleName}): no combined mark because ${why}.`)
    }
    if (special) warnings.push(`${head.name}: a component has grade ${special}; the combined grade is shown as ${special}.`)

    units.push({
      name: head.name, credit: head.credit, mark,
      grade: special || calcGrade(mark),
      academic: academics.length > 0,
      start: parts.map((p) => p.start).sort()[0] || '',
    })
  }

  units.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name))
  return { units, warnings }
}

// ── Định dạng ──────────────────────────────────────────────────────────────────────────────────
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// 'YYYY-MM-DD...' hoặc 'DD/MM/YYYY' -> [y, m, d]; không đọc được thì null
const dateParts = (v) => {
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(str(v))
  if (m) return [m[1], Number(m[2]), Number(m[3])]
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(str(v))
  return m ? [m[3], Number(m[2]), Number(m[1])] : null
}
const pad = (n) => String(n).padStart(2, '0')
export const dateVN = (v) => { const p = dateParts(v); return p ? `${pad(p[2])}/${pad(p[1])}/${p[0]}` : str(v) }
export const dateEN = (v) => { const p = dateParts(v); return p && MONTHS[p[1] - 1] ? `${MONTHS[p[1] - 1]} ${pad(p[2])}, ${p[0]}` : str(v) }
const gender = (v, vn) => {
  if (/^(m|male|nam)$/i.test(str(v))) return vn ? 'Nam' : 'Male'
  if (/^(f|female|nữ|nu)$/i.test(str(v))) return vn ? 'Nữ' : 'Female'
  return str(v)
}
const money = (v) => (str(v) !== '' && Number.isFinite(Number(v)) ? Number(v).toLocaleString('en-US') : str(v))
const ticked = (group) => Object.entries(group || {}).filter(([, v]) => v === true).map(([k]) => k).join(', ')

export const printFileName = (docKey, mssv, fullName) =>
  `${[docKey, asciiName(mssv), asciiName(fullName)].filter(Boolean).join('_')}.pdf`

// Trường bắt buộc còn trống -> cảnh báo trước khi in
const missing = (fields) => {
  const names = Object.entries(fields).filter(([, v]) => !str(v)).map(([k]) => k)
  return names.length ? [`Missing in the student profile: ${names.join(', ')}.`] : []
}

// ── Bảng điểm ──────────────────────────────────────────────────────────────────────────────────
export const buildTranscript = (doc, { profile, unitResult, today }) => {
  const hasResult = (u) => u.mark !== null || !!u.grade
  const rows = unitResult.units.filter((u) =>
    doc.scope === 'marked' ? hasResult(u) : doc.scope === 'academic' ? u.academic : true)
  const warnings = [
    ...unitResult.warnings,
    ...missing({ 'Full Name': profile.FullName, 'Date of Birth': profile.DOB, 'ID Number': profile.IDNo }),
  ]
  if (!rows.length) warnings.push('There is no unit to list in this record.')
  return {
    warnings,
    model: {
      type: 'transcript',
      title: doc.title,
      date: dateEN(today),
      fullName: str(profile.FullName),
      idNo: str(profile.IDNo),
      dob: dateEN(profile.DOB),
      program: doc.hideProgramRows ? null : { label: doc.programLabel, value: doc.program },
      rows: rows.map((u, i) => [
        String(i + 1), u.name, u.credit,
        u.mark === null ? '' : String(u.mark),
        u.grade,
        doc.enrolled && !hasResult(u) ? 'Enrolled' : '',
      ]),
      signer: doc.signer,
      scaleNote: GRADE_SCALE_NOTE,
    },
  }
}

// ── Giấy chứng nhận (theo 3 file .docx mẫu) ────────────────────────────────────────────────────
const HEADER_EN = {
  left: [['UNIVERSITY OF ECONOMICS HO CHI MINH CITY', false], ['INTERNATIONAL EDUCATION INSTITUTE', true]],
  right: [['THE SOCIALIST REPUBLIC OF VIETNAM', true], ['Independence - Freedom - Happiness', true]],
}
const HEADER_VN = {
  left: [['ĐẠI HỌC KINH TẾ', false], ['THÀNH PHỐ HỒ CHÍ MINH', false], ['VIỆN ĐÀO TẠO QUỐC TẾ', true]],
  right: [['CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', true], ['Độc lập - Tự do - Hạnh phúc', true]],
}

export const buildCertificate = (doc, { profile, mssv, today, unitResult }) => {
  const vn = doc.variant === 'vn'
  const p = profile
  const klass = str(p.NienKhoa) || str(p.Klass)
  const warnings = missing({
    'Full Name': p.FullName, Gender: p.Gender, 'Date of Birth': p.DOB, 'ID Number': p.IDNo, 'ID Issue Date': p.DOI,
    ...(vn ? { Class: klass } : {}),
  })

  let model
  if (vn) {
    const [y, m, d] = dateParts(today)
    model = {
      header: HEADER_VN,
      date: `TP. Hồ Chí Minh, ngày ${pad(d)} tháng ${pad(m)} năm ${y}`,
      title: 'GIẤY CHỨNG NHẬN',
      subtitle: ['VIỆN TRƯỞNG VIỆN ĐÀO TẠO QUỐC TẾ', 'CHỨNG NHẬN'],
      fields: [
        [['Học viên:', str(p.FullName)], ['Ngày sinh:', dateVN(p.DOB)]],
        [['Giới tính:', gender(p.Gender, true)], ['Mã số HV:', str(mssv)]],
        [['Số CCCD:', str(p.IDNo)], ['Ngày cấp:', dateVN(p.DOI)]],
        [['Khoá:', klass], null],
      ],
      paragraphs: [
        'Hiện đang là học viên thuộc chương trình Thạc sĩ Kinh doanh liên kết giữa Viện Đào tạo quốc tế - Đại học Kinh tế TP. Hồ Chí Minh và Đại học Western Sydney - Úc.',
        'Chương trình được đào tạo hoàn toàn bằng tiếng Anh.',
      ],
      signer: { title: 'GIÁM ĐỐC ĐIỀU HÀNH', name: 'TS. Phan Thị Minh Thư' },
    }
  } else {
    const completion = doc.variant === 'completion'
    if (completion) {
      // Hệ thống chưa biết yêu cầu tốt nghiệp: chỉ cảnh báo khi thấy môn chưa đạt / chưa có điểm
      const open = unitResult.units.filter((u) => u.mark === null || !['HD', 'D', 'C', 'P'].includes(u.grade))
      if (!unitResult.units.length) warnings.push('No unit is recorded for this student. Check that all units are completed.')
      else if (open.length) warnings.push(`Units without a passing result: ${open.map((u) => u.name).join(', ')}.`)
    }
    model = {
      header: HEADER_EN,
      date: `Ho Chi Minh City, ${dateEN(today)}`,
      title: 'CERTIFICATE',
      subtitle: ['DEAN OF INTERNATIONAL EDUCATION INSTITUTE', 'CERTIFIES'],
      fields: [
        [['Student:', str(p.FullName)], ['Gender:', gender(p.Gender, false)]],
        [['Date of Birth:', dateEN(p.DOB)], ['Student ID:', str(mssv)]],
        [['ID Number:', str(p.IDNo)], [completion ? 'ID Date of Issue:' : 'ID DOI:', dateEN(p.DOI)]],
      ],
      paragraphs: [
        completion
          ? 'Has successfully completed all units of the Master of Business Administration Program, a joint program between University of Economics Ho Chi Minh city-International Education Institute and Western Sydney University, Australia.'
          : 'Has currently enrolled in the Master of Business Administration, which is a joint program between University of Economics Ho Chi Minh city- International Education Institute and Western Sydney University - Australia.',
        'This Program is delivered entirely in the English language.',
      ],
      signer: { title: 'EXECUTIVE DIRECTOR', name: 'Dr. Phan Thi Minh Thu' },
    }
  }
  return { warnings, model: { type: 'certificate', ...model } }
}

// ── Student_Progress (theo Student_Progress.xlsx) ──────────────────────────────────────────────
// groups: nhóm dữ liệu menu này được xem. Ô hệ thống chưa có dữ liệu (TTL Enrolled, TTL Paid, Overdue, Payment Method,
// Scholarship Received) để trống, không tự suy ra.
export const buildProgress = ({ objJson, profile, mssv, groups }) => {
  const see = (g) => groups.includes(g)
  const eng = see('objEng') ? objJson.objEng || {} : {}
  const bands = ['SubBandL', 'SubBandR', 'SubBandW', 'SubBandS'].map((k) => str(eng[k]))
  const hidden = [['objEng', 'English Certificate'], ['scholarship', 'Scholarship Registration'], ['preMba', 'Pre-MBA']]
    .filter(([g]) => !see(g)).map(([, label]) => label)
  const warnings = missing({ 'Full Name': profile.FullName })
  if (hidden.length) warnings.push(`Left blank because this menu may not view: ${hidden.join(', ')} (System > Student Data Display).`)

  return {
    warnings,
    model: {
      type: 'progress',
      program: [str(profile.PRG), 'MBA PROGRAM'].filter(Boolean).join(' '),
      studentId: str(mssv),
      entryDate: dateVN(profile.EntryDate) || str(profile.EntryQ),
      fullName: str(profile.FullName),
      prg: str(profile.PRG),
      schoolMail: str(profile.SchoolMail),
      englishTest: [str(eng.EnglishTest), str(eng.EnglishLevel)].filter(Boolean).join(' - '),
      testDate: dateVN(eng.EngTestDate),
      bands: bands.some(Boolean) ? bands.join(' / ') : str(eng.SubBand),
      submission: dateVN(eng.SubmissionDate),
      university: str(profile.GradFrom),
      specialization: str(profile.Major) || str(profile.Expertise),
      company: str(profile.Company),
      position: str(profile.Position),
      tuitionFee: money(profile.Fee),
      scholarship: see('scholarship') ? ticked(objJson.RegForScholarship) : '',
      preMba: see('preMba') ? ticked(objJson.PreMBA) : '',
    },
  }
}
