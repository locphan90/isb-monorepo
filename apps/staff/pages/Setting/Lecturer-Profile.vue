<!--
  Setting > Lecturer Profile
  Mở trang là hiện LƯỚI giảng viên (Active + Retired): Full Name, Phone No, ID No, Nationality, Highest Degree, Major, Status + cột Actions.
  Ô search lọc theo tên / email / SĐT / CCCD / quốc tịch / bằng cấp / chuyên ngành; ô Status lọc Active / Retired (mặc định Active).
  Nút Add New (PermBtn `add_new`) và nút Edit (`edit`) mở FORM nhập (giữ nguyên các ô như trước); lưu / Cancel thì quay lại lưới.
  Nút icon ở cột Actions (PermBtn, rê chuột hiện tên): Edit, Delete (`delete`), Retire / Activate (`retire`), Check list (`check_list`),
  Print Contract (`print_contract`), Google Drive (`google_drive`).
  Google Drive: mở thư mục trong GDoc của giảng viên (obj_json.GDoc, link drive.google.com / docs.google.com hoặc ID thư mục) ở tab mới; chưa có GDoc thì báo.
  Check list: hộp thoại liệt kê các mục của Docs (obj_json.Docs, { tên giấy tờ: true | false }) với dấu đã có / chưa có; chỉ xem, chưa sửa ở đây.
  Print Contract tạm chưa làm (báo "coming soon"). GDoc, Docs và Contracts đến từ file import MBA_Lecturer.
  Delete và Retire / Activate CHỈ đổi trạng thái (i_status: 1 Active, 2 Retired, 0 Deleted = xóa mềm), có hộp thoại xác nhận.
  Retired: không còn ở ô chọn giảng viên của Create Course, không sửa được (phải Activate trước). Email là khóa nên không đổi được khi sửa.
  Dữ liệu đi qua /api/lecturer/profiles, /api/lecturer/status, /api/lecturer/save (server kiểm tra quyền menu + nút).
