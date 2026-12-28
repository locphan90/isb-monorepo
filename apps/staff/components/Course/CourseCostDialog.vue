<!-- Add Cost: thêm giảng viên khác và chi phí của khóa, hiện thành lưới. Chỉ người nhập (hoặc SYS / SYSADMIN) sửa / xóa được. -->
<template>
  <v-dialog :model-value="modelValue" max-width="1000" persistent>
    <v-card class="native-fields">
      <v-card-title>Add cost — {{ course?.courseName }}</v-card-title>
      <v-card-text>
        <v-progress-linear v-if="loading" indeterminate />
        <p v-else-if="!lecturers.length" class="hint">Choose the first lecturer of this course in Edit first.</p>
        <template v-else>
          <div class="tabs">
            <v-btn :variant="kind === 'lecturer' ? 'flat' : 'tonal'" @click="reset('lecturer')">Teaching hours (another lecturer)</v-btn>
            <v-btn :variant="kind === 'cost' ? 'flat' : 'tonal'" @click="reset('cost')">Other cost</v-btn>
            <span v-if="editingId" class="hint">Editing an entry</span>
          </div>

          <v-row v-if="kind === 'cost'" density="compact">
            <v-col cols="12" md="4">
              <v-select v-model="cost.lecturerId" :items="lecturers" item-title="name" item-value="id" label="Lecturer" :disabled="!!editingId" />
            </v-col>
            <v-col cols="6" md="2"><v-select v-model="cost.type" :items="COURSE_COST_TYPES" label="Type" @update:model-value="onType" /></v-col>
            <v-col cols="6" md="2"><v-select v-model="cost.unit" :items="COURSE_COST_UNITS" label="Unit" /></v-col>
            <v-col cols="6" md="2"><v-text-field v-model.number="cost.unit_price" type="number" min="0" label="Unit price" /></v-col>
            <v-col cols="6" md="2"><v-text-field v-model.number="cost.qty" type="number" min="0" step="0.5" label="Qty" /></v-col>
          </v-row>
          <CourseLecturerRows v-else v-model="rows" single :lock-lecturer="editingFirst" :options="lecturerOptions" :rate-options="rateOptions" />

          <div class="tabs">
            <v-btn :loading="saving" @click="save">{{ editingId ? 'Save' : 'Add' }}</v-btn>
            <v-btn v-if="editingId" variant="text" @click="reset(kind)">Cancel edit</v-btn>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Type</th><th>Lecturer</th><th>Detail</th><th class="num">Amount</th><th>Added by</th><th /></tr></thead>
              <tbody>
                <tr v-for="e in entries" :key="e.id">
                  <td>{{ e.type }}</td>
                  <td>{{ e.name }}</td>
                  <td>{{ e.detail }}</td>
                  <td class="num">{{ formatAmount(e.amount) }}</td>
                  <td>{{ e.createdBy || '—' }}</td>
                  <td class="num">
                    <template v-if="e.canEdit">
                      <v-btn size="small" variant="text" @click="edit(e)">Edit</v-btn>
                      <v-btn size="small" variant="text" color="error" :disabled="saving" @click="remove(e)">Delete</v-btn>
                    </template>
                  </td>
                </tr>
                <tr v-if="!entries.length"><td colspan="6" class="hint">Nothing added yet.</td></tr>
              </tbody>
            </table>
          </div>
        </template>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="emit('update:modelValue', false)">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import CourseLecturerRows from './CourseLecturerRows.vue'
import { COURSE_COST_TYPES, COURSE_COST_UNITS, COURSE_COST_UNIT_BY_TYPE, emptyOtherCost, emptyCourseLecturer } from '~/data/schemas/courseSchema'
import { courseRateChoices, courseDefaultRate, courseToEditForm, toLecturerEntry, courseErrorMessage } from '~/data/transformers/courseTransformer'
import { formatAmount } from '~/data/transformers/subjectTransformer'
import { fetchCourseCosts, changeCourseCost } from '~/data/repositories/courseRepository'

