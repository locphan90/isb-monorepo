<template>
  <v-dialog v-model="isOpen" max-width="980" scrollable>
    <v-card>
      <v-card-title class="d-flex align-center justify-space-between py-3 px-4">
        <div>
          <span class="text-h6">Add Students to {{ targetCourse?.course_name }}</span>
        </div>
      </v-card-title>

      <v-divider />

      <v-card-text class="pa-4">
        <v-row dense class="align-center mb-2">
          <v-col cols="12" md="5">
            <v-text-field
              v-model="search"
              label="Search student ID or name"
              prepend-inner-icon="mdi-magnify"
              density="compact"
              clearable
              hide-details
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-switch
              v-model="matchLevelOnly"
              :label="`Only ${targetLevel} candidates`"
              color="primary"
              density="compact"
              hide-details
            />
          </v-col>
          <v-col cols="12" md="3" class="text-right text-body-2 text-medium-emphasis">
            Unassigned pool: {{ filteredStudents.length }} student(s)
          </v-col>
        </v-row>

        <v-data-table
          v-model="selectedIds"
          :headers="headers"
          :items="filteredStudents"
          :search="search"
          item-value="student_id"
          show-select
          density="compact"
          items-per-page="10"
          no-data-text="All matching students are already assigned to a class."
        >
          <template #item.latest_test="{ item }">
            <div class="d-flex align-center ga-2">
              <span class="font-weight-medium">
                {{ getLatestTest(item).TestName }} {{ getLatestTest(item).Score }}
              </span>
              <v-chip
                v-if="item.ieltsEq && item.ieltsEq.sourceTest !== 'IELTS'"
                size="x-small"
                color="secondary"
                variant="tonal"
              >
                ≈ IELTS {{ item.ieltsEq.Score }}
              </v-chip>
              <v-chip
                v-if="hasRetake(item)"
                size="x-small"
                color="info"
                variant="tonal"
              >
                Retake
              </v-chip>
            </div>
            <div class="text-caption text-medium-emphasis">
              L:{{ getLatestTest(item).Listening }}
              R:{{ getLatestTest(item).Reading }}
              S:{{ getLatestTest(item).Speaking }}
              W:{{ getLatestTest(item).Writing }}
            </div>
          </template>

          <template #item.placement="{ item }">
            <div class="d-flex align-center justify-center ga-1">
              <v-chip
                size="small"
                :color="item.placement === targetLevel ? 'success' : 'warning'"
                variant="tonal"
                :title="item.limitingBands.length ? `Pulled down by: ${item.limitingBands.join(', ')}` : ''"
              >
                {{ item.placement }}
              </v-chip>
              <v-chip
                v-if="item.source_type === 'Repeat'"
                size="x-small"
                color="error"
                variant="tonal"
              >
                Repeat
              </v-chip>
            </div>
            <div v-if="item.limitingBands.length" class="text-caption text-warning text-center">
              Low: {{ item.limitingBands.join(', ') }}
            </div>
          </template>
        </v-data-table>

        <div class="text-caption text-medium-emphasis mt-2">
          * mock students. Assigned students are removed from the pool when you open the next class (e.g. EAP1-2).
        </div>
      </v-card-text>

      <v-divider />

      <v-card-actions class="px-4 py-3">
        <v-btn
          color="primary"
          variant="flat"
          :disabled="selectedIds.length === 0"
          @click="confirmAdd"
        >
          Add {{ selectedIds.length }} Student(s)
        </v-btn>
        <v-spacer />
        <v-btn variant="text" @click="isOpen = false">Cancel</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup>
// [MODIFIED] Call renamed composable defineIELTSequivalent()
const {
  getLatestTest,
  hasRetake,
  toIeltsEquivalent,
  mapIeltsToEapLevel
} = defineIELTSequivalent()

const emit = defineEmits(['saved'])

// State
const isOpen = ref(false)
const targetCourse = ref(null)
const search = ref('')
const matchLevelOnly = ref(true)
const selectedIds = ref([])
const students = ref([])
const assignedMap = ref({}) // { [student_id]: course_name }

const headers = [
  { title: 'Student ID', key: 'student_id', align: 'start' },
  { title: 'Full Name', key: 'full_name', align: 'start' },
  { title: 'Latest English Test (Current)', key: 'latest_test', sortable: false },
  { title: 'Entry Score', key: 'entry_summary', align: 'start' },
  { title: 'Placement', key: 'placement', align: 'center' }
]

// Computed
const targetLevel = computed(() => (targetCourse.value?.course_name ?? '').split('-')[0] || '')

const enrichedStudents = computed(() =>
  students.value
    .filter((s) => !assignedMap.value[s.student_id])
    .map((s) => {
      const latest = getLatestTest(s)
      const entry = s.obj_english.AtEntry
      // [MODIFIED] Normalize to IELTS equivalent first, then map to EAP level
      const ieltsEq = toIeltsEquivalent(latest)
      const result = mapIeltsToEapLevel(ieltsEq)
      return {
        ...s,
        ieltsEq,
        entry_summary: `${entry.TestName} ${entry.Score}`,
        placement: s.placement ?? result.level,
        limitingBands: s.placement ? [] : result.limitingBands
      }
    })
)

