<template>
  <div class="student-table-page">
    <div class="table-toolbar">
      <!-- Chỉ ở menu có xem được application (Admission): lọc theo Status, đặt bên trái ô tìm kiếm. Danh sách Admission luôn chỉ lấy hồ sơ application -->
      <select v-if="showApplicationFilters" v-model="statusFilter" class="status-select" aria-label="Status" @change="onSearchEnter">
        <option :value="null">All statuses</option>
        <option v-for="o in APPLICATION_STATUS_FILTER_OPTIONS" :key="o.value" :value="o.value">{{ o.title }}</option>
      </select>
      <!-- Filter theo menu + domain (data/schemas/studentListFilters.js); chỉ hiện khi có khai báo -->
      <select v-if="listFilters.length" v-model="listFilter" class="filter-select" aria-label="Filter" @change="onSearchEnter">
        <option value="">All students</option>
        <option v-for="f in listFilters" :key="f.key" :value="f.key" :disabled="f.disabled">{{ f.label }}{{ f.disabled ? ' (coming soon)' : '' }}</option>
      </select>
      <input v-model="search" :placeholder="showApplicationFilters ? 'Search by ApplicationID or name...' : 'Search by MSSV or name...'" class="search-input" @keyup.enter="onSearchEnter" />
      <v-btn :loading="loading" @click="onSearchEnter">Search</v-btn>
      <!-- Nút riêng của từng menu (vd Add Application ở Admission), đặt cạnh nút Search; `reload` tải lại danh sách -->
      <slot name="toolbar" :reload="load" />
    </div>

    <div class="table-scroll">
    <table class="student-table">
      <thead>
        <tr>
          <th>{{ showApplicationFilters ? 'ApplicationID' : 'MSSV' }}</th>
          <th>Full Name</th>
          <th v-if="showApplicationFilters">Status</th>
          <th v-if="canField(menuKey, 'objProfile')">Class</th>
          <th v-for="g in booleanGroups" :key="g.key">{{ g.label }}</th>
          <th v-if="showMissingDocs">Missing Documents</th>
          <th v-if="menuActions.length">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in students" :key="s.id" class="row" @click="openDetail(s)">
          <td>{{ s.mssv }}</td>
          <td>{{ s.obj_json?.objProfile?.FullName }}</td>
          <td v-if="showApplicationFilters">{{ statusLabel(s.status) }}</td>
          <td v-if="canField(menuKey, 'objProfile')">{{ s.obj_json?.objProfile?.Klass }}</td>
          <td v-for="g in booleanGroups" :key="g.key">{{ completedCount(s, g) }}</td>
          <td v-if="showMissingDocs" class="missing-cell">{{ missingDocs(s) }}</td>
          <td v-if="menuActions.length" class="actions-cell" @click.stop>
            <!-- Rê chuột vào icon hiện tên action (giống cột thao tác ở MBA-Create-Course). Bọc span để tooltip bám được vào PermBtn (nút bị ẩn do thiếu quyền thì span rỗng, không chiếm chỗ) -->
            <v-tooltip v-for="a in actionsFor(s)" :key="a.key" :text="a.label" location="top">
              <template #activator="{ props: tip }">
                <span v-bind="tip" class="d-inline-block">
                  <PermBtn
                    :menu-key="menuKey"
                    :btn-key="a.key"
                    :label="a.label"
                    :aria-label="a.label"
                    icon
                    size="small"
                    variant="text"
                    @click="openAction(a, s)"
                  >
                    <AppIcon :name="a.icon" :size="18" />
                  </PermBtn>
                </span>
              </template>
            </v-tooltip>
          </td>
        </tr>
      </tbody>
    </table>
    </div>

    <p v-if="!loading && students.length === 0" class="empty">No data.</p>

    <!-- Pagination -->
    <div v-if="totalCount > 0" class="pagination">
      <span class="pagination-info">
        {{ rangeStart }}–{{ rangeEnd }} / {{ totalCount }}
      </span>
      <select v-model.number="pageSize" class="page-size-select" @change="changePageSize">
        <option :value="10">10 / page</option>
        <option :value="20">20 / page</option>
        <option :value="50">50 / page</option>
      </select>
      <v-btn size="small" variant="text" :disabled="page <= 1" @click="goToPage(page - 1)">‹ Previous</v-btn>
      <span class="pagination-page">Page {{ page }} / {{ totalPages }}</span>
      <v-btn size="small" variant="text" :disabled="page >= totalPages" @click="goToPage(page + 1)">Next ›</v-btn>
    </div>

    <StudentActionModal
      v-model="actionModal.open"
      :type="actionModal.type"
      :student="actionModal.student"
      :menu-key="menuKey"
      @saved="load"
      @converted="load"
      @deleted="load"
    />
  </div>
</template>

<script setup>
import { studentProfileSchema } from '#core/data/schemas/studentProfileSchema.js'
import { getStudentFieldValue } from '~/data/transformers/studentFields.js'
import { getMenuStudentActions, getStudentActionsFor } from '~/data/schemas/studentActions.js'
import { getStudentListFilters } from '~/data/schemas/studentListFilters.js'
import { getMenuStatusScope, statusLabel, APPLICATION_STATUS_FILTER_OPTIONS, STATUS_GROUP } from '~/data/schemas/studentStatus.js'

const props = defineProps({
  menuKey: { type: String, required: true },
  detailRoute: { type: String, required: true },
})

// Bộ icon action riêng của menu này (khai ở data/schemas/studentActions.js)
const menuActions = computed(() => getMenuStudentActions(props.menuKey))

