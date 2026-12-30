<template>
  <div style="max-width: none; width: 100%; display: flex; flex-direction: column; gap: 0.75rem;">
    <div class="form-card native-fields">
      <v-row dense class="align-center">
        <v-col
          v-for="field in COURSE_FORM_SCHEMA"
          :key="field.key"
          :cols="field.cols"
          :md="field.md"
        >
          <component
            :is="resolveComp(field.type)"
            v-model="form[field.key]"
            :label="field.label"
            :type="field.type === 'date' ? 'date' : undefined"
            :items="field.itemsKey ? fieldItems[field.itemsKey] : undefined"
            :clearable="field.clearable || false"
            :readonly="field.readonly || false"
            :no-data-text="field.noDataText"
            density="compact"
            hide-details
          />
        </v-col>

        <v-col cols="12" md="4" class="d-flex align-center ga-2">
          <v-btn
            color="primary"
            :loading="ui.view2Show.isBusy"
            @click="saveCourse"
          >
            {{ editingId ? `Update ${form.course_name} ` : (form.course_name ? `Create ${form.course_name}` : 'Create Course') }}
          </v-btn>
          <v-btn
            v-if="editingId"
            variant="text"
            :disabled="ui.view2Show.isBusy"
            @click="resetForm"
          >
            Cancel
          </v-btn>
        </v-col>
      </v-row>
    </div>

    <GEN_NestedTable
      :headers="HEADER_COURSE"
      :items="arrObjCourse"
      class="mt-2"
      :expanded="expanded"
      @update:expanded="expanded = $event"
      :nested="true"
      nested-key="StudentInCourse"
      :nested-headers="Header_StudentInCourse"
      :showFooter="true"
    >
      <template #actions="{ item }">
        <!-- [MODIFIED] Wrapped all action icons in Vuetify v-tooltip -->
        <v-tooltip v-if="item.iStatus < 16" text="Edit Course" location="top">
          <template #activator="{ props }">
            <v-icon v-bind="props" class="mr-2" @click="openAddEditDialog(item)">
              mdi-pencil
            </v-icon>
          </template>
        </v-tooltip>

        <v-tooltip text="Add Students" location="top">
          <template #activator="{ props }">
            <v-icon
              v-bind="props"
              class="mr-2"
              color="primary"
              @click="addStudentsDialogRef.open(item)"
            >
              mdi-account-multiple-plus
            </v-icon>
          </template>
        </v-tooltip>

        <v-tooltip v-if="canPromote(item)" text="Promote to Next Level" location="top">
          <template #activator="{ props }">
            <v-icon
              v-bind="props"
              class="mr-2"
              color="success"
              @click="promoteDialogRef.open(item)"
            >
              mdi-account-arrow-up
            </v-icon>
          </template>
        </v-tooltip>
      </template>

      <template #child-actions="{ item, parent }">
      </template>
    </GEN_NestedTable>

    <EAP_AddStudentsDialog ref="addStudentsDialogRef" @saved="onStudentsAddedToCourse" />
    <EAP_PromoteCourseDialog
      ref="promoteDialogRef"
      :lecturer-options="lecturerOptions"
      :pic-options="picOptions"
      :tuition-rows="tuitionRows"
      :existing-courses="arrObjCourse"
      :domain="domain"
      @saved="onCoursePromoted"
    />
  </div>
</template>

<script setup>
// Imports
import { resolveComponent } from 'vue'
import { VAutocomplete, VSelect, VTextField } from 'vuetify/components'
import EAP_AddStudentsDialog from '~/components/EAP_AddStudentsDialog.vue'
import EAP_PromoteCourseDialog from '~/components/EAP_PromoteCourseDialog.vue'
import {
  COURSE_FORM_SCHEMA,
  COURSE_SUBJECT_OPTIONS,
  HEADER_COURSE,
  Header_StudentInCourse
} from '~/utils/FormConfig_EAP.js'

definePageMeta({ title: 'Create Course — Academic Admin' })

const { snackbar, ui } = useAppStores()
const { user } = storeToRefs(useUserStore())

// State
const form = reactive(getInitialCourseForm())
const editingId = ref(null)
const originalCourseMeta = ref(null)
const lecturerOptions = ref([])
const picOptions = ref([])
const tuitionRows = ref([])
const arrObjCourse = ref([])
const expanded = ref([])
const addStudentsDialogRef = ref(null)
const promoteDialogRef = ref(null)

