// Hàm thuần cho action Add Cost (dùng ở server, test được bằng Node).
// obj_lecturer[0] = giảng viên đầu tiên (NGƯỜI chọn ở Edit, giờ giảng / giá giờ nhập ở Add Cost); các phần tử sau = giảng viên thêm ở Add Cost.
// Chi phí nằm trong other_costs của từng giảng viên. Mỗi mục có id + created_by: chỉ người nhập (hoặc SYS / SYSADMIN) được sửa, xóa.
import { validateCourseUpdate } from './courseRules.js'
import { COURSE_MAX_OTHER_COSTS } from '../schemas/courseSchema.js'

const low = (v) => String(v ?? '').trim().toLowerCase()
export const canEditEntry = (entry, actor) => actor.isSuper === true || (!!entry?.created_by && low(entry.created_by) === low(actor.email))

const hasHours = (l) => Number(l?.cost_qty) > 0 || Number(l?.noofsection) > 0
// Giờ giảng của giảng viên đầu tiên: ai nhập (hours_by) thì người đó sửa; chưa ai nhập và chưa có giờ thì ai có nút add_cost cũng nhập được.
// Giảng viên thêm sau: người đã thêm (created_by).
export const canEditHours = (l, index, actor) => {
  if (index > 0) return canEditEntry(l, actor)
  if (l?.hours_by) return canEditEntry({ created_by: l.hours_by }, actor)
  return actor.isSuper === true || !hasHours(l)
}

const toCost = (d) => ({ type: d?.type, unit: d?.unit, unit_price: Number(d?.unit_price), qty: Number(d?.qty) })
const checkRow = (lecturer) => validateCourseUpdate({ coef: 1, pic: '', lecturers: [lecturer] })

// input: { action, itemId, lecturerId, data }. Trả { lecturers } (bản mới) hoặc { error, code? }.
// data của add_lecturer / update_lecturer phải là dòng giảng viên đã làm sạch (email, name lấy từ DB).
export function applyCostAction(current, input, actor, newId) {
  const list = current.map((l) => ({ ...l, other_costs: (l.other_costs || []).map((c) => ({ ...c })) }))
  const { action, itemId, lecturerId, data } = input
  const denied = { error: 'You can only change entries that you added.', code: 'NOT_OWNER' }
  const gone = { error: 'This entry no longer exists. Please reload.' }
  if (!list.length) return { error: 'Set the first lecturer of this course in Edit first.' }

  if (action === 'add_lecturer' || action === 'update_lecturer') {
    const i = action === 'add_lecturer' ? -1 : list.findIndex((l) => l.id === itemId)
    if (action === 'update_lecturer' && i < 0) return gone
    if (i >= 0 && !canEditHours(list[i], i, actor)) return denied
    if (i === 0 && low(list[0].email) !== low(data?.email)) return { error: 'Change the first lecturer in Edit course.' }
    if (list.some((l, n) => n !== i && low(l.email) === low(data?.email))) return { error: 'This lecturer is already in the course.' }
    const err = checkRow({ ...data, other_costs: [] })
    if (err) return { error: err }
    if (i < 0) list.push({ ...data, other_costs: [], id: newId(), created_by: actor.email })
    else {
      // đổi người thì chi phí đã nhập không được tự chuyển sang người khác
      if (low(list[i].email) !== low(data.email) && list[i].other_costs.length) return { error: 'Remove the costs of this lecturer before changing the lecturer.' }
      const { other_costs, id, created_by, hours_by } = list[i]
      list[i] = { ...data, other_costs, id, created_by, ...(i === 0 ? { hours_by: hours_by || actor.email } : {}) }
    }
    return { lecturers: list }
  }

  if (action === 'add_cost') {
    const l = list.find((x) => x.id === lecturerId)
    if (!l) return { error: 'Please select a lecturer.' }
    if (l.other_costs.length >= COURSE_MAX_OTHER_COSTS) return { error: 'Too many costs for this lecturer.' }
    const cost = toCost(data)
    const err = checkRow({ ...l, other_costs: [cost] })
    if (err) return { error: err }
    l.other_costs.push({ ...cost, id: newId(), created_by: actor.email })
    return { lecturers: list }
  }

  if (action === 'update_cost' || action === 'delete') {
    for (const [n, l] of list.entries()) {
      const k = l.other_costs.findIndex((c) => c.id === itemId)
      if (k >= 0) {
        if (!canEditEntry(l.other_costs[k], actor)) return denied
        if (action === 'delete') l.other_costs.splice(k, 1)
        else {
          const cost = toCost(data)
          const err = checkRow({ ...l, other_costs: [cost] })
          if (err) return { error: err }
          l.other_costs[k] = { ...cost, id: itemId, created_by: l.other_costs[k].created_by }
        }
        return { lecturers: list }
      }
      // giảng viên đầu tiên: xóa giờ giảng, người vẫn giữ (đổi người ở Edit)
      if (action === 'delete' && n === 0 && l.id === itemId) {
        if (!canEditHours(l, 0, actor)) return denied
        const { hours_by, ...rest } = l
        list[0] = { ...rest, cost_qty: 0, noofsection: 0 }
        return { lecturers: list }
      }
      if (action === 'delete' && n > 0 && l.id === itemId) {
        if (!canEditEntry(l, actor) || l.other_costs.some((c) => !canEditEntry(c, actor))) return denied
        list.splice(n, 1)
        return { lecturers: list }
      }
    }
    return gone
  }
  return { error: 'Invalid action.' }
}

// Edit course: chỉ chọn NGƯỜI làm giảng viên đầu tiên. Cùng người thì giữ nguyên dòng đang lưu.
// next = dòng mặc định của người mới (đã kiểm tra là giảng viên hợp lệ) hoặc null.
export function replaceFirstLecturer(current, next, actorEmail, newId) {
  if (!next) return { lecturers: current }
  const [first, ...rest] = current
  if (first && low(first.email) === low(next.email)) return { lecturers: current }
  if (rest.some((l) => low(l.email) === low(next.email))) return { error: 'This lecturer is already added in Add Cost.' }
  if (first && (first.other_costs?.length || hasHours(first))) {
    return { error: 'Delete the teaching hours and costs of the current lecturer (Add Cost) before changing the lecturer.' }
  }
  return { lecturers: [{ ...next, other_costs: [], id: newId(), created_by: actorEmail }, ...rest] }
}
