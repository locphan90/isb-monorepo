// Đọc / ghi khóa dùng chung cho Edit, Add Cost, Delete, Lock.
import { STATUS } from '#core/data/schemas/recordStatus'

const dbError = (what, error) => {
  console.error(`[course] ${what} failed:`, error.message)
  return createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
}

export const loadCourseRow = async (event, id, domain) => {
  const { data, error } = await useSupabaseAdmin(event)
    .from('tbl_course').select(COURSE_LIST_COLUMNS).eq('id', id).eq('i_status', STATUS.ACTIVE).limit(1)
  if (error) throw dbError('find', error)
  const row = data?.[0]
  if (!row) throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
  await assertCourseInDomain(event, row, [domain])
  return row
}

// Chỉ ghi khi khóa chưa bị người khác sửa từ lúc đọc (so updated_at)
export const saveCourseRow = async (event, current, patch) => {
  let q = useSupabaseAdmin(event)
    .from('tbl_course')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', current.id)
    .eq('i_status', STATUS.ACTIVE)
  q = current.updated_at ? q.eq('updated_at', current.updated_at) : q.is('updated_at', null)
  const { data, error } = await q.select(COURSE_LIST_COLUMNS).limit(1)
  if (error) throw dbError('update', error)
  if (!data?.[0]) throw createError({ statusCode: 409, statusMessage: 'COURSE_CHANGED' })
  return data[0]
}
