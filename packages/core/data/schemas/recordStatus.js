// Quy ước trạng thái bản ghi: cột `i_status` của các bảng, TRỪ tbl_student (dùng cột `status`, xem
// apps/staff/data/schemas/studentStatus.js).
//   1 = đang dùng (active)      0 = đã hủy (xóa mềm / retire)
// (Trước 2026-11-28 là ngược lại: 0 đang dùng, 1 đã xóa. Dữ liệu cũ đổi bằng apps/staff/sql/20261128_i_status_flip.sql.)
// Bản ghi có i_status NULL (dữ liệu rất cũ chưa gán) vẫn được coi là đang dùng.
// Mọi code lọc / ghi trạng thái dùng các hằng số này, không viết thẳng số 0 / 1.
export const STATUS = { CANCELLED: 0, ACTIVE: 1 }

// Chuỗi dùng cho PostgREST `.or(...)`: lấy bản ghi đang dùng (i_status = 1 hoặc NULL)
export const ACTIVE_OR_NULL_FILTER = `i_status.is.null,i_status.eq.${STATUS.ACTIVE}`

// Bản ghi đã hủy? (NULL / undefined / 1 = chưa hủy)
export const isCancelled = (status) => status === STATUS.CANCELLED
