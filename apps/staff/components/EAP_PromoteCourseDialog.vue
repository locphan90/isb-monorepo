<template>
  <v-dialog v-model="isOpen" max-width="999" scrollable>
    <v-card>
      <!-- [MODIFIED] Added primary background and white text to card title -->
      <v-card-title class="d-flex align-center justify-space-between py-3 px-4 bg-primary text-white">
        <span class="text-h6">
          Promote {{ sourceCourse?.course_name }} → {{ nextLevel }}
        </span>
      </v-card-title>

      <v-divider />

      <v-card-text class="pa-4">
        <!-- New next-level course details -->
        <v-row dense class="align-center mb-4">
          <v-col cols="12" md="2">
            <v-text-field
              v-model="form.start_date"
              label="Start Date"
              type="date"
              density="compact"
              hide-details
            />
          </v-col>
          <v-col cols="12" md="2">
            <v-text-field
              v-model="form.end_date"
              label="End Date"
              type="date"
              density="compact"
              readonly
              hide-details
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-select
              v-model="form.lecturer"
              :items="lecturerOptions"
              label="Teacher"
              density="compact"
              clearable
              hide-details
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-select
              v-model="form.ta"
              :items="lecturerOptions"
              label="TA"
              density="compact"
              clearable
              hide-details
            />
          </v-col>
        </v-row>
        <v-row dense class="align-center mb-4">
          <v-col cols="12" md="2">
            <component
              :is="numberFieldComp"
              v-model="form.rate_display"
              label="Tuition Rate"
              density="compact"
              readonly
              hide-details
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-select
              v-model="form.pic"
              :items="picOptions"
              label="PIC"
              density="compact"
              clearable
              hide-details
            />
          </v-col>
        </v-row>


        <!-- Student carryover checklist (non-failed pre-checked) -->
        <div class="d-flex align-center justify-space-between mb-2">
          <span class="text-subtitle-2">
            Students from {{ sourceCourse?.course_name }} (non-failed pre-selected)
          </span>
          <span class="text-caption text-medium-emphasis">
            Failed students are unchecked by default
          </span>
        </div>

        <v-data-table
          v-model="selectedIds"
          :headers="headers"
          :items="sourceStudents"
          item-value="student_id"
          show-select
          density="compact"
          items-per-page="10"
          no-data-text="No students found in this course."
        >
          <template #item.status="{ item }">
            <v-chip
              size="small"
              :color="item.status === 'Failed' ? 'error' : 'success'"
              variant="tonal"
            >
              {{ item.status }}
            </v-chip>
          </template>
        </v-data-table>

        <div class="text-caption text-medium-emphasis mt-2">
          * mock students shown when the course has no enrolled list yet.
        </div>
      </v-card-text>

      <v-divider />

      <v-card-actions class="px-4 py-3">
        <v-btn
          color="primary"
          variant="flat"
          :disabled="!form.start_date || selectedIds.length === 0"
          @click="confirmPromote"
        >
          {{ nextCourseName ? `Create ${nextCourseName}` : `Create ${nextLevel}` }} &amp; Move {{ selectedIds.length }} Student(s)
        </v-btn>
        <v-spacer />
        <v-btn variant="text" @click="isOpen = false">Cancel</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { resolveComponent } from 'vue'

const props = defineProps({
  lecturerOptions: { type: Array, default: () => [] },
  picOptions: { type: Array, default: () => [] },
  tuitionRows: { type: Array, default: () => [] },
  existingCourses: { type: Array, default: () => [] },
  domain: { type: String, default: '' }
})

const emit = defineEmits(['saved'])

const numberFieldComp = resolveComponent('GEN_NumberField')

// State
const isOpen = ref(false)
const sourceCourse = ref(null)
const form = reactive(getInitialPromoteForm())
const sourceStudents = ref([])
const selectedIds = ref([])

const headers = [
  { title: 'Student ID', key: 'student_id', align: 'start' },
  { title: 'Full Name', key: 'full_name', align: 'start' },
  { title: 'Result / Status', key: 'status', align: 'center' }
]

// Computed
const sourceLevel = computed(() => (sourceCourse.value?.course_name ?? '').split('-')[0] || '')
const nextLevel = computed(() => getNextLevel(sourceLevel.value))

const matchedTuition = computed(() => {
  const cat = getTuitionCategory(nextLevel.value)
  const dateCompact = formatDateCompact(form.start_date)
  if (!cat || !dateCompact) return null

  return props.tuitionRows.find((row) => {
    const obj = row.obj_json
    const validFrom = obj?.ValidFrom ?? ''
    const validThru = obj?.ValidThru ?? ''
    return (
      row.cat === cat &&
      obj?.Domain === props.domain &&
      dateCompact >= validFrom &&
      dateCompact <= validThru
    )
  }) ?? null
})

