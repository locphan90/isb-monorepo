<!--
  components/Admission/PreOfferTable.vue

  Danh sách Pre-Offer Manager (Admission > Pre-Offer Manager): bản ghi PREMBA (tbl_student, status 30-39).
    - Cột: PreID (= MSSV), Full Name, DOB, Gender, Phone No, Email, ID No, PRG, Status, Action (khai ở data/schemas/preOffer.js).
    - Filter Status: Prospect / Accepted / On Board (để trống = tất cả, kể cả Rejected).
    - Action: Google Drive (từ GDoc), Edit, Reject, Accept, On Board — mỗi action tự ẩn theo status của dòng và theo quyền nút.
    - Đầu trang: ô email + nút "Send registration link" gửi link đăng ký PRE-MBA (form ở app sinh viên) cho người đăng ký.
      Nhập nhiều email thì ngăn cách bằng ; (tối đa 20). Email đã được gửi link rồi thì báo lại, không gửi lần nữa. Cả khối ẩn nếu user không có quyền nút (pre_offer_send_link).
  Dữ liệu đọc / ghi qua /api/pre-offer* (server kiểm tra quyền menu admission-pre-offer và status).
-->
<template>
  <div class="pre-offer-page">
    <!-- v-show (không phải v-if) để PermBtn luôn được mount và tự đăng ký nút vào cây Phân quyền -->
    <div v-show="canSendLink" class="invite-bar">
      <input
        v-model="inviteEmail"
        type="email"
        placeholder="Applicant email(s) to send the PRE-MBA registration link (separate several with ;)..."
        class="search-input"
        aria-label="Applicant email"
        @keyup.enter="onSendInvite"
      />
      <PermBtn
        :menu-key="PRE_OFFER_MENU_KEY"
        :btn-key="PRE_OFFER_BUTTONS.SEND_LINK"
        label="Send registration link"
        :loading="inviting"
        @click="onSendInvite"
      >
        <AppIcon name="mdiEmailFastOutline" :size="18" class="mr-1" />
        Send registration link
      </PermBtn>
    </div>

    <div class="table-toolbar">
      <select v-model="statusFilter" class="status-select" aria-label="Status" @change="onSearchEnter">
        <option :value="null">All statuses</option>
        <option v-for="o in PREMBA_STATUS_FILTER_OPTIONS" :key="o.value" :value="o.value">{{ o.title }}</option>
      </select>
      <input v-model="search" placeholder="Search by PreID or name..." class="search-input" @keyup.enter="onSearchEnter" />
      <v-btn :loading="loading" @click="onSearchEnter">Search</v-btn>
    </div>

    <div class="table-scroll">
      <table class="pre-offer-table">
        <thead>
          <tr>
            <th v-for="c in PRE_OFFER_COLUMNS" :key="c.key">{{ c.label }}</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.id">
            <td v-for="c in PRE_OFFER_COLUMNS" :key="c.key">{{ r[c.key] }}</td>
            <td>{{ statusLabel(r.i_status) }}</td>
            <td class="actions-cell">
              <!-- Rê chuột vào icon hiện tên action. Bọc span để tooltip bám được vào PermBtn (nút bị ẩn do thiếu quyền thì span rỗng) -->
              <v-tooltip v-for="a in actionsFor(r)" :key="a.key" :text="a.label" location="top">
                <template #activator="{ props: tip }">
                  <span v-bind="tip" class="d-inline-block">
                    <PermBtn
                      :menu-key="PRE_OFFER_MENU_KEY"
                      :btn-key="a.key"
                      :label="a.label"
                      :aria-label="a.label"
                      icon
                      size="small"
                      variant="text"
                      @click="onAction(a, r)"
                    >
                      <AppIcon :name="a.icon" :size="18" />
                    </PermBtn>
                  </span>
                </template>
              </v-tooltip>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="!loading && rows.length === 0" class="empty">No data.</p>

    <div v-if="totalCount > 0" class="pagination">
      <span class="pagination-info">{{ rangeStart }}–{{ rangeEnd }} / {{ totalCount }}</span>
      <select v-model.number="pageSize" class="page-size-select" @change="onSearchEnter">
        <option :value="10">10 / page</option>
        <option :value="20">20 / page</option>
        <option :value="50">50 / page</option>
      </select>
      <v-btn size="small" variant="text" :disabled="page <= 1" @click="goToPage(page - 1)">‹ Previous</v-btn>
      <span class="pagination-page">Page {{ page }} / {{ totalPages }}</span>
      <v-btn size="small" variant="text" :disabled="page >= totalPages" @click="goToPage(page + 1)">Next ›</v-btn>
    </div>

    <PreOfferFormModal v-model="editOpen" :record="editRow" @saved="load" />
  </div>
</template>

<script setup>
import { PRE_OFFER_MENU_KEY, PRE_OFFER_BUTTONS, PRE_OFFER_COLUMNS, getPreOfferActionsFor } from '~/data/schemas/preOffer.js'
import { parseInviteEmails } from '~/data/transformers/preOffer.js'
import { PREMBA_STATUS_FILTER_OPTIONS, statusLabel } from '~/data/schemas/studentStatus.js'
import * as preOfferRepository from '~/data/repositories/preOfferRepository.js'

