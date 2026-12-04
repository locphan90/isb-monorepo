// server/utils/reportRunner.js
// Chạy báo cáo dùng chung: đổi tham số có tên (:ten) sang $1 của hàm SQL run_report_query, kiểm tra tham số, cắt số dòng.
// Câu SQL luôn do SERVER định nghĩa (server/utils/reports/*), tuyệt đối không nhận từ trình duyệt.
import { REPORT_RPC, REPORT_MAX_ROWS, REPORT_HARD_MAX_ROWS } from '~/data/schemas/reportSchema'

const bad = (code) => createError({ statusCode: 400, statusMessage: code })

// ':course_id' -> "($1->>'course_id')". Không đụng vào '::kiểu' (ép kiểu) hay giờ trong chuỗi như '12:30'.
// Muốn ép kiểu thì viết ngay sau: (:course_id)::bigint hoặc :course_id::bigint (cả hai đều đúng).
const PARAM_RE = /(?<![:\w]):([a-z_][a-z0-9_]*)/gi

export const compileReportSql = (sql) => {
  const names = []
  const compiled = String(sql).replace(PARAM_RE, (_m, name) => {
    if (!names.includes(name)) names.push(name)
    return `($1->>'${name}')`
  })
  return { sql: compiled, names }
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// spec: { ten_tham_so: { type: 'int'|'text'|'date'|'number', required?: true, max?: số ký tự } }
// Tham số không khai báo trong spec bị bỏ qua. Trả về { ten_tham_so: giá trị đã kiểm tra | null }
export const parseReportParams = (spec = {}, input = {}) => {
  const out = {}
  for (const [name, rule] of Object.entries(spec)) {
    const raw = input?.[name]
    if (raw == null || raw === '') {
      if (rule.required) throw bad('INVALID_PARAMS')
      out[name] = null
      continue
    }
    switch (rule.type) {
      case 'int': {
        const n = Number(raw)
        if (!Number.isSafeInteger(n) || n <= 0) throw bad('INVALID_PARAMS')
        out[name] = n
        break
      }
      case 'number': {
        const n = Number(raw)
        if (!Number.isFinite(n)) throw bad('INVALID_PARAMS')
        out[name] = n
        break
      }
      case 'date':
        if (!DATE_RE.test(String(raw))) throw bad('INVALID_PARAMS')
        out[name] = String(raw)
        break
      default: {
        const t = String(raw)
        if (t.length > (rule.max || 200)) throw bad('INVALID_PARAMS')
        out[name] = t
      }
    }
  }
  return out
}

// Chạy SQL của báo cáo -> { rows, truncated }. Lấy dư 1 dòng để biết có bị cắt vì quá số dòng tối đa không.
export const runReportQuery = async (event, def, sqlParams = {}) => {
  const { sql, names } = compileReportSql(def.sql)
  const args = {}
  for (const n of names) {
    if (!(n in sqlParams)) throw bad('INVALID_BODY') // SQL dùng tham số mà báo cáo chưa khai báo
    args[n] = sqlParams[n] == null ? null : String(sqlParams[n])
  }
  const maxRows = Math.min(def.maxRows || REPORT_MAX_ROWS, REPORT_HARD_MAX_ROWS)
  const data = await rpcOrThrow(event, REPORT_RPC, { p_sql: sql, p_params: args, p_max_rows: maxRows + 1 })
  const all = Array.isArray(data) ? data : []
  return { rows: all.slice(0, maxRows), truncated: all.length > maxRows }
}