const { canField } = usePermission()
const { loadSettings } = useStudentProfileSettings()
const { fetchStudentList } = useStudentData()
const { run: runApplicationAction } = useApplicationActions({ onChanged: () => load() })

// Menu xem được application (phạm vi status của menu gồm 20-29): hiện cột Status + bộ lọc
const showApplicationFilters = computed(() => getMenuStatusScope(props.menuKey).includes(STATUS_GROUP.APPLICATION))
const statusFilter = ref(null)

// Action hiện ra cho từng dòng theo status của sinh viên đó
const actionsFor = (student) => getStudentActionsFor(props.menuKey, student.status)
const snackbar = useSnackbarStore()
const userStore = useUserStore()

const listFilters = computed(() => getStudentListFilters(props.menuKey, userStore.user.domain))
const listFilter = ref('')
const appliedFilter = ref('') // filter của dữ liệu đang hiện trên bảng

const search = ref('')
const students = ref([])
const loading = ref(false)

const page = ref(1)
const pageSize = ref(20)
const totalCount = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize.value)))
const rangeStart = computed(() => (totalCount.value === 0 ? 0 : (page.value - 1) * pageSize.value + 1))
const rangeEnd = computed(() => Math.min(page.value * pageSize.value, totalCount.value))

// Nhóm dạng checklist (boolean) mà phòng ban này được cấu hình cho hiện
// -> hiện số lượng đã có (chỉ số đếm, để trắng nếu 0) ngay trên bảng danh sách. Các nhóm dữ liệu chi
// tiết khác (objProfile, objEng...) chỉ hiện đầy đủ ở trang Chi tiết.
const booleanGroups = computed(() =>
  studentProfileSchema.groups.filter(
    (g) => g.fields[0]?.type === 'boolean' && canField(props.menuKey, g.key)
  )
)

// Cột giấy tờ còn thiếu: chỉ khi lọc Incomplete Dossier và menu được xem nhóm Documents
const docsGroup = studentProfileSchema.groups.find((g) => g.key === 'docs')
const showMissingDocs = computed(() => appliedFilter.value === 'incomplete_dossier' && canField(props.menuKey, 'docs'))

function missingDocs(student) {
  return docsGroup.fields
    .filter((f) => String(getStudentFieldValue(student.obj_json, docsGroup, f)).toLowerCase() === 'false')
    .map((f) => f.label)
    .join(', ')
}

function completedCount(student, group) {
  const done = group.fields.filter((f) => getStudentFieldValue(student.obj_json, group, f) === true).length
  // Chỉ hiện số lượng đã có (không có mẫu số); nếu = 0 thì để trắng
  return done > 0 ? done : ''
}

// Số thứ tự lần tải: đổi filter nhanh thì kết quả của lần cũ về sau bị bỏ qua
let loadSeq = 0
async function load() {
  const seq = ++loadSeq
  const filter = listFilter.value
  loading.value = true
  try {
    const { data, count } = await fetchStudentList({
      search: search.value,
      page: page.value,
      pageSize: pageSize.value,
      menuKey: props.menuKey,
      statuses: showApplicationFilters.value && statusFilter.value !== null ? [statusFilter.value] : [],
      applicationsOnly: showApplicationFilters.value, // Admission luôn chỉ lấy hồ sơ application
      filter,
    })
    if (seq !== loadSeq) return
    appliedFilter.value = filter
    students.value = data
    totalCount.value = count
  } catch (e) {
    if (seq !== loadSeq) return
    snackbar.trigger({ message: e.message || 'Failed to load students.', color: 'error' })
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

onMounted(() => {
  loadSettings(props.menuKey)
  load()
})

// Đổi domain ở header thì bỏ filter (mỗi domain một bộ) và tải lại danh sách từ trang 1
watch(() => userStore.user.domain, () => {
  listFilter.value = ''
  page.value = 1
  load()
})

function onSearchEnter() {
  page.value = 1
  load()
}

function changePageSize() {
  page.value = 1
  load()
}

function goToPage(p) {
  if (p < 1 || p > totalPages.value) return
  page.value = p
  load()
}

function openDetail(s) {
  navigateTo(`${props.detailRoute}/${s.mssv}`)
}

const actionModal = reactive({ open: false, type: null, student: null })
function openAction(action, student) {
  if (action.run) {
    runApplicationAction(action, student)
    return
  }
  actionModal.type = action.modal
  actionModal.student = student
  actionModal.open = true
}
</script>

<style scoped>
.student-table-page { width: 100%; }

/* Bảng giãn hết khung ngang; nếu cột quá nhiều thì cuộn ngang thay vì xuống hàng */
.table-scroll { width: 100%; overflow-x: auto; }

.table-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}
.filter-select { width: 190px; }
.status-select { width: 130px; }
.status-select,
.filter-select {
  padding: 0.45rem 0.4rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 15px;
  background: #fff;
}
.search-input {
  flex: 1;
  min-width: 240px;
  max-width: 640px;
  padding: 0.45rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 15px;
}

.student-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}
.student-table th {
  text-align: left;
  padding: 8px 10px;
  background: #f1f5f9;
  color: #475569;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
}
.student-table td {
  padding: 8px 10px;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}
.student-table td.missing-cell { white-space: normal; min-width: 260px; }
.row { cursor: pointer; }
.row:hover td { background: #f8fafc; }
.actions-cell { display: flex; gap: 2px; }

.empty { color: #94a3b8; margin-top: 16px; }

.pagination {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  font-size: 0.85rem;
  color: #64748b;
}
.pagination-info { white-space: nowrap; }
.page-size-select {
  padding: 0.3rem 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.85rem;
}
.pagination-page { white-space: nowrap; }
</style>