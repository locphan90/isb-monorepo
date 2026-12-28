import { createError, readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { id, domain, course_name, start_date, end_date, obj_lecturer, obj_rate, pic } = body ?? {}

  // [MODIFIED] Require domain alongside course_name & start_date
  if (!domain || !course_name || !start_date) {
    throw createError({ statusCode: 400, statusMessage: 'INVALID_BODY' })
  }

  const payload = {
    domain, // [ADDED] Write domain column
    course_name,
    start_date,
    end_date: end_date || null,
    obj_lecturer: obj_lecturer ?? null,
    obj_rate: obj_rate ?? null,
    pic: pic ?? null
  }

  const supabase = useSupabaseAdmin(event)

  if (id) {
    const { data, error } = await supabase
      .from('tbl_course')
      .update(payload)
      .eq('id', id)
      .eq('domain', domain) // [ADDED] Scope update by domain
      .select()
      .single()

    if (error) {
      console.error('[eap-course/update]', error.message)
      throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
    }
    return data
  }

  const { data, error } = await supabase
    .from('tbl_course')
    .insert(payload)
    .select()
    .single()

  if (error) {
    console.error('[eap-course/insert]', error.message)
    throw createError({ statusCode: 500, statusMessage: 'DB_ERROR' })
  }
  return data
})
