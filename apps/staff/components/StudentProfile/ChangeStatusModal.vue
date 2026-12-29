<!-- Action "Change Status": xem lịch sử đã nhập và đổi status. Danh sách status theo domain ở data/schemas/studentStatusChange.js -->
<template>
  <v-dialog :model-value="modelValue" max-width="1080" @update:model-value="emit('update:modelValue', $event)">
    <v-card v-if="student">
      <v-card-title>Change Status</v-card-title>
      <v-card-text class="content">
        <div class="student-bar">
          <span class="student-name">{{ student.obj_json?.objProfile?.FullName }} — {{ student.mssv }}</span>
          <span v-if="loaded" class="current-status">Current status: <strong>{{ statusLabel(currentStatus) }}</strong></span>
        </div>
        <p v-if="loading">Loading...</p>
        <template v-else-if="loaded">
          <p v-if="!options.length">Change Status is not set up for this domain.</p>
          <p v-else-if="!canChange" class="view-only">View history only. Status can be changed for Current or Defer students only.</p>
          <div v-else class="fields">
            <v-text-field v-model="form.requestDate" type="date" label="Request date" density="compact" hide-details />
            <v-select v-model="form.newStatus" :items="options" item-title="label" item-value="value" label="New status" density="compact" hide-details />
            <v-text-field v-model="form.fromDate" type="date" label="From date" density="compact" hide-details />
            <v-text-field v-model="form.toDate" type="date" :label="selected?.toRequired ? 'To date' : 'To date (optional)'" density="compact" hide-details />
            <v-select v-if="selected?.keepFee" v-model="form.keepFee" :items="KEEP_FEE" label="Keep Fee" density="compact" hide-details />
            <v-textarea v-model="form.reason" class="full" label="Reason" rows="2" :maxlength="REASON_MAX" density="compact" hide-details />
          </div>
          <p v-if="error" class="error-text">{{ error }}</p>

          <h4 class="history-title">History</h4>
          <p v-if="!history.length" class="muted">No status changes yet.</p>
          <table v-else class="history">
            <thead>
              <tr><th>Request date</th><th>Status</th><th>From</th><th>To</th><th>Keep Fee</th><th class="reason">Reason</th></tr>
            </thead>
            <tbody>
              <tr v-for="(h, i) in history" :key="i">
                <td>{{ formatDate(h.RequestDate) }}</td>
                <td>{{ statusLabel(h.FromStatus) }} → {{ statusLabel(h.NewStatus) }}</td>
                <td>{{ formatDate(h.FromDate) }}</td>
                <td>{{ formatDate(h.ToDate) }}</td>
                <td>{{ h.KeepFee === true ? 'Yes' : h.KeepFee === false ? 'No' : '' }}</td>
                <!-- Lý do dài thì cắt bằng "…", rê chuột để xem đủ -->
                <td class="reason" :title="h.Reason">{{ h.Reason }}</td>
              </tr>
            </tbody>
          </table>
        </template>
        <p v-else class="error-text">{{ error }}</p>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn v-if="loaded && options.length && canChange" color="primary" :loading="saving" @click="save">Save</v-btn>
        <v-btn @click="emit('update:modelValue', false)">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { fetchStatusHistory, changeStudentStatus } from '~/data/repositories/studentRepository.js'
import { getStatusChangeOptions, buildStatusChange, canChangeStatus, REASON_MAX } from '~/data/schemas/studentStatusChange.js'
import { statusLabel } from '~/data/schemas/studentStatus.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  student: { type: Object, default: null },
  menuKey: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue', 'saved'])
const snackbar = useSnackbarStore()

const KEEP_FEE = [{ title: 'Yes', value: true }, { title: 'No', value: false }]

const loading = ref(false)
const loaded = ref(false)
const saving = ref(false)
const error = ref('')
const currentStatus = ref('')
const domain = ref('')
const history = ref([]) // mới nhất lên đầu
const form = reactive({})

const options = computed(() => getStatusChangeOptions(domain.value))
const canChange = computed(() => canChangeStatus(currentStatus.value))
const selected = computed(() => options.value.find((o) => o.value === form.newStatus))

// yyyy-mm-dd -> dd/mm/yyyy
const formatDate = (v) => String(v ?? '').split('-').reverse().join('/')

// yyyy-mm-dd theo giờ máy người dùng
const today = () => new Date().toLocaleDateString('en-CA')

function resetForm() {
  Object.assign(form, { requestDate: today(), newStatus: null, fromDate: '', toDate: '', keepFee: null, reason: '' })
}

let loadSeq = 0
async function load() {
  const seq = ++loadSeq
  loading.value = true
  loaded.value = false
  error.value = ''
  try {
    const data = await fetchStatusHistory(props.student.id, props.menuKey)
    if (seq !== loadSeq) return
    currentStatus.value = data.status
    domain.value = data.domain
    history.value = [...data.history].reverse()
    loaded.value = true
  } catch (e) {
    if (seq === loadSeq) error.value = e.message || 'Failed to load the status history.'
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

watch(
  () => [props.modelValue, props.student?.id],
  () => {
    if (!props.modelValue || !props.student) return
    resetForm()
    load()
  },
  { immediate: true },
)

async function save() {
  error.value = buildStatusChange(form, domain.value).error || ''
  if (error.value) return
  saving.value = true
  try {
    await changeStudentStatus(props.student.id, { ...form }, props.menuKey)
    snackbar.trigger({ message: 'Status changed.', color: 'success' })
    emit('saved')
    resetForm()
    await load()
  } catch (e) {
    error.value = e.message || 'Failed to change the status.'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.content { max-height: 70vh; overflow-y: auto; }
.student-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 24px;
  padding: 12px 16px;
  margin-bottom: 20px;
  background: #f1f5f9;
  border-radius: 6px;
}
.student-name { font-weight: 600; }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.full { grid-column: 1 / -1; }
.error-text { color: #dc2626; margin-top: 8px; }
.muted { color: #94a3b8; }
.view-only { padding: 8px 12px; background: #fef3c7; color: #92400e; border-radius: 6px; font-size: 0.85rem; }
.history-title {
  margin: 28px 0 10px;
  padding-top: 18px;
  border-top: 1px solid #e2e8f0;
}
/* Mỗi dòng lịch sử nằm trên 1 hàng: các cột ngắn co theo nội dung, cột Reason nhận phần còn lại và cắt bớt */
.history { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.history th, .history td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; white-space: nowrap; }
.history .reason { width: 100%; max-width: 0; overflow: hidden; text-overflow: ellipsis; }
</style>