const props = defineProps({
  modelValue: Boolean,
  course: { type: Object, default: null },
  domain: { type: String, default: '' },
  lecturerOptions: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:modelValue', 'saved'])
const snackbar = useSnackbarStore()

const lecturers = ref([])
const validRates = ref([])
const loading = ref(false)
const saving = ref(false)
const kind = ref('lecturer')
const editingId = ref('')
const cost = reactive({ lecturerId: null, ...emptyOtherCost() })
const rows = ref([])
const editingFirst = computed(() => !!editingId.value && editingId.value === lecturers.value[0]?.id)
const rateOptions = computed(() => courseRateChoices(props.course, validRates.value))
const fail = (e) => snackbar.trigger({ message: courseErrorMessage(e), color: 'error' })

const newRow = () => emptyCourseLecturer({ cost_up: courseDefaultRate(props.course), start_date: props.course?.startDate, end_date: props.course?.endDate })
function reset(k = 'lecturer') {
  kind.value = k
  editingId.value = ''
  Object.assign(cost, emptyOtherCost(), { lecturerId: lecturers.value[0]?.id ?? null })
  rows.value = [newRow()]
}
const onType = (type) => { if (COURSE_COST_UNIT_BY_TYPE[type]) cost.unit = COURSE_COST_UNIT_BY_TYPE[type] }

async function load() {
  const res = await fetchCourseCosts(props.course.id, props.domain)
  lecturers.value = res.lecturers
  validRates.value = res.rates || []
}
watch(() => props.modelValue, async (open) => {
  if (!open) return
  lecturers.value = []
  loading.value = true
  try { await load() } catch (e) { fail(e) } finally { loading.value = false }
  reset()
  // giảng viên đầu tiên chưa nhập giờ: mở sẵn để nhập
  const first = entries.value.find((e) => e.id === lecturers.value[0]?.id)
  if (first && first.canEdit && !first.source.cost_qty) edit(first)
})

// lưới: giờ giảng của từng giảng viên (kể cả người đầu tiên) + mọi chi phí
const entries = computed(() => lecturers.value.flatMap((l, i) => [
  {
    id: l.id, isLecturer: true, type: `Teaching (${l.role || 'Lecturer'})`, name: l.name, canEdit: l.canEdit, source: l,
    createdBy: i > 0 ? l.created_by : l.hours_by,
    detail: `${formatAmount(l.cost_up)} × ${l.cost_qty} h, ${l.noofsection} session(s)`, amount: l.cost_up * l.cost_qty,
  },
  ...l.other_costs.map((c) => ({
    id: c.id, isLecturer: false, type: c.type, name: l.name, lecturerId: l.id, createdBy: c.created_by, canEdit: c.canEdit, source: c,
    detail: `${formatAmount(c.unit_price)} × ${c.qty} ${c.unit}`, amount: c.unit_price * c.qty,
  })),
]))

function edit(e) {
  reset(e.isLecturer ? 'lecturer' : 'cost')
  editingId.value = e.id
  if (e.isLecturer) rows.value = courseToEditForm({ ...props.course, lecturers: [e.source] }).lecturers
  else {
    const { type, unit, unit_price, qty } = e.source
    Object.assign(cost, { type, unit, unit_price, qty, lecturerId: e.lecturerId })
  }
}

async function send(body) {
  saving.value = true
  try {
    await changeCourseCost({ id: props.course.id, domain: props.domain, ...body })
    await load()
    reset(kind.value)
    emit('saved')
  } catch (e) { fail(e) } finally { saving.value = false }
}
function save() {
  if (kind.value === 'cost') {
    const { lecturerId, ...data } = cost
    send({ action: editingId.value ? 'update_cost' : 'add_cost', itemId: editingId.value, lecturerId, data })
    return
  }
  const data = toLecturerEntry(rows.value[0])
  if (!data) return snackbar.trigger({ message: 'Please select a lecturer.', color: 'error' })
  send({ action: editingId.value ? 'update_lecturer' : 'add_lecturer', itemId: editingId.value, data })
}
function remove(e) {
  if (confirm(`Delete this entry (${e.type} — ${e.name})?`)) send({ action: 'delete', itemId: e.id })
}
</script>

<style scoped>
.tabs { display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0; }
.hint { font-size: 0.8rem; color: #64748b; }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
th, td { text-align: left; padding: 0.4rem 0.6rem; border-bottom: 1px solid #e2e8f0; }
.num { text-align: right; white-space: nowrap; }
</style>