const nextCourseName = computed(() => {
  if (!nextLevel.value || !form.start_date) return ''
  const prefix = `${nextLevel.value}-${getMonthYearCode(form.start_date)}-`
  const maxSeq = props.existingCourses.reduce((max, row) => {
    const name = row.course_name ?? ''
    if (!name.startsWith(prefix)) return max
    const seq = Number(name.slice(prefix.length))
    return Number.isFinite(seq) && seq > max ? seq : max
  }, 0)
  return `${prefix}${maxSeq + 1}`
})

// Watchers
watch([() => form.start_date, matchedTuition], () => {
  const rateObj = matchedTuition.value?.obj_json ?? null
  form.rate_display = rateObj?.Rate != null ? Number(rateObj.Rate) : null
  form.end_date = rateObj?.duration_in_w ? addWeeks(form.start_date, rateObj.duration_in_w) : ''
})

// Main Actions
async function loadSourceStudents(course) {
  if (course.StudentInCourse?.length) {
    sourceStudents.value = course.StudentInCourse
    return
  }
  sourceStudents.value = getDummySourceStudents()
  return

  // Real call once enrollment table / RPC is ready:
  // const data = await $fetch('/api/eap-course/students', { query: { courseId: course.id } })
  // sourceStudents.value = data ?? []
}

async function open(course) {
  sourceCourse.value = course
  Object.assign(form, getInitialPromoteForm())
  // Pre-fill staff fields from the current course so users only tweak what changed
  form.lecturer = course.obj_lecturer?.full_name ?? null
  form.ta = course.obj_lecturer?.ta ?? null
  form.pic = course.pic ?? null

  await loadSourceStudents(course)

  // Auto-select all non-failed students
  selectedIds.value = sourceStudents.value
    .filter((s) => s.status !== 'Failed')
    .map((s) => s.student_id)

  isOpen.value = true
}

function confirmPromote() {
  const rateObj = matchedTuition.value?.obj_json ?? null
  const objLecturer = (form.lecturer || form.ta)
    ? { full_name: form.lecturer ?? null, ta: form.ta ?? null }
    : null

  const movedStudents = sourceStudents.value.filter((s) => selectedIds.value.includes(s.student_id))

  emit('saved', {
    sourceCourseId: sourceCourse.value.id,
    coursePayload: {
      domain: props.domain,
      course_name: nextCourseName.value,
      start_date: form.start_date,
      end_date: form.end_date || null,
      obj_lecturer: objLecturer,
      obj_rate: rateObj,
      pic: form.pic ?? null
    },
    students: movedStudents
  })
  isOpen.value = false
}

// Hoisted Helpers & Factory Resetters
function getInitialPromoteForm() {
  return {
    start_date: '',
    end_date: '',
    rate_display: null,
    lecturer: null,
    ta: null,
    pic: null
  }
}

function getNextLevel(level) {
  const progression = {
    EAP1: 'EAP2',
    EAP2: 'EAP3',
    EAP3: 'EAP4',
    EAP4: 'EAP5',
    EFU1: 'EFU2',
    EFU2: 'EFU3',
    EFU3: 'EFU4',
    EFU4: 'EFU5'
  }
  return progression[level] ?? null
}

function getTuitionCategory(subjectKey) {
  if (!subjectKey) return null
  if (subjectKey.startsWith('EFU')) return 'EFU_TUITION'
  if (subjectKey.startsWith('EAP')) return 'EAP_TUITION'
  if (subjectKey === 'GUP') return 'GUP_TUITION'
  return null
}

function formatDateCompact(dateStr) {
  if (!dateStr) return ''
  return dateStr.replaceAll('-', '')
}

function getMonthYearCode(dateStr) {
  if (!dateStr) return ''
  const [year, month] = dateStr.split('-')
  return `${month}${year.slice(-2)}`
}

function addWeeks(dateStr, weeks) {
  if (!dateStr || !weeks) return ''
  const [year, month, day] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(year, month - 1, day))
  dt.setUTCDate(dt.getUTCDate() + Number(weeks) * 7)
  const y = dt.getUTCFullYear()
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0')
  const d = String(dt.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getDummySourceStudents() {
  return [
    { student_id: 'EAP26001', full_name: 'Nguyen Minh Khoa', status: 'Passed' },
    { student_id: 'EAP26002', full_name: 'Tran Thi Lan Anh', status: 'Passed' },
    { student_id: 'EAP26003', full_name: 'Le Hoang Nam', status: 'Failed' },
    { student_id: 'EAP26004', full_name: 'Pham Quoc Bao', status: 'Passed' },
    { student_id: 'EAP26005', full_name: 'Vo Ngoc Tram', status: 'Failed' }
  ]
}

defineExpose({ open })
</script>
