// TẠM (demo dữ liệu cũ EAP): xóa cùng chức năng Admission > Import Grade.
export const importEapGradeFile = async (file) => {
  const body = new FormData()
  body.append('file', file)
  return await $fetch('/api/eap-grade/import', { method: 'POST', body })
}
