<!-- Student Advisor > Enrollment: khóa theo quý, danh sách lớp, đăng ký / bỏ / Fail sinh viên -->
<template>
  <div class="enroll-page">
    <div class="card native-fields">
      <v-row dense align="center">
        <v-col cols="12" md="1">
          <v-select v-model="quarter" :items="quarters" label="Quarter" hide-details @update:model-value="loadCourses" />
        </v-col>
        <v-col><v-btn variant="text" :loading="loading" @click="loadCourses">Reload</v-btn></v-col>
      </v-row>
    </div>

    <div class="card">
      <v-progress-linear v-if="loading" indeterminate />
      <p v-else-if="!courses.length" class="hint">No courses in this quarter.</p>
      <div v-else class="table-wrap">
        <table>
          <thead><tr><th>Course</th><th>Lecturer</th><th class="num">Enrolled</th><th class="actions">Actions</th></tr></thead>
          <tbody>
            <template v-for="c in courses" :key="c.id">
              <tr class="course" @click="toggle(c)">
                <td><strong>{{ c.courseName }}</strong><div class="hint">{{ c.subject }}</div></td>
                <td>{{ c.lecturer || '—' }}</td>
                <td class="num">{{ c.students }}</td>
                <td class="actions" @click.stop>
                  <v-tooltip text="Export student list" location="top">
                    <template #activator="{ props: tip }">
                      <span v-bind="tip" class="d-inline-block mr-1">
                        <PermBtn :menu-key="MENU" :btn-key="BTN.EXPORT" label="Export student list" icon size="small" variant="tonal" aria-label="Export student list" :loading="busy === `x${c.id}`" @click="exportList(c)"><AppIcon name="mdiFileExcelOutline" :size="18" /></PermBtn>
                      </span>
                    </template>
                  </v-tooltip>
                  <v-tooltip text="Enroll" location="top">
                    <template #activator="{ props: tip }">
                      <span v-bind="tip" class="d-inline-block mr-1">
                        <PermBtn :menu-key="MENU" :btn-key="BTN.ENROLL" label="Enroll" icon size="small" variant="tonal" aria-label="Enroll" @click="openEnroll(c)"><AppIcon name="mdiAccountPlus" :size="18" /></PermBtn>
                      </span>
                    </template>
                  </v-tooltip>
                </td>
              </tr>
              <tr v-if="openId === c.id">
                <td colspan="4" class="sub">
                  <v-progress-linear v-if="loadingStudents" indeterminate />
                  <p v-else-if="!students.length" class="hint">No students enrolled.</p>
                  <table v-else>
                    <thead><tr><th>MSSV</th><th>Full Name</th><th>Klass</th><th class="actions">Actions</th></tr></thead>
                    <tbody>
                      <tr v-for="s in students" :key="s.mssv">
                        <td>{{ s.mssv }}</td>
                        <td>{{ s.fullName }} <v-chip v-if="s.grade" size="x-small" class="ml-1">{{ s.grade }}</v-chip></td>
                        <td>{{ s.klass }}</td>
                        <td class="actions">
                          <v-tooltip text="Remove from course" location="top">
                    <template #activator="{ props: tip }">
                      <span v-bind="tip" class="d-inline-block mr-1">
                        <PermBtn :menu-key="MENU" :btn-key="BTN.REMOVE" label="Remove from course" icon size="small" variant="tonal" aria-label="Remove from course" :disabled="c.locked || s.locked" @click="ask('remove', c, s)"><AppIcon name="mdiAccountRemove" :size="18" /></PermBtn>
                      </span>
                    </template>
                  </v-tooltip>
                          <v-tooltip text="Fail" location="top">
                    <template #activator="{ props: tip }">
                      <span v-bind="tip" class="d-inline-block mr-1">
                        <PermBtn :menu-key="MENU" :btn-key="BTN.FAIL" label="Fail" icon size="small" variant="tonal" aria-label="Fail" color="error" :disabled="c.locked || s.locked || s.grade === 'F'" @click="ask('fail', c, s)"><AppIcon name="mdiCloseCircleOutline" :size="18" /></PermBtn>
                      </span>
                    </template>
                  </v-tooltip>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <v-dialog v-model="enrollOpen" max-width="860" scrollable>
      <v-card>
        <v-card-title>Enroll — {{ course?.courseName }}</v-card-title>
        <v-card-text class="native-fields">
          <v-row dense align="center">
            <v-col cols="12" sm="3"><v-select v-model="klass" :items="klassItems" label="Klass" hide-details /></v-col>
            <v-col cols="12" sm="6"><v-btn :disabled="!klass" :loading="busy === 'klass'" @click="enrollKlass">Enroll Selected Klass</v-btn></v-col>
          </v-row>
          <!-- <v-checkbox v-model="includeAll" label="Include students who are not current (deferred, dropped, graduated, applicants)" hide-details /> -->
          <v-divider class="my-3" />
          <v-row dense align="center">
            <v-col cols="12" sm="3"><v-text-field v-model="search" label="MSSV" hide-details @keyup.enter="findStudent" /></v-col>
            <v-col cols="12" sm="6"><v-btn variant="tonal" :disabled="!search.trim()" :loading="busy === 'find'" @click="findStudent">Find and add to list</v-btn></v-col>
          </v-row>
          <p class="hint mt-3">Current and deferred students who failed this subject and have not passed or started retaking it, plus students you add by MSSV.</p>
          <v-progress-linear v-if="loadingCandidates" indeterminate />
          <p v-else-if="!candidates.length" class="hint">No students in the list.</p>
          <div v-else class="table-wrap">
            <table>
              <thead><tr><th>MSSV</th><th>Full Name</th><th>Klass</th><th class="actions">Actions</th></tr></thead>
              <tbody>
                <tr v-for="s in candidates" :key="s.mssv">
                  <td>{{ s.mssv }}</td><td>{{ s.fullName }}</td><td>{{ s.klass }}</td>
                  <td class="actions"><v-btn size="small" variant="tonal" :loading="busy === `e${s.mssv}`" @click="enrollOne(s)">Enroll</v-btn></td>
                </tr>
              </tbody>
            </table>
          </div>
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn variant="text" @click="enrollOpen = false">Close</v-btn></v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="confirmOpen" max-width="440">
      <v-card>
        <v-card-title>{{ pending?.type === 'fail' ? 'Mark as Fail?' : 'Remove from course?' }}</v-card-title>
        <v-card-text>
          {{ pending?.student.mssv }} · {{ pending?.student.fullName }} — {{ pending?.course.courseName }}.
          <template v-if="pending?.type === 'fail'">The grade will be set to F.</template>
          <template v-else-if="pending?.student.hasResult">This student already has results in this course; they will be removed too.</template>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="confirmOpen = false">Cancel</v-btn>
          <v-btn color="error" :loading="busy === 'confirm'" @click="confirmChange">Confirm</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup>