// Computed
const domain = computed(() => user.value?.domain ?? user.value?.Domain ?? '')

const matchedTuition = computed(() => {
  const cat = getTuitionCategory(form.subject_key)
  const dateCompact = formatDateCompact(form.start_date)
  if (!cat || !dateCompact) return null

  return tuitionRows.value.find((row) => {
    const obj = row.obj_json
    const validFrom = obj?.ValidFrom ?? ''
    const validThru = obj?.ValidThru ?? ''
    return (
      row.cat === cat &&
      obj?.Domain === domain.value &&
      dateCompact >= validFrom &&
      dateCompact <= validThru
    )
  }) ?? null
})

const fieldItems = computed(() => ({
  subjects: COURSE_SUBJECT_OPTIONS,
  lecturers: lecturerOptions.value,
  pics: picOptions.value
}))

// Watchers
watch(
  [() => form.subject_key, () => form.start_date, matchedTuition],
  () => {
    syncDerivedFields()
  }
)

watch(
  domain,
  async (val) => {
    if (!val) {
      console.warn('[EAP-Create-Course] waiting for user domain:', user.value)
      return
    }
    await Promise.all([loadDropdownData(), loadCourses()])
  },
  { immediate: true }
)

// Main Actions
function onStudentsAddedToCourse({ courseId, courseName, students }) {
  return
  const row = arrObjCourse.value.find((c) => c.id === courseId)
  if (!row) return
  const mapped = students.map((s) => ({
    student_id: s.student_id,
    full_name: s.full_name,
    status: 'Enrolled (Demo)'
  }))
  row.StudentInCourse = [...(row.StudentInCourse ?? []), ...mapped]
  snackbar.trigger({ message: `Added ${mapped.length} student(s) to ${courseName} (demo only).`, color: 'success' })
}

async function onCoursePromoted({ coursePayload, students }) {
  return
  ui.view2Show.isBusy = true
  try {
    await $fetch('/api/eap-course', {
      method: 'POST',
      body: coursePayload
    })
    snackbar.trigger({
      message: `Created ${coursePayload.course_name} with ${students.length} promoted student(s).`,
      color: 'success'
    })
    await loadCourses()
  } catch (err) {
    snackbar.trigger({ message: err?.data?.statusMessage || err?.message || 'Failed to promote course.', color: 'error' })
  } finally {
    ui.view2Show.isBusy = false
  }
}

async function loadDropdownData() {
  ui.view2Show.isBusy = true
  try {
    const data = await $fetch('/api/eap-course/lookups', {
      query: { domain: domain.value }
    })
    lecturerOptions.value = data.lecturers ?? []
    picOptions.value = data.pics ?? []
    tuitionRows.value = data.tuitions ?? []
  } catch (err) {
    snackbar.trigger({ message: err?.data?.statusMessage || err?.message || 'Failed to load lookup data.', color: 'error' })
  } finally {
    ui.view2Show.isBusy = false
  }
}

async function loadCourses() {
  ui.view2Show.isBusy = true
  try {
    const data = await $fetch('/api/eap-course', {
      query: { domain: domain.value }
    })
    arrObjCourse.value = (data ?? []).map((row) => ({
      ...row,
      lecturer_name: row.obj_lecturer?.full_name ?? '',
      ta_name: row.obj_lecturer?.ta ?? '',
      rate_formatted: row.obj_rate?.Rate != null ? Number(row.obj_rate.Rate).toLocaleString('en-US') : '',
      iStatus: row.iStatus ?? 0
    }))
  } catch (err) {
    snackbar.trigger({ message: err?.data?.statusMessage || err?.message || 'Failed to load courses.', color: 'error' })
  } finally {
    ui.view2Show.isBusy = false
  }
}

