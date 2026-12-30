// body: { menuKey, id, eng } -> cập nhật obj_json.objEng (điểm cũ vào History)
import { mergeEng, validateEng } from '~/data/transformers/englishTest'

export default defineEventHandler(async (event) => {
  const body = (await readBody(event)) || {}
  const { email, student } = await loadEnglishStudent(event, body.menuKey, body.id)
  const err = validateEng(body.eng)
  if (err) throwInvalid(err)
  await rpcOrThrow(event, 'update_student_english', {
    p_id: parseSubjectId(body.id), p_eng: mergeEng(student.obj_json?.objEng, body.eng), p_user: email,
  })
  return { ok: true }
})
