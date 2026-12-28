<!--
  Khối nhập giảng viên / trợ giảng của một khóa (dùng ở form Create Course và hộp thoại sửa khóa).
  v-model = mảng dòng (xem emptyCourseLecturer ở courseSchema.js):
    { lecturer: { email, name } | null, role, cost_up, cost_qty, noofsection, individual_payment: 'Yes' | 'No', start_date, end_date, other_costs: [{ type, unit, unit_price, qty }] }
  Props:
    options      [{ email, name }]  danh sách giảng viên để chọn
    defaults     { cost_up, start_date, end_date }  giá trị mặc định cho dòng mới (Rate đã chọn của khóa, ngày đầu / cuối của khóa)
    rateOptions  [{ rate, note }]  các mức Rate để chọn (courseRateChoices: Rate hợp lệ của loại môn + quý, giống form tạo khóa); ô Rate (per hour)
                 của từng giảng viên là danh sách CHỌN trong các mức này, không nhập tay. note = giai đoạn hiệu lực, hiện trong ngoặc.
                 Giá trị đang lưu mà không thuộc các mức này (khóa cũ nhập tay) vẫn hiện để giữ nguyên, đổi sang mức khác thì không quay lại được.
    rateLoading  true khi đang tải danh sách Rate (ô Rate hiện thanh chờ)
  Thêm / xóa dòng thì phát ra mảng mới; sửa từng ô thì sửa thẳng trên dòng (cùng đối tượng với cha).
-->
<template>
  <div>
    <div class="section-head">
      <span class="label">{{ single ? 'Lecturer' : 'Lecturers / teaching assistants' }}</span>
      <v-btn v-if="!single" variant="tonal" @click="add">Add lecturer</v-btn>
    </div>

    <div v-for="(l, i) in modelValue" :key="i" class="lecturer-card">
      <!-- Hàng chính của giảng viên (CSS grid, một dòng ở màn hình rộng): Rate rộng hơn, Teaching hours và Sessions nhỏ lại để đủ chỗ hiện số tiền -->
      <div class="lecturer-main">
        <div class="c-lecturer">
          <v-autocomplete
            v-model="l.lecturer"
            :items="options"
            item-title="name"
            item-value="email"
            return-object
            :disabled="lockLecturer"
            label="Lecturer"
            no-data-text="No lecturers yet. Add them in Lecturer Profile"
          />
        </div>
        <div class="c-role"><v-select v-model="l.role" :items="COURSE_LECTURER_ROLES" label="Role" /></div>
        <div class="c-rate">
          <!-- Chỉ chọn trong các Rate đã định sẵn của khóa. Trong dropdown hiện kèm giai đoạn hiệu lực, còn trong ô chỉ hiện số tiền cho gọn -->
          <v-select
            v-model="l.cost_up"
            :items="rateItemsFor(l)"
            :disabled="!rateItemsFor(l).length"
            :loading="rateLoading"
            :placeholder="rateOptions.length ? undefined : 'No rate'"
            label="Rate (per hour)"
          >
            <!-- Dùng thẳng giá trị của dòng (l.cost_up), KHÔNG dựa vào hình dạng của `item` trong slot: Vuetify 4 truyền item gốc (không có .raw)
                 và truyền {} khi giá trị đang lưu không nằm trong danh sách (khóa cũ) -->
            <template #selection><span v-if="Number(l.cost_up) > 0" class="rate-selected">{{ formatAmount(l.cost_up) }}</span></template>
          </v-select>
        </div>
        <div class="c-hours">
          <v-text-field v-model.number="l.cost_qty" type="number" min="0" step="0.5" label="Teaching hours" />
        </div>
        <div class="c-sessions"><v-text-field v-model.number="l.noofsection" type="number" min="0" label="Sessions" /></div>
        <div v-if="!single" class="c-remove">
          <v-btn size="small" variant="text" color="error" :disabled="modelValue.length === 1" @click="remove(i)">Remove</v-btn>
        </div>
      </div>

      <v-row density="compact">
        <v-col cols="6" md="3"><v-text-field v-model="l.start_date" type="date" label="Start date" /></v-col>
        <v-col cols="6" md="3"><v-text-field v-model="l.end_date" type="date" label="End date" /></v-col>
        <v-col cols="6" md="3"><v-select v-model="l.individual_payment" :items="COURSE_INDIVIDUAL_PAYMENT" label="Individual Payment" /></v-col>
      </v-row>

      <!-- Chi phí khác trả cho giảng viên (ngoài lương dạy): Per Diem, Air Ticket, Other -->
      <div v-if="!single" class="costs">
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
  COURSE_LECTURER_ROLES, COURSE_INDIVIDUAL_PAYMENT, COURSE_COST_TYPES, COURSE_COST_UNITS, COURSE_COST_UNIT_BY_TYPE, COURSE_MAX_OTHER_COSTS,
  emptyCourseLecturer, emptyOtherCost
} from '~/data/schemas/courseSchema'
import { formatAmount } from '~/data/transformers/subjectTransformer'

const props = defineProps({
  modelValue: { type: Array, required: true },
  options: { type: Array, default: () => [] }, // [{ email, name }]
  defaults: { type: Object, default: () => ({}) }, // { cost_up, start_date, end_date } cho dòng mới
  rateOptions: { type: Array, default: () => [] }, // [{ rate, note }] các mức Rate để chọn
  rateLoading: { type: Boolean, default: false },
  lockLecturer: { type: Boolean, default: false }, // không cho đổi người (giảng viên đầu tiên đổi ở Edit)
  single: { type: Boolean, default: false } // chỉ một giảng viên, không nhập chi phí (chi phí ở Add Cost)
})
const emit = defineEmits(['update:modelValue'])

// Các lựa chọn của ô Rate: các mức Rate của khóa; nếu giá trị đang lưu của dòng này không thuộc các mức đó (khóa cũ nhập tay)
// thì thêm vào để vẫn hiện và giữ nguyên được
const rateItemsFor = (l) => {
  const items = props.rateOptions.map(o => ({ title: o.note ? `${formatAmount(o.rate)} (${o.note})` : formatAmount(o.rate), value: o.rate }))
  const cur = Number(l.cost_up)
  if (cur > 0 && !props.rateOptions.some(o => o.rate === cur)) items.push({ title: `${formatAmount(cur)} (current, not a course rate)`, value: cur })
  return items
}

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
.lecturer-main { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 12px; align-items: center; }
.lecturer-main .c-lecturer, .lecturer-main .c-remove { grid-column: 1 / -1; }
.rate-selected { white-space: nowrap; }
/* Màn hình rộng: một dòng. Rate (200px) rộng hơn Teaching hours (112px) và Sessions (92px); ô Lecturer lấy phần còn lại */
@media (min-width: 960px) {
  .lecturer-main { grid-template-columns: minmax(160px, 1fr) 160px 200px 112px 92px auto; }
  .lecturer-main .c-lecturer, .lecturer-main .c-remove { grid-column: auto; }
}
.lecturer-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem 0.75rem 0.25rem; margin-bottom: 0.75rem; }
.costs { background: #f8fafc; border-radius: 6px; padding: 0.25rem 0.75rem 0.25rem; margin-bottom: 0.5rem; }
.costs-head { display: flex; align-items: center; justify-content: space-between; }
.amount { text-align: right; font-size: 0.9rem; color: #475569; }
</style>
