// Làm sạch danh sách giảng viên của khóa (dùng cho tạo và sửa khóa). Mọi thứ client gửi lên đều bị kiểm tra lại.
// - Email phải thuộc giảng viên đang hoạt động (tbl_lecturer); tên lưu vào khóa lấy từ DB, không lấy từ client.
// - keepNames: Map email(thường) -> tên của các giảng viên ĐÃ có sẵn trong khóa. Giảng viên này vẫn được giữ lại khi sửa khóa
//   dù sau đó đã ngừng hoạt động (nếu không, chỉ sửa PIC cũng bị từ chối vì một giảng viên cũ).
// - defaults: { start, end } = ngày đầu / cuối của khóa; giảng viên không có ngày dạy thì lấy hai ngày này.
export const normalizeCourseLecturers = async (event, rawList, keepNames = new Map(), defaults = {}, domain = undefined) => {
  const active = await loadActiveLecturers(event, domain)
  return (rawList ?? []).map((l) => {
    const email = String(l.email).trim().toLowerCase()
    const name = active.get(email) ?? keepNames.get(email)
    if (!name) throwInvalid('One of the selected lecturers is not an active lecturer of this domain.')
    return {
      email,
      name,
      role: l.role,
      cost_up: Number(l.cost_up),
      cost_qty: Number(l.cost_qty),
      noofsection: Number(l.noofsection),
      individual_payment: l.individual_payment === 'Yes' ? 'Yes' : 'No', // đã được kiểm tra ở checkLecturers; thiếu = 'No'
      start_date: String(l.start_date ?? '').trim() || defaults.start || '',
      end_date: String(l.end_date ?? '').trim() || defaults.end || '',
      other_costs: (l.other_costs ?? []).map((c) => ({
        type: c.type,
        unit: c.unit,
        unit_price: Number(c.unit_price),
        qty: Number(c.qty),
      })),
    }
  })
}
