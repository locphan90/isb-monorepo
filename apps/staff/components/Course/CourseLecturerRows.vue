<!--
  Khối nhập giảng viên / trợ giảng của một khóa (dùng ở form Create Course và hộp thoại sửa khóa).
  v-model = mảng dòng (xem emptyCourseLecturer ở courseSchema.js):
    { lecturer: { email, name } | null, role, cost_up, cost_qty, noofsection, start_date, end_date, other_costs: [{ type, unit, unit_price, qty }] }
  Props:
    options      [{ email, name }]  danh sách giảng viên để chọn
    defaults     { cost_up, start_date, end_date }  giá trị mặc định cho dòng mới (Rate đã chọn của khóa, ngày đầu / cuối của khóa)
    rateOptions  [{ id, rate }]  các Rate đã chọn của khóa; có từ 2 Rate khác nhau trở lên thì hiện nút chọn nhanh dưới ô Rate của từng giảng viên
  Thêm / xóa dòng thì phát ra mảng mới; sửa từng ô thì sửa thẳng trên dòng (cùng đối tượng với cha).
-->
<template>
  <div>
    <div class="section-head">
      <span class="label">Lecturers / teaching assistants</span>
      <v-btn variant="tonal" @click="add">Add lecturer</v-btn>
    </div>

    <div v-for="(l, i) in modelValue" :key="i" class="lecturer-card">
      <v-row align="center" density="compact">
        <v-col cols="12" md="3">
          <v-autocomplete
            v-model="l.lecturer"
            :items="options"
            item-title="name"
            item-value="email"
            return-object
            label="Lecturer"
            no-data-text="No lecturers yet. Add them in Lecturer Profile"
          />
        </v-col>
        <v-col cols="6" md="2"><v-select v-model="l.role" :items="COURSE_LECTURER_ROLES" label="Role" /></v-col>
        <v-col cols="6" md="2"><v-text-field v-model.number="l.cost_up" type="number" min="0" label="Rate (per hour)" /></v-col>
        <v-col cols="6" md="2">
          <v-text-field v-model.number="l.cost_qty" type="number" min="0" step="0.5" label="Teaching hours" />
        </v-col>
        <v-col cols="6" md="2"><v-text-field v-model.number="l.noofsection" type="number" min="0" label="Sessions" /></v-col>
        <v-col cols="12" md="1">
          <v-btn size="small" variant="text" color="error" :disabled="modelValue.length === 1" @click="remove(i)">Remove</v-btn>
        </v-col>
      </v-row>

      <!-- Nhiều Rate đã chọn cho khóa: bấm để dùng nhanh Rate khác làm Rate của giảng viên này -->
      <div v-if="rateChoices.length > 1" class="rate-chips">
        <span class="hint">Course rates:</span>
        <v-chip
          v-for="r in rateChoices"
          :key="r.rate"
          size="small"
          :color="Number(l.cost_up) === r.rate ? 'primary' : undefined"
          @click="l.cost_up = r.rate"
        >{{ formatAmount(r.rate) }}</v-chip>
      </div>

      <v-row density="compact">
        <v-col cols="6" md="3"><v-text-field v-model="l.start_date" type="date" label="Start date" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="l.end_date" type="date" label="End date" /></v-col>
      </v-row>

      <!-- Chi phí khác trả cho giảng viên (ngoài lương dạy): Per Diem, Air Ticket, Other -->
      <div class="costs">
        <div class="costs-head">
          <span class="hint">Other costs</span>
          <v-btn
            size="small"
            variant="text"
            :disabled="(l.other_costs || []).length >= COURSE_MAX_OTHER_COSTS"
            @click="addCost(l)"
          >Add cost</v-btn>
        </div>
        <v-row v-for="(c, k) in l.other_costs" :key="k" align="center" density="compact">
          <v-col cols="6" md="3">
            <v-select v-model="c.type" :items="COURSE_COST_TYPES" label="Type" @update:model-value="onTypeChange(c)" />
          </v-col>
          <v-col cols="6" md="2"><v-select v-model="c.unit" :items="COURSE_COST_UNITS" label="Unit" /></v-col>
          <v-col cols="6" md="3"><v-text-field v-model.number="c.unit_price" type="number" min="0" label="Unit price" /></v-col>
          <v-col cols="6" md="2"><v-text-field v-model.number="c.qty" type="number" min="0" step="0.5" label="Qty" /></v-col>
          <v-col cols="10" md="1" class="amount">{{ formatAmount((Number(c.unit_price) || 0) * (Number(c.qty) || 0)) }}</v-col>
          <v-col cols="2" md="1">
            <v-btn size="small" variant="text" color="error" @click="removeCost(l, k)">Remove</v-btn>
          </v-col>
        </v-row>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  COURSE_LECTURER_ROLES, COURSE_COST_TYPES, COURSE_COST_UNITS, COURSE_COST_UNIT_BY_TYPE, COURSE_MAX_OTHER_COSTS,
  emptyCourseLecturer, emptyOtherCost
} from '~/data/schemas/courseSchema'
import { formatAmount } from '~/data/transformers/subjectTransformer'

const props = defineProps({
  modelValue: { type: Array, required: true },
  options: { type: Array, default: () => [] }, // [{ email, name }]
  defaults: { type: Object, default: () => ({}) }, // { cost_up, start_date, end_date } cho dòng mới
  rateOptions: { type: Array, default: () => [] } // [{ id, rate }]
})
const emit = defineEmits(['update:modelValue'])

// Rate khác nhau (bỏ trùng số tiền) để làm nút chọn nhanh
const rateChoices = computed(() => {
  const seen = new Set()
  return props.rateOptions.filter(r => (seen.has(r.rate) ? false : seen.add(r.rate)))
})

const add = () => emit('update:modelValue', [...props.modelValue, emptyCourseLecturer(props.defaults)])
const remove = (i) => emit('update:modelValue', props.modelValue.filter((_, idx) => idx !== i))

// Dòng đọc từ khóa cũ có thể chưa có mảng other_costs
const addCost = (l) => {
  if (!Array.isArray(l.other_costs)) l.other_costs = []
  l.other_costs.push(emptyOtherCost())
}
const removeCost = (l, k) => l.other_costs.splice(k, 1)
// Đổi loại chi phí thì gợi ý đơn vị tương ứng (Per Diem -> Day(s), Air Ticket -> Ticket(s)); vẫn đổi lại được
const onTypeChange = (c) => {
  const unit = COURSE_COST_UNIT_BY_TYPE[c.type]
  if (unit) c.unit = unit
}
</script>

<style scoped>
.section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; }
.label { font-size: 0.9rem; font-weight: 600; color: #64748b; }
.hint { font-size: 0.8rem; color: #64748b; }
.lecturer-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem 0.75rem 0.25rem; margin-bottom: 0.75rem; }
.rate-chips { display: flex; align-items: center; flex-wrap: wrap; gap: 0.4rem; margin: -0.25rem 0 0.5rem; }
.costs { background: #f8fafc; border-radius: 6px; padding: 0.25rem 0.75rem 0.25rem; margin-bottom: 0.5rem; }
.costs-head { display: flex; align-items: center; justify-content: space-between; }
.amount { text-align: right; font-size: 0.9rem; color: #475569; }
</style>