// data/ không được Nuxt tự quét nên phải import tay
import { enrollmentRepository as repo } from '~/data/repositories/enrollmentRepository'
import { ENROLLMENT_MENU_KEY as MENU, ENROLLMENT_BUTTONS as BTN } from '~/data/schemas/enrollmentSchema'

definePageMeta({ title: 'Enrollment — Student Advisor' })

const snackbar = useSnackbarStore()
const { user } = storeToRefs(useUserStore())

const quarter = ref('')
const quarters = ref([])
const courses = ref([])
const loading = ref(false)
const busy = ref('')

const openId = ref(null)
const students = ref([])
const loadingStudents = ref(false)

const ERRORS = {
  COURSE_LOCKED: 'This course is locked.',
  STUDENT_GRADE_LOCKED: "This student's grade is locked.",
  COURSE_NOT_FOUND: 'Course not found. Please reload.',
  STUDENT_NOT_FOUND: 'No matching student found.',
  FORBIDDEN: 'You do not have permission to do this.',
}
const fail = (e) => snackbar.trigger({ message: ERRORS[e?.data?.statusMessage] || 'Something went wrong. Please try again.', color: 'error' })

// Chạy một thao tác, hiện vòng quay ở đúng nút và báo lỗi chung
async function run(key, fn) {
  busy.value = key
  try { await fn() } catch (e) { fail(e) } finally { busy.value = '' }
}

async function loadCourses() {
  loading.value = true
  openId.value = null
  try {
    const res = await repo.courses(quarter.value)
    quarter.value = res.quarter
    quarters.value = res.quarters
    courses.value = res.courses
  } catch (e) {
    fail(e)
  } finally {
    loading.value = false
  }
}
watch(() => user.value?.domain, () => { courses.value = []; loadCourses() }, { immediate: true })