async function openAddEditDialog(item) {
  ui.view2Show.isBusy = true
  try {
    const data = await $fetch('/api/eap-course', {
      query: { id: item.id, domain: domain.value }
    })

    const subjectKey = (data.course_name ?? '').split('-')[0] || ''
    editingId.value = data.id
    originalCourseMeta.value = {
      course_name: data.course_name ?? '',
      subject_key: subjectKey,
      start_date: data.start_date ?? ''
    }

    form.subject_key = subjectKey
    form.start_date = data.start_date ?? ''
    form.end_date = data.end_date ?? ''
    form.lecturer = data.obj_lecturer?.full_name ?? data.obj_lecturer?.lecturer ?? null
    form.ta = data.obj_lecturer?.ta ?? null
    form.pic = data.pic ?? null
    form.course_name = data.course_name ?? ''
    form.rate_display = data.obj_rate?.Rate != null ? Number(data.obj_rate.Rate) : null
  } catch (err) {
    snackbar.trigger({ message: err?.data?.statusMessage || err?.message || 'Failed to load course details.', color: 'error' })
  } finally {
    ui.view2Show.isBusy = false
  }
}

async function saveCourse() {
  if (!form.subject_key || !form.start_date) {
    snackbar.trigger({ message: 'Please select a Subject and Start Date.', color: 'warning' })
    return
  }

  const rateObj = matchedTuition.value?.obj_json ?? null
  const objLecturer = (form.lecturer || form.ta)
    ? { full_name: form.lecturer ?? null, ta: form.ta ?? null }
    : null

  const payload = {
    id: editingId.value,
    domain: domain.value,
    course_name: form.course_name,
    start_date: form.start_date,
    end_date: form.end_date || null,
    obj_lecturer: objLecturer,
    obj_rate: rateObj,
    pic: form.pic ?? null
  }

  ui.view2Show.isBusy = true
  try {
    await $fetch('/api/eap-course', {
      method: 'POST',
      body: payload
    })

    if (editingId.value) {
      snackbar.trigger({ message: `Course ${payload.course_name} updated.`, color: 'success' })
    } else {
      snackbar.trigger(
        rateObj
          ? { message: `Course ${payload.course_name} created.`, color: 'success' }
          : { message: `Course ${payload.course_name} created without a matching tuition rate.`, color: 'warning' }
      )
    }

    resetForm()
    await loadCourses()
  } catch (err) {
    snackbar.trigger({ message: err?.data?.statusMessage || err?.message || 'Failed to save course.', color: 'error' })
  } finally {
    ui.view2Show.isBusy = false
  }
}

// Hoisted Helpers & Factory Resetters
function resolveComp(type) {
  const compMap = {
    autocomplete: VAutocomplete,
    select: VSelect,
    text: VTextField,
    date: VTextField,
    number: resolveComponent('GEN_NumberField')
  }
  return compMap[type] ?? VTextField
}

function getInitialCourseForm() {
  return {
    subject_key: null,
    start_date: '',
    lecturer: null,
    ta: null,
    pic: null,
    course_name: '',
    end_date: '',
    rate_display: null
  }
}

function resetForm() {
  editingId.value = null
  originalCourseMeta.value = null
  Object.assign(form, getInitialCourseForm())
}

function canPromote(item) {
  const level = (item.course_name ?? '').split('-')[0] || ''
  return ['EAP1', 'EAP2', 'EAP3', 'EAP4', 'EFU1', 'EFU2', 'EFU3', 'EFU4'].includes(level)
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

function generateCourseName(subjectKey, startDate) {
  if (!subjectKey || !startDate) return ''
  const prefix = `${subjectKey}-${getMonthYearCode(startDate)}-`
  const maxSeq = arrObjCourse.value.reduce((max, row) => {
    const name = row.course_name ?? ''
    if (!name.startsWith(prefix)) return max
    const seq = Number(name.slice(prefix.length))
    return Number.isFinite(seq) && seq > max ? seq : max
  }, 0)
  return `${prefix}${maxSeq + 1}`
}

function syncDerivedFields() {
  const rateObj = matchedTuition.value?.obj_json ?? null
  form.rate_display = rateObj?.Rate != null ? Number(rateObj.Rate) : null
  form.end_date = rateObj?.duration_in_w ? addWeeks(form.start_date, rateObj.duration_in_w) : ''

  if (!form.subject_key || !form.start_date) {
    form.course_name = ''
    return
  }

  if (
    editingId.value &&
    originalCourseMeta.value &&
    originalCourseMeta.value.subject_key === form.subject_key &&
    getMonthYearCode(originalCourseMeta.value.start_date) === getMonthYearCode(form.start_date)
  ) {
    form.course_name = originalCourseMeta.value.course_name
    return
  }

  form.course_name = generateCourseName(form.subject_key, form.start_date)
}
</script>

<style scoped>
</style>
