// [ADDED] Course form schema for dynamic v-for rendering
export const COURSE_SUBJECT_OPTIONS = [
  'EAP1', 'EAP2', 'EAP3', 'EAP4', 'EAP5',
  'GUP',
  'EFU1', 'EFU2', 'EFU3', 'EFU4', 'EFU5'
]
// [ADDED] Child table headers for nested students (adjust keys to match your StudentInCourse JSONB)
export const Header_StudentInCourse = [
  { title: 'Student ID', key: 'student_id', align: 'start' },
  { title: 'Student Name', key: 'full_name', align: 'start' },
  { title: 'Status', key: 'status', align: 'start' }
]

// [MODIFIED] Renamed Lecturer -> Teacher, replaced Course Name field with TA
export const COURSE_FORM_SCHEMA = [
  {
    key: 'subject_key',
    label: 'Subject',
    type: 'autocomplete',
    cols: 12,
    md: 2,
    itemsKey: 'subjects',
    noDataText: 'No subjects for this domain'
  },
  {
    key: 'start_date',
    label: 'Start Date',
    type: 'date',
    cols: 12,
    md: 2
  },
  {
    key: 'end_date',
    label: 'End Date',
    type: 'date',
    cols: 12,
    md: 2,
    readonly: true
  },
  {
    key: 'lecturer',
    label: 'Teacher',
    type: 'select',
    cols: 12,
    md: 3,
    itemsKey: 'lecturers',
    clearable: true,
    noDataText: 'No teachers yet. Add them in Lecturer Profile'
  },
  {
    key: 'ta',
    label: 'TA/CC',
    type: 'select',
    cols: 12,
    md: 3,
    itemsKey: 'lecturers',
    clearable: true,
    noDataText: 'No TAs yet. Add them in Lecturer Profile'
  },
  {
    key: 'pic',
    label: 'PIC',
    type: 'select',
    cols: 12,
    md: 2,
    itemsKey: 'pics',
    clearable: true,
    noDataText: 'No PIC configured for this domain'
  },
  {
    key: 'rate_display',
    label: 'Tuition Rate',
    type: 'number',
    cols: 12,
    md: 2,
    readonly: true
  },
]

// [MODIFIED] Renamed Lecturer -> Teacher and added TA column
export const HEADER_COURSE = [
  { title: 'Course Name', key: 'course_name', align: 'start' },
  { title: 'Start Date', key: 'start_date', align: 'start' },
  { title: 'End Date', key: 'end_date', align: 'start' },
  { title: 'Teacher', key: 'lecturer_name', align: 'start' },
  { title: 'TA/CC', key: 'ta_name', align: 'start' },
  { title: 'Tuition Rate', key: 'rate_formatted', align: 'end' },
  { title: 'PIC', key: 'pic', align: 'start' },
  { title: 'Actions', key: 'actions', sortable: false, align: 'center' }
]
