<!--
  Grades: điểm của CHÍNH sinh viên đang đăng nhập, dạng form chỉ xem (không sửa được gì).
  Dữ liệu từ tbl_grade (server đọc theo MSSV của phiên đăng nhập): mỗi khóa một dòng gồm A1..A4, CourseTotal (= A1 + A2 + A3 + A4) và Grade.
  Học lại thì mỗi lần một dòng. Bảng rộng thì cuộn ngang trên điện thoại.
-->
<template>
  <div class="grades-page">
    <v-progress-linear v-if="loading" indeterminate />

    <template v-if="student">
      <div class="detail-header">
        <div>
          <h2>{{ displayName(student.fullName) }}</h2>
          <span class="mssv-badge">{{ student.mssv }}</span>
        </div>
      </div>

      <div class="detail-section">
        <h3>Grades</h3>

        <p v-if="loaded && !grades.length" class="empty">No grades have been recorded for you yet.</p>

        <div v-else class="table-wrap">
          <table class="grades-table">
            <thead>
              <tr>
                <th class="col-no">No.</th>
                <th class="col-left">Course</th>
                <th class="col-left">Subject</th>
                <th v-for="c in scoreColumns" :key="c.key">{{ c.label }}</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(g, i) in grades" :key="g.id">
                <td class="col-no">{{ i + 1 }}</td>
                <td class="col-left course-name">{{ g.courseName }}</td>
                <td class="col-left">{{ g.subject }}</td>
                <td v-for="c in scoreColumns" :key="c.key" :class="{ total: c.key === 'total' }">{{ formatScore(g[c.key]) }}</td>
                <td class="grade">{{ g.grade }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { displayName } from '#core/data/transformers/studentSelfEdit'
import { formatScore, SCORE_COLUMNS } from '~/data/transformers/studentGradesTransformer'

definePageMeta({ layout: 'student', title: 'Grades' })

const { loading, loaded, student, grades, load } = useStudentGrades()
// Cột A5..A8 chỉ hiện khi có dòng điểm dùng tới (EAP)
const scoreColumns = computed(() =>
  SCORE_COLUMNS.filter((c) => !c.optional || (grades.value || []).some((g) => g[c.key] !== null && g[c.key] !== undefined))
)
onMounted(load)
</script>

<style scoped>
.grades-page {
  max-width: 900px;
}

.empty {
  color: #94a3b8;
}

.detail-header {
  padding-bottom: 16px;
  border-bottom: 1px solid #e2e8f0;
  margin-bottom: 16px;
}

.detail-header h2 {
  margin: 0 0 4px;
}

.mssv-badge {
  display: inline-block;
  background: #eef2ff;
  color: #3730a3;
  font-size: 0.8rem;
  padding: 2px 8px;
  border-radius: 6px;
}

.detail-section h3 {
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
  margin: 0 0 10px;
}

.table-wrap {
  overflow-x: auto;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.grades-table {
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.grades-table th,
.grades-table td {
  padding: 10px 12px;
  text-align: center;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}

.grades-table th {
  background: #f1f5f9;
  color: #475569;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.grades-table tbody tr:last-child td {
  border-bottom: none;
}

.grades-table .col-left {
  text-align: left;
}

.grades-table .col-no {
  width: 44px;
  color: #94a3b8;
}

.course-name {
  font-weight: 600;
  color: #0f172a;
}

.total,
.grade {
  font-weight: 700;
  color: #0f172a;
}
</style>
