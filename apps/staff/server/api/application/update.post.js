// Sửa hồ sơ application. body: { id, objJson }. Cần quyền menu Admission + nút edit_application; chỉ status 20-29.
// Chỉ ghi các nhóm của form Add / Edit Application; ApplicationID (MSSV) và status không đổi ở đây.
import { sanitizeStudentPatch } from '~/data/transformers/studentJson'
import { APPLICATION_BUTTONS, APPLICATION_GROUP_KEYS } from '~/data/schemas/applicationForm'
import { validateApplicationPatch } from '~/data/transformers/applicationForm'

export default defineEventHandler(async (event) => {
  await requireApplicationAccess(event, APPLICATION_BUTTONS.EDIT)
  const body = (await readBody(event)) || {}
  const row = await loadApplicationRow(event, body.id, APPLICATION_BUTTONS.EDIT)

  const patch = sanitizeOrThrow(() => sanitizeStudentPatch(body.objJson, APPLICATION_GROUP_KEYS, row.obj_json))
  const invalid = validateApplicationPatch(patch, row.obj_json)
  if (invalid) throwInvalid(invalid)
  const name = patch.objProfile?.FullName
  if (name !== undefined && !String(name ?? '').trim()) throwInvalid('Please enter the name.')

  if (Object.keys(patch).length) await rpcOrThrow(event, 'update_student', { p_id: row.id, p_patch: patch })
  return { ok: true }
})