const filteredStudents = computed(() => {
  if (!matchLevelOnly.value || !targetLevel.value) return enrichedStudents.value
  return enrichedStudents.value.filter((s) => s.placement === targetLevel.value)
})

// Main Actions
async function loadStudents(course) {
  students.value = getDummyStudents()
  return

  // Real call once Postgres RPC (e.g. rpc_get_eap_candidates) is ready:
  // const data = await $fetch('/api/eap-course/candidates', {
  //   query: { domain: course.domain, level: targetLevel.value, courseId: course.id }
  // })
  // students.value = data ?? []
}

async function open(course) {
  targetCourse.value = course
  selectedIds.value = []
  search.value = ''
  matchLevelOnly.value = true
  isOpen.value = true
  await loadStudents(course)
}

function confirmAdd() {
  const courseName = targetCourse.value.course_name
  const added = students.value.filter((s) => selectedIds.value.includes(s.student_id))

  for (const s of added) {
    assignedMap.value[s.student_id] = courseName
  }

  emit('saved', {
    courseId: targetCourse.value.id,
    courseName,
    students: added
  })
  isOpen.value = false
}

// Hoisted Helpers
function getDummyStudents() {
  return [
    {
      student_id: 'EAP26001',
      full_name: 'Nguyen Minh Khoa',
      source_type: 'Intake',
      obj_english: {
        AtEntry: { TestName: 'IELTS', Score: 4.0, Listening: 4.0, Reading: 3.5, Speaking: 4.5, Writing: 4.0 },
        Current: { TestName: 'IELTS', Score: 4.0, Listening: 4.0, Reading: 3.5, Speaking: 4.5, Writing: 4.0 }
      }
    },
    {
      student_id: 'EAP26002',
      full_name: 'Tran Thi Lan Anh',
      source_type: 'Intake',
      obj_english: {
        AtEntry: { TestName: 'IELTS', Score: 4.0, Listening: 3.5, Reading: 4.0, Speaking: 4.0, Writing: 3.5 },
        Current: { TestName: 'IELTS', Score: 4.5, Listening: 4.5, Reading: 4.5, Speaking: 4.5, Writing: 3.5 }
      }
    },
    {
      student_id: 'EAP26003',
      full_name: 'Le Hoang Nam',
      source_type: 'Intake',
      obj_english: {
        AtEntry: { TestName: 'PTE', Score: 32, Listening: 30, Reading: 34, Speaking: 33, Writing: 31 },
        Current: { TestName: 'PTE', Score: 32, Listening: 30, Reading: 34, Speaking: 33, Writing: 31 }
      }
    },
    {
      student_id: 'EAP26004',
      full_name: 'Pham Quoc Bao',
      source_type: 'Intake',
      obj_english: {
        AtEntry: { TestName: 'IELTS', Score: 4.0, Listening: 4.0, Reading: 4.0, Speaking: 4.0, Writing: 3.5 },
        Current: { TestName: 'IELTS', Score: 4.0, Listening: 4.0, Reading: 4.0, Speaking: 4.0, Writing: 3.5 }
      }
    },
    {
      student_id: 'EAP26005',
      full_name: 'Vo Ngoc Tram',
      source_type: 'Repeat',
      placement: 'EAP2',
      obj_english: {
        AtEntry: { TestName: 'IELTS', Score: 4.5, Listening: 4.5, Reading: 5.0, Speaking: 4.5, Writing: 4.5 },
        Current: { TestName: 'IELTS', Score: 4.5, Listening: 4.5, Reading: 5.0, Speaking: 4.5, Writing: 4.5 }
      }
    },
    {
      student_id: 'EAP26006',
      full_name: 'Do Gia Huy',
      source_type: 'Intake',
      obj_english: {
        AtEntry: { TestName: 'IELTS', Score: 3.5, Listening: 3.5, Reading: 3.5, Speaking: 4.0, Writing: 3.5 },
        Current: { TestName: 'IELTS', Score: 3.5, Listening: 3.5, Reading: 3.5, Speaking: 4.0, Writing: 3.5 }
      }
    },
    {
      student_id: 'EAP26007',
      full_name: 'Bui Thanh Ha',
      source_type: 'Intake',
      obj_english: {
        AtEntry: { TestName: 'PTE', Score: 35, Listening: 34, Reading: 36, Speaking: 35, Writing: 35 },
        Current: { TestName: 'PTE', Score: 35, Listening: 34, Reading: 36, Speaking: 35, Writing: 35 }
      }
    },
    {
      student_id: 'EAP26008',
      full_name: 'Hoang Duc Thinh',
      source_type: 'Intake',
      obj_english: {
        AtEntry: { TestName: 'IELTS', Score: 4.0, Listening: 4.0, Reading: 4.5, Speaking: 4.0, Writing: 3.5 },
        Current: { TestName: 'IELTS', Score: 4.0, Listening: 4.0, Reading: 4.5, Speaking: 4.0, Writing: 3.5 }
      }
    }
  ]
}

defineExpose({ open })
</script>
