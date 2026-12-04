// Tạo (hoặc tìm) folder Drive bằng Edge Function trên Supabase: <thư mục gốc>/<MSSV>_<họ tên không dấu> khi noYear = true,
// hoặc <thư mục gốc>/<năm hiện tại>/<MSSV>_<họ tên không dấu> khi không truyền (hành vi cũ của Edge Function).
// Gọi từ server để service role key không lộ ra trình duyệt. Gọi nhiều lần vẫn ra cùng một folder.
// (student-folder.post.js giữ bản riêng cho trang thử; hai nơi dùng cùng Edge Function.)
const STUDENT_ID_RE = /^[A-Za-z0-9_-]{1,40}$/
const FOLDER_ID_RE = /^[A-Za-z0-9_-]{10,}$/

export const createStudentFolder = async (event, { studentId, fullName, rootFolderId, noYear = false }) => {
  const id = String(studentId ?? '').trim()
  const name = String(fullName ?? '').trim()
  const root = String(rootFolderId ?? '').trim()
  if (!STUDENT_ID_RE.test(id)) throw createError({ statusCode: 400, statusMessage: 'INVALID_STUDENT_ID' })
  if (!name || name.length > 100) throw createError({ statusCode: 400, statusMessage: 'INVALID_FULL_NAME' })
  if (!FOLDER_ID_RE.test(root)) throw createError({ statusCode: 400, statusMessage: 'INVALID_ROOT_FOLDER' })

  const config = useRuntimeConfig(event)
  const baseUrl = String(config.supabaseUrl || config.public?.supabaseUrl || '').replace(/\/$/, '')
  const serviceKey = config.supabaseServiceRoleKey
  if (!baseUrl || !serviceKey) {
    console.error('[student-folder] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
    throw createError({ statusCode: 500, statusMessage: 'CONFIG_MISSING' })
  }
  const fnName = process.env.STUDENT_FOLDER_FUNCTION || 'drive_create_student_folder'

  let res
  try {
    res = await fetch(`${baseUrl}/functions/v1/${encodeURIComponent(fnName)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: id, full_name: name, rootFolderId: root, ...(noYear ? { noYear: true } : {}) }),
      signal: AbortSignal.timeout(30000),
    })
  } catch (e) {
    console.error('[student-folder] Edge Function unreachable:', e.message)
    throw createError({ statusCode: 502, statusMessage: 'FOLDER_FUNCTION_UNREACHABLE' })
  }
  const text = await res.text()
  let data = null
  try { data = JSON.parse(text) } catch { /* không phải JSON */ }
  if (!res.ok || !data?.studentFolderId) {
    console.error('[student-folder] Edge Function failed:', res.status, data?.error || data?.message || text.slice(0, 300))
    throw createError({ statusCode: 502, statusMessage: 'FOLDER_FUNCTION_FAILED' })
  }
  return { studentFolderId: data.studentFolderId, folderUrl: `https://drive.google.com/drive/folders/${data.studentFolderId}` }
}
