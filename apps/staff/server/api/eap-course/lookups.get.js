import { createError, getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  const { domain } = getQuery(event)
  if (!domain) {
    throw createError({ statusCode: 400, statusMessage: 'MISSING_DOMAIN' })
  }

  const supabase = useSupabaseAdmin(event)

  const [lecturerRes, picRes, tuitionRes] = await Promise.all([
    supabase
      .from('tbl_lecturer')
      .select('full_name')
      .eq('domain', domain), // [MODIFIED] Filter top-level domain column instead of obj_json
    supabase
      .from('tbl_misc')
      .select('obj_json')
      .eq('cat', 'USERS')
      .contains('obj_json', { Domain: domain, Rank: 'USER' }),
    supabase
      .from('tbl_misc')
      .select('id, cat, obj_json')
      .in('cat', ['EAP_TUITION', 'EFU_TUITION', 'GUP_TUITION'])
      .contains('obj_json', { Domain: domain })
  ])

  if (lecturerRes.error) {
    console.error('[eap-course/lookups] lecturer', lecturerRes.error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  if (picRes.error) {
    console.error('[eap-course/lookups] pic', picRes.error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  if (tuitionRes.error) {
    console.error('[eap-course/lookups] tuition', tuitionRes.error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }

  return {
    lecturers: (lecturerRes.data ?? []).map((row) => row.full_name).filter(Boolean),
    pics: (picRes.data ?? []).map((row) => row.obj_json?.Name).filter(Boolean),
    tuitions: tuitionRes.data ?? []
  }
})
