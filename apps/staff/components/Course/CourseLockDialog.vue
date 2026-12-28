<!-- Khóa điểm từng học viên (hoặc cả khóa) của một course -->
<template>
  <v-dialog :model-value="modelValue" max-width="640">
    <v-card class="native-fields">
      <v-card-title>Lock grades — {{ course?.courseName }}</v-card-title>
      <v-card-text>
        <p class="hint">
          Whole course: <b>{{ courseLocked ? 'Locked' : 'Open' }}</b>. A locked course cannot import grades; a locked student is left out of the import.
        </p>
        <div class="tools">
          <v-btn variant="tonal" :loading="saving" @click="apply(!courseLocked, null)">{{ courseLocked ? 'Unlock course' : 'Lock whole course' }}</v-btn>
          <v-btn variant="tonal" :disabled="!selected.length || saving" @click="apply(true, selected)">Lock selected</v-btn>
          <v-btn variant="tonal" :disabled="!selected.length || saving" @click="apply(false, selected)">Unlock selected</v-btn>
        </div>
        <v-progress-linear v-if="loading" indeterminate />
        <table v-else>
          <thead>
            <tr>
              <th><input type="checkbox" aria-label="Select all" :checked="!!students.length && selected.length === students.length" @change="toggleAll"></th>
              <th>Student ID</th><th>Full name</th><th>Grades</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in students" :key="s.mssv">
              <td><input v-model="selected" type="checkbox" :value="s.mssv" :aria-label="s.mssv"></td>
              <td>{{ s.mssv }}</td><td>{{ s.name }}</td><td>{{ s.locked ? 'Locked' : 'Open' }}</td>
            </tr>
            <tr v-if="!students.length"><td colspan="4" class="hint">No students in this course.</td></tr>
          </tbody>
        </table>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="emit('update:modelValue', false)">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
import { courseErrorMessage } from '~/data/transformers/courseTransformer'
import { fetchCourseLocks, setCourseLocks } from '~/data/repositories/courseRepository'

const props = defineProps({ modelValue: Boolean, course: { type: Object, default: null }, domain: { type: String, default: '' } })
const emit = defineEmits(['update:modelValue', 'saved'])
const snackbar = useSnackbarStore()
const students = ref([])
const selected = ref([])
const courseLocked = ref(false)
const loading = ref(false)
const saving = ref(false)
const fail = (e) => snackbar.trigger({ message: courseErrorMessage(e), color: 'error' })
const toggleAll = (ev) => { selected.value = ev.target.checked ? students.value.map((s) => s.mssv) : [] }
const load = async () => { students.value = (await fetchCourseLocks(props.course.id, props.domain)).students }

watch(() => props.modelValue, async (open) => {
  if (!open) return
  courseLocked.value = !!props.course.gradeLocked
  students.value = []
  selected.value = []
  loading.value = true
  try { await load() } catch (e) { fail(e) } finally { loading.value = false }
})

async function apply(locked, mssv) {
  saving.value = true
  try {
    await setCourseLocks({ domain: props.domain, courseIds: [props.course.id], locked, ...(mssv ? { mssv } : {}) })
    if (!mssv) courseLocked.value = locked
    await load()
    selected.value = []
    emit('saved')
  } catch (e) { fail(e) } finally { saving.value = false }
}
</script>

<style scoped>
.tools { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.75rem 0; }
.hint { font-size: 0.85rem; color: #64748b; }
table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
th, td { text-align: left; padding: 0.35rem 0.6rem; border-bottom: 1px solid #e2e8f0; }
</style>