async function loadStudents(c) {
  loadingStudents.value = true
  try {
    const rows = await repo.students(c.id)
    if (openId.value !== c.id) return
    students.value = rows
    c.students = rows.length
  } catch (e) {
    fail(e)
  } finally {
    loadingStudents.value = false
  }
}
function toggle(c) {
  openId.value = openId.value === c.id ? null : c.id
  students.value = []
  if (openId.value) loadStudents(c)
}

const exportList = (c) => run(`x${c.id}`, async () => {
  const url = URL.createObjectURL(await repo.exportList(c.id))
  const a = document.createElement('a')
  a.href = url
  a.download = `StudentList_${c.courseName.replace(/[\\/:*?"<>|]+/g, '-')}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
})

// ── Đăng ký ──
const enrollOpen = ref(false)
const course = ref(null)
const candidates = ref([])
const loadingCandidates = ref(false)
const search = ref('')
const klass = ref('')
const klasses = ref([])
const includeAll = ref(false)
const klassItems = computed(() => klasses.value.map((k) => ({
  value: k.klass, title: `${k.klass} (${includeAll.value ? k.total : k.current})`,
})))

async function openEnroll(c) {
  course.value = c
  candidates.value = []
  search.value = ''
  klass.value = ''
  includeAll.value = false
  enrollOpen.value = true
  loadingCandidates.value = true
  try {
    const [failed, list] = await Promise.all([repo.failed(c.id), repo.klasses()])
    if (course.value?.id !== c.id) return
    candidates.value = failed
    klasses.value = list
  } catch (e) {
    fail(e)
  } finally {
    loadingCandidates.value = false
  }
}

const findStudent = () => run('find', async () => {
  const found = await repo.find(search.value.trim())
  // Gõ đúng MSSV thì chỉ thêm người đó; gõ một phần thì thêm tối đa 20 người khớp
  const exact = found.filter((s) => s.mssv.toLowerCase() === search.value.trim().toLowerCase())
  const rows = exact.length ? exact : found
  if (!rows.length) return snackbar.trigger({ message: 'No matching student found.', color: 'warning' })
  const have = new Set(candidates.value.map((s) => s.mssv))
  candidates.value = [...rows.filter((s) => !have.has(s.mssv)), ...candidates.value]
  search.value = ''
})

async function afterEnroll({ added, skipped }) {
  snackbar.trigger({ message: `Enrolled ${added}${skipped ? `, ${skipped} already in the course` : ''}.`, color: 'success' })
  if (openId.value === course.value.id) await loadStudents(course.value)
  else course.value.students += added
}
const enrollOne = (s) => run(`e${s.mssv}`, async () => {
  const res = await repo.add({ courseId: course.value.id, mssv: s.mssv })
  candidates.value = candidates.value.filter((x) => x.mssv !== s.mssv)
  await afterEnroll(res)
})
const enrollKlass = () => run('klass', async () => {
  await afterEnroll(await repo.add({ courseId: course.value.id, klass: klass.value, includeAll: includeAll.value }))
  candidates.value = await repo.failed(course.value.id)
})

// ── Bỏ khỏi lớp / Fail ──
const confirmOpen = ref(false)
const pending = ref(null)
function ask(type, c, student) {
  pending.value = { type, course: c, student }
  confirmOpen.value = true
}
const confirmChange = () => run('confirm', async () => {
  const { type, course: c, student } = pending.value
  await repo[type](c.id, student.mssv)
  confirmOpen.value = false
  snackbar.trigger({ message: type === 'fail' ? 'Marked as Fail.' : 'Student removed.', color: 'success' })
  await loadStudents(c)
})
</script>

<style scoped>
.enroll-page { width: 100%; display: flex; flex-direction: column; gap: 1rem; }
.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem; }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: 0.5rem; border-bottom: 1px solid #e2e8f0; }
.num { text-align: right; width: 90px; }
.actions { text-align: right; white-space: nowrap; }
.course { cursor: pointer; }
.sub { background: #f8fafc; padding-left: 2rem; }
.hint { color: #64748b; font-size: 0.85rem; }
</style>