-->
<template>
  <div class="lecturer-page">
    <!-- ── Lưới giảng viên ────────────────────────────────────────────── -->
    <div v-if="mode === 'list'" class="form-card native-fields">
      <div class="section-head">
        <span class="label">Lecturers</span>
        <div class="list-tools">
          <v-text-field v-model="search" label="Search name, phone, ID, major..." density="compact" hide-details clearable class="search" />
          <v-select v-model="statusFilter" :items="STATUS_OPTIONS" label="Status" density="compact" hide-details class="search-status" />
          <PermBtn :menu-key="LECTURER_MENU_KEY" :btn-key="LECTURER_BUTTONS.ADD_NEW" label="Add New" @click="openAdd">
            <AppIcon name="mdiPlus" :size="18" class="mr-1" />Add New
          </PermBtn>
        </div>
      </div>

      <v-progress-linear v-if="loadingGrid" indeterminate />
      <p v-else-if="!visibleRows.length" class="hint">
        {{ search || statusFilter !== 1 ? 'No lecturers match your search.' : 'No lecturers yet. Use Add New to create one.' }}
      </p>

      <div v-if="visibleRows.length" class="table-wrap">
        <table class="lecturers">
          <thead>
            <tr>
              <th>Full Name</th><th>Phone No</th><th>ID No</th><th>Nationality</th><th>Highest Degree</th><th>Major</th>
              <th class="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in visibleRows" :key="r.id" :class="{ retired: r.status === LECTURER_STATUS.RETIRED }">
              <td class="nowrap">{{ r.fullName }}</td>
              <td class="nowrap">{{ r.phoneNo || '—' }}</td>
              <td class="nowrap">{{ r.idNo || '—' }}</td>
              <td>{{ r.nationality || '—' }}</td>
              <td class="nowrap">{{ r.highestDegree || '—' }}</td>
              <td>{{ r.major || '—' }}</td>
              <td class="col-actions">
                <!-- Nút dạng icon, rê chuột hiện tên. Bọc span để tooltip bám được vào PermBtn (nút ẩn do thiếu quyền thì span rỗng, không chiếm chỗ) -->
                <v-tooltip v-for="a in rowActions(r)" :key="a.btnKey + a.label" :text="a.tip" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block ml-1">
                      <PermBtn
                        :menu-key="LECTURER_MENU_KEY"
                        :btn-key="a.btnKey"
                        :label="a.label"
                        icon
                        size="small"
                        variant="tonal"
                        :color="a.color"
                        :aria-label="a.tip"
                        :disabled="a.disabled || !!busyId"
                        :loading="busyId === r.id && a.loadingFor"
                        @click="a.run(r)"
                      ><AppIcon :name="a.icon" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ── Form nhập / sửa ────────────────────────────────────────────── -->
    <div v-else class="form-card native-fields">
      <div class="section-head">
        <span class="label">{{ selectedId ? `Edit lecturer — ${form.FullName}` : 'Add lecturer' }}</span>
        <v-btn variant="text" :disabled="saving" @click="backToList">Back to list</v-btn>
      </div>

      <div class="divider" />

      <v-row>
        <v-col cols="12" md="6"><v-text-field v-model="form.FullName" label="Full Name" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.DOB" type="date" label="DOB" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.PhoneNo" label="Phone No" /></v-col>

        <v-col cols="6" md="3"><v-text-field v-model="form.IDNo" label="ID No" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.DOI" type="date" label="DOI" /></v-col>
        <v-col cols="12" md="6">
          <!-- Email là khóa của tbl_lecturer nên khóa lại khi đang sửa -->
          <v-text-field v-model="form.Email" label="Email" :readonly="!!selectedId" />
        </v-col>

        <v-col cols="6" md="3"><v-text-field v-model="form.Nationality" label="Nationality" /></v-col>
        <v-col cols="6" md="3">
          <v-select v-model="form.HighestDegree" :items="DEGREES" label="Highest Degree" clearable />
        </v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.Major" label="Major" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.TaxNo" label="Tax No" /></v-col>

        <v-col cols="6" md="3">
          <v-select v-model="form.PITRate" :items="PIT_RATES" label="PIT Rate" clearable />
        </v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.BankAccount" label="Bank Account" /></v-col>
        <v-col cols="12" md="6"><v-text-field v-model="form.BankName" label="Bank Name/Branch" /></v-col>

        <v-col cols="12" md="6"><v-text-field v-model="form.ContractNo" label="Contract No" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.ContractStart" type="date" label="Contract Start" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="form.ContractEnd" type="date" label="Contract End" /></v-col>

        <v-col cols="6" md="3">
          <v-select v-model="form.Type" :items="LECTURER_TYPES" label="Type" clearable />
        </v-col>
        <v-col cols="6" md="3">
          <v-select v-model="form.PaymentTerm" :items="PAYMENT_TERMS" label="Payment Term" clearable />
        </v-col>
        <v-col cols="6" md="3">
          <v-select v-model="form.SocialInsurance" :items="SOCIAL_INSURANCE" label="Social Insurance" clearable />
        </v-col>
      </v-row>

      <div class="divider" />

      <div class="actions">
        <v-btn :loading="saving" @click="save">{{ selectedId ? 'Update Lecturer' : 'Create Lecturer' }}</v-btn>
        <v-btn variant="text" :disabled="saving" @click="backToList">Cancel</v-btn>
      </div>
    </div>

    <!-- ── Check list: các mục của Docs ───────────────────────────────── -->
    <v-dialog v-model="checklist.open" max-width="460">
      <v-card class="native-fields">
        <v-card-title>Check list — {{ checklist.name }}</v-card-title>
        <v-card-text>
          <p v-if="!checklist.total" class="hint">No check list data for this lecturer.</p>
          <template v-else>
            <p class="hint mb-2">{{ checklist.done }} of {{ checklist.total }} completed</p>
            <ul class="checklist">
              <li v-for="i in checklist.items" :key="i.name" :class="{ done: i.ok }">
                <AppIcon :name="i.ok ? 'mdiCheckCircle' : 'mdiCircleOutline'" :size="18" />
                <span>{{ i.name }}</span>
              </li>
            </ul>
          </template>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="checklist.open = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Xác nhận Delete / Retire / Activate ────────────────────────── -->
    <v-dialog v-model="confirm.open" max-width="460" persistent>
      <v-card class="native-fields">
        <v-card-title>{{ confirm.title }}</v-card-title>
        <v-card-text>{{ confirm.text }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="!!busyId" @click="confirm.open = false">Cancel</v-btn>
          <v-btn :color="confirm.action === 'delete' ? 'error' : undefined" :loading="!!busyId" @click="runConfirm">{{ confirm.button }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
import {
  DEGREES, PIT_RATES, LECTURER_TYPES, PAYMENT_TERMS, SOCIAL_INSURANCE, emptyLecturerProfile,
  LECTURER_MENU_KEY, LECTURER_BUTTONS, LECTURER_STATUS, LECTURER_STATUS_LABEL
} from '~/data/schemas/lecturerSchema'
import { filterLecturerRows } from '~/data/transformers/lecturerTransformer'
import { docsChecklist } from '~/data/transformers/lecturerExtras'
import { driveLinkFromGDoc } from '~/data/transformers/preOffer' // dùng chung cách kiểm tra link Drive của Pre-Offer Manager

definePageMeta({ title: 'Lecturer Profile — Academic Admin' })

const { fetchLecturerGrid, fetchLecturer, saveLecturer, changeLecturerStatus } = useLecturerData()
const snackbar = useSnackbarStore()
const { user } = storeToRefs(useUserStore())

const mode = ref('list') // 'list' = lưới (mặc định), 'form' = nhập / sửa
const rows = ref([])
const loadingGrid = ref(false)
const search = ref('')
const statusFilter = ref(LECTURER_STATUS.ACTIVE) // null = cả Active và Retired
const STATUS_OPTIONS = [
  { title: 'Active', value: LECTURER_STATUS.ACTIVE },
  { title: 'Retired', value: LECTURER_STATUS.RETIRED },
  { title: 'All', value: null }
]
const visibleRows = computed(() => filterLecturerRows(rows.value, search.value, statusFilter.value))

const form = reactive(emptyLecturerProfile())
const selectedId = ref(null) // null = thêm mới, có giá trị = đang sửa
const saving = ref(false)
const busyId = ref(0)       // dòng đang đổi trạng thái / đang nạp để sửa

async function loadGrid() {
  loadingGrid.value = true
  try {
    rows.value = await fetchLecturerGrid()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to load lecturers.', color: 'error' })
  } finally {
    loadingGrid.value = false
  }
}

// ── Form ────────────────────────────────────────────────────────────────
function openAdd() {
  Object.assign(form, emptyLecturerProfile())
  selectedId.value = null
  mode.value = 'form'
}

async function openEdit(r) {
  if (busyId.value) return
  busyId.value = r.id
  try {
    Object.assign(form, await fetchLecturer(r.id))
    selectedId.value = r.id
    mode.value = 'form'
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to load lecturer.', color: 'error' })
  } finally {
    busyId.value = 0
  }
}

function backToList() {
  Object.assign(form, emptyLecturerProfile())
  selectedId.value = null
  mode.value = 'list'
}

async function save() {
  saving.value = true
  try {
    await saveLecturer({ ...form }, selectedId.value) // người lưu lấy từ session ở server
    snackbar.trigger({ message: 'Lecturer saved.', color: 'success' })
    backToList()
    await loadGrid()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to save lecturer.', color: 'error' })
  } finally {
    saving.value = false
  }
}

// ── Đổi trạng thái (Delete / Retire / Activate) có xác nhận ────────────────
const CONFIRM = {
  delete: {
    title: 'Delete lecturer', button: 'Delete',
    text: (n) => `Delete "${n}"? The lecturer will be removed from the list.`,
    done: 'Lecturer deleted.'
  },
  retire: {
    title: 'Retire lecturer', button: 'Retire',
    text: (n) => `Retire "${n}"? Retired lecturers can no longer be selected in Create Course. You can activate them again later.`,
    done: 'Lecturer retired.'
  },
  activate: {
    title: 'Activate lecturer', button: 'Activate',
    text: (n) => `Activate "${n}"? The lecturer can be selected in Create Course again.`,
    done: 'Lecturer activated.'
  }
}
const confirm = reactive({ open: false, action: '', row: null, title: '', text: '', button: '' })
function askStatus(action, r) {
  const c = CONFIRM[action]
  Object.assign(confirm, { open: true, action, row: r, title: c.title, text: c.text(r.fullName), button: c.button })
}
async function runConfirm() {
  const { action, row } = confirm
  busyId.value = row.id
  try {
    await changeLecturerStatus(row.id, action)
    snackbar.trigger({ message: CONFIRM[action].done, color: 'success' })
    confirm.open = false
    await loadGrid()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to change the status.', color: 'error' })
    confirm.open = false
    await loadGrid() // trạng thái có thể đã bị người khác đổi: tải lại cho đúng
  } finally {
    busyId.value = 0
  }
}

// Check list: các mục của Docs (đã có / chưa có)
const checklist = reactive({ open: false, name: '', items: [], done: 0, total: 0 })
function openChecklist(r) {
  Object.assign(checklist, { open: true, name: r.fullName, ...docsChecklist(r.docs) })
}

// Google Drive: mở thư mục GDoc ở tab mới (chỉ nhận link drive.google.com / docs.google.com hoặc ID thư mục)
function openDrive(r) {
  const link = driveLinkFromGDoc(r.gdoc)
  if (!link) {
    snackbar.trigger({ message: 'This lecturer has no Google Drive link (GDoc) yet.', color: 'warning' })
    return
  }
  window.open(link, '_blank', 'noopener,noreferrer')
}

const comingSoon = (name) => snackbar.trigger({ message: `${name} is coming soon.`, color: 'info' })

// Các nút của một dòng (thứ tự: Edit, Delete, Retire / Activate, Check list, Print Contract, Google Drive).
// Retired: Edit bị khóa (phải Activate trước); nút Retire đổi thành Activate (cùng quyền `retire`).
function rowActions(r) {
  const retired = r.status === LECTURER_STATUS.RETIRED
  return [
    { btnKey: LECTURER_BUTTONS.EDIT, label: 'Edit', tip: retired ? 'Edit (activate the lecturer first)' : 'Edit', icon: 'mdiPencil', disabled: retired, loadingFor: true, run: openEdit },
    { btnKey: LECTURER_BUTTONS.DELETE, label: 'Delete', tip: 'Delete', icon: 'mdiDelete', color: 'error', run: (x) => askStatus('delete', x) },
    retired
      ? { btnKey: LECTURER_BUTTONS.RETIRE, label: 'Retire', tip: 'Activate', icon: 'mdiAccountCheck', run: (x) => askStatus('activate', x) }
      : { btnKey: LECTURER_BUTTONS.RETIRE, label: 'Retire', tip: 'Retire', icon: 'mdiAccountOff', run: (x) => askStatus('retire', x) },
    { btnKey: LECTURER_BUTTONS.CHECK_LIST, label: 'Check list', tip: 'Check list', icon: 'mdiClipboardCheckOutline', run: openChecklist },
    { btnKey: LECTURER_BUTTONS.PRINT_CONTRACT, label: 'Print Contract', tip: 'Print Contract', icon: 'mdiFileDocumentOutline', run: () => comingSoon('Print Contract') },
    { btnKey: LECTURER_BUTTONS.GOOGLE_DRIVE, label: 'Google Drive', tip: 'Google Drive', icon: 'mdiGoogleDrive', run: openDrive }
  ]
}

onMounted(loadGrid)

// Lưới theo domain đang chọn ở header: đổi domain thì bỏ form đang mở và tải lại
watch(() => user.value.domain, async (_, before) => {
  if (!before) return // lần nạp đầu đã có onMounted
  backToList()
  confirm.open = false
  checklist.open = false
  rows.value = []
  await loadGrid()
})
</script>

<style scoped>
.lecturer-page { max-width: none; width: 100%; display: flex; flex-direction: column; gap: 1rem; }

.form-card {
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #64748b;
}

.hint { font-size: 0.8rem; color: #64748b; }

.section-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.list-tools { display: flex; align-items: center; gap: 1rem; }
.list-tools .search { min-width: 260px; }
.list-tools .search-status { min-width: 140px; }

.table-wrap { overflow-x: auto; }
table.lecturers { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
table.lecturers th {
  text-align: left; font-size: 0.8rem; font-weight: 600; color: #64748b;
  padding: 0.5rem 0.75rem; border-bottom: 1px solid #e2e8f0; white-space: nowrap;
}
table.lecturers td { padding: 0.5rem 0.75rem; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
table.lecturers tr.retired td { color: #94a3b8; }
.nowrap { white-space: nowrap; }
.col-actions { white-space: nowrap; text-align: right; }

.status { font-size: 0.75rem; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
.status.active { background: #dcfce7; color: #166534; }
.status.retired { background: #f1f5f9; color: #64748b; }

.checklist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.4rem; }
.checklist li { display: flex; align-items: center; gap: 0.5rem; color: #94a3b8; }
.checklist li.done { color: #166534; }

.divider {
  border: none;
  border-top: 1px solid #f1f5f9;
  margin: 0;
}

.actions { display: flex; gap: 0.5rem; padding-top: 0.25rem; }
</style>
