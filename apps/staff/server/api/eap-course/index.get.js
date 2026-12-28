import { createError, getQuery } from 'h3'

export default defineEventHandler(async (event) => {
  const { id, domain } = getQuery(event)
  // [ADDED] Require domain for scoped reads
  if (!domain) {
    throw createError({ statusCode: 400, statusMessage: 'MISSING_DOMAIN' })
  }

  const supabase = useSupabaseAdmin(event)

  // Single-row fetch for fresh JSONB data when editing
  if (id) {
    const { data, error } = await supabase
      .from('tbl_course')
      .select('*')
      .eq('id', id)
      .eq('domain', domain) // [ADDED] Scope single-row read by domain
      .single()

    if (error) {
      console.error('[eap-course/get]', error.message)
      throw createError({ statusCode: 404, statusMessage: 'COURSE_NOT_FOUND' })
    }
    return data
  }

  const { data, error } = await supabase
    .from('tbl_course')
    .select('*')
    .eq('domain', domain) // [ADDED] Scope list read by domain
    .order('id', { ascending: false })

  if (error) {
    console.error('[eap-course/list]', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  return data ?? []
})