const snackbar = useSnackbarStore()
const { canButton } = usePermission()
const { run: runAction } = usePreOfferActions({ onChanged: () => load() })

const search = ref('')
const statusFilter = ref(null)
const rows = ref([])
const loading = ref(false)

const page = ref(1)
const pageSize = ref(20)
const totalCount = ref(0)
const totalPages = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize.value)))
const rangeStart = computed(() => (totalCount.value === 0 ? 0 : (page.value - 1) * pageSize.value + 1))
const rangeEnd = computed(() => Math.min(page.value * pageSize.value, totalCount.value))

// Action hiện ra cho từng dòng theo status của bản ghi đó
const actionsFor = (row) => getPreOfferActionsFor(row.i_status)

async function load() {
  loading.value = true
  try {
    const { data, count } = await preOfferRepository.fetchPreOfferList({
      search: search.value,
      page: page.value,
      pageSize: pageSize.value,
      statuses: statusFilter.value !== null ? [statusFilter.value] : [],
    })
    rows.value = data
    totalCount.value = count
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to load the list.', color: 'error' })
  } finally {
    loading.value = false
  }
}

onMounted(load)

// Đổi domain ở header thì tải lại danh sách từ trang 1
const userStore = useUserStore()
watch(() => userStore.user.domain, () => {
  page.value = 1
  load()
})

function onSearchEnter() {
  page.value = 1
  load()
}

function goToPage(p) {
  if (p < 1 || p > totalPages.value) return
  page.value = p
  load()
}

// ── Gửi link đăng ký PRE-MBA ──
const canSendLink = computed(() => canButton(PRE_OFFER_MENU_KEY, PRE_OFFER_BUTTONS.SEND_LINK))
const inviteEmail = ref('')
const inviting = ref(false)

// Ngày giờ Việt Nam dạng dd/mm/yyyy
const formatSentDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh' }) : '')

async function onSendInvite() {
  if (inviting.value) return
  const { emails, invalid } = parseInviteEmails(inviteEmail.value)
  if (invalid.length) {
    snackbar.trigger({ message: `Email is not valid: ${invalid[0]}`, color: 'error' })
    return
  }
  if (!emails.length) {
    snackbar.trigger({ message: 'Please enter an email address.', color: 'error' })
    return
  }
  inviting.value = true
  try {
    const results = await preOfferRepository.sendPreOfferInvite(emails.join('; '))
    const sent = results.filter((r) => r.status === 'sent')
    const already = results.filter((r) => r.status === 'already')
    const failed = results.filter((r) => r.status === 'failed')

    const parts = []
    if (sent.length) parts.push(sent.length === 1 ? `Registration link sent to ${sent[0].email}.` : `Registration link sent to ${sent.length} emails.`)
    if (already.length) {
      // Đã gửi trước đó: báo lại để không phải gửi lần nữa
      const list = already.map((r) => {
        const when = formatSentDate(r.sentAt)
        return `${r.email}${when ? ` (${when})` : ''}${r.registered ? ' - already registered' : ''}`
      })
      parts.push(`Already sent before, no need to send again: ${list.join(', ')}.`)
    }
    if (failed.length) parts.push(`Could not send to: ${failed.map((r) => r.email).join(', ')}. Please try again.`)

    snackbar.trigger({
      message: parts.join(' '),
      color: failed.length ? 'error' : already.length ? 'warning' : 'success',
      timeout: results.length > 1 || already.length ? 8000 : undefined,
    })
    // Ô nhập chỉ giữ lại những email lỗi để bấm gửi lại
    inviteEmail.value = failed.map((r) => r.email).join('; ')
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to send the link.', color: 'error' })
  } finally {
    inviting.value = false
  }
}

// Form Edit: mở với dòng được chọn; các action còn lại chạy thẳng (usePreOfferActions)
const editOpen = ref(false)
const editRow = ref(null)
function onAction(action, row) {
  if (action.run === 'edit') {
    editRow.value = row
    editOpen.value = true
    return
  }
  runAction(action, row)
}
</script>

<style scoped>
.pre-offer-page { width: 100%; }

/* Bảng giãn hết khung ngang; nếu cột quá nhiều thì cuộn ngang thay vì xuống hàng */
.table-scroll { width: 100%; overflow-x: auto; }

.invite-bar,
.table-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 14px;
}
.status-select {
  width: 130px;
  padding: 0.45rem 0.4rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 15px;
  background: #fff;
}
.search-input {
  flex: 1;
  min-width: 240px;
  max-width: 640px;
  padding: 0.45rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 15px;
}

.pre-offer-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}
.pre-offer-table th {
  text-align: left;
  padding: 8px 10px;
  background: #f1f5f9;
  color: #475569;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  white-space: nowrap;
}
.pre-offer-table td {
  padding: 8px 10px;
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}
.pre-offer-table tbody tr:hover td { background: #f8fafc; }
.actions-cell { display: flex; gap: 2px; }

.empty { color: #94a3b8; margin-top: 16px; }

.pagination {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  font-size: 0.85rem;
  color: #64748b;
}
.pagination-info { white-space: nowrap; }
.page-size-select {
  padding: 0.3rem 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.85rem;
}
.pagination-page { white-space: nowrap; }
</style>
