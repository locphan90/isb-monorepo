<!--
  Access management > Access Menu
  Giống System > User Manager nhưng: không có SYS / SYSADMIN trong danh sách, không tạo user mới,
  chỉ thấy và chỉnh được user cùng domain với mình (SYS / SYSADMIN thấy hết; không có ô chọn Domain, server tự giới hạn
  theo domain của người đăng nhập), Role và Domain chỉ đọc,
  và cây phân quyền không có hai nhóm System, Access management.
  Dữ liệu đi qua /api/access-menu (server kiểm tra lại mọi điều trên, không tin trình duyệt).
-->
<template>
  <div class="user-mgmt">
    <div class="layout-grid">
      <div class="form-card">
        <div class="field">
          <label class="label">User ({{ users.length }})</label>
          <AppCombobox
            v-model="selectedEmail"
            :options="users"
            @select="onUserSelect"
            @clear="onClear"
          />
        </div>

        <template v-if="currentUser">
          <div class="field-row">
            <div class="field">
              <label class="label">Name</label>
              <input v-model="form.role.Name" placeholder="" />
            </div>
          </div>
          <div class="field-row">
            <div class="field field--sm">
              <label class="label">Role</label>
              <input :value="form.role.Rank" disabled />
            </div>
            <div class="field field--sm">
              <label class="label">Domain</label>
              <input :value="form.role.Domain" disabled />
            </div>
          </div>

          <div class="divider" />

          <div class="actions">
            <v-btn :loading="saving" :disabled="saving" @click="saveUser">Update</v-btn>
            <span class="spacer" />
            <v-btn
              v-if="currentUser.i_status !== STATUS.CANCELLED"
              :loading="saving"
              :disabled="saving"
              @click="retireUser"
            >
              Retire User
            </v-btn>
          </div>
        </template>
      </div>

      <!-- Cây phân quyền: không có System và Access management (chỉ SYS / SYSADMIN cấp được, ở User Manager) -->
      <div v-if="currentUser" class="form-card permissions-card">
        <div class="section-heading">Permissions</div>
        <PermissionTree :permissions="form.permissions" :exclude-keys="EXCLUDED_MENU_ROOTS" :domains="userDomains" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { menuItems, parseDomainList } from '~/config/menu.js'
import { STATUS } from '#core/data/schemas/recordStatus'
import { EXCLUDED_MENU_ROOTS } from '~/data/schemas/accessMenuSchema.js'
import { excludedMenuKeys, stripExcludedPermissions } from '~/data/transformers/accessMenu.js'
import * as accessMenuRepository from '~/data/repositories/accessMenuRepository.js'

definePageMeta({ title: 'Access Menu — Access management' })

const snackbar = useSnackbarStore()

const excluded = excludedMenuKeys(menuItems, EXCLUDED_MENU_ROOTS)

// ── data ────────────────────────────────────────────────────────────────────
const users = ref([]) // server đã bỏ user SYS / SYSADMIN và user ngoài domain của người dùng trang
const selectedEmail = ref('')
const currentUser = ref(null)
const saving = ref(false)

const form = reactive({
  role: { Name: '', Rank: '', Domain: '' },
  permissions: {}, // cây phân quyền (không gồm System / Access management) -> arr_json.PERMISSIONS
})

// Domain của user đang chọn (cột Domain, có thể nhiều domain): cây quyền chỉ hiện menu thuộc các domain này
const userDomains = computed(() => parseDomainList(form.role.Domain))

// Ghi lại cây quyền, xoá hết key cũ trước. Giữ nguyên identity của object reactive để PermissionTree không mất liên kết.
function fillPermissions(tree) {
  for (const k of Object.keys(form.permissions)) delete form.permissions[k]
  const visible = stripExcludedPermissions(tree, excluded)
  for (const [menuKey, entry] of Object.entries(visible)) {
    form.permissions[menuKey] = {
      menu: entry.menu === true,
      buttons: { ...(entry.buttons || {}) },
    }
  }
}

function resetForm() {
  form.role = { Name: '', Rank: '', Domain: '' }
  fillPermissions(null)
}

// ── fetch ───────────────────────────────────────────────────────────────────
async function loadUsers() {
  try {
    const data = await accessMenuRepository.fetchUsers()
    users.value = data.users
  } catch (e) {
    setFeedback(e.message, true)
  }
}

onMounted(loadUsers)

// ── events ──────────────────────────────────────────────────────────────────
function onUserSelect(u) {
  currentUser.value = u
  resetForm()

  if (u.obj_json) {
    form.role = {
      Name: u.obj_json.Name || '',
      Rank: u.obj_json.Rank || '',
      Domain: u.obj_json.Domain || '',
    }
  }

  fillPermissions(u.arr_json?.PERMISSIONS)
}

function onClear() {
  currentUser.value = null
  resetForm()
}

// ── save / retire ───────────────────────────────────────────────────────────
async function saveUser() {
  saving.value = true

  const payload = {
    name: form.role.Name.trim(), // Role và Domain chỉ đọc nên không gửi
    permissions: { ...form.permissions },
  }

  try {
    await accessMenuRepository.updateUser(currentUser.value.id, payload)
    setFeedback('User updated.', false)
    await reloadKeepingSelection()
  } catch (e) {
    setFeedback(e.message, true)
  } finally {
    saving.value = false
  }
}

async function retireUser() {
  if (!confirm(`Retire ${currentUser.value.email}? This will disable their access.`)) return

  saving.value = true

  try {
    await accessMenuRepository.retireUser(currentUser.value.id)
    setFeedback('User retired.', false)
    await reloadKeepingSelection()
  } catch (e) {
    setFeedback(e.message, true)
  } finally {
    saving.value = false
  }
}

// Tải lại danh sách rồi chọn lại đúng user đang sửa (nếu còn)
async function reloadKeepingSelection() {
  const id = currentUser.value?.id
  await loadUsers()
  const again = users.value.find((u) => u.id === id)
  if (again) {
    selectedEmail.value = again.email
    onUserSelect(again)
  } else {
    selectedEmail.value = ''
    onClear()
  }
}

// ── helpers ─────────────────────────────────────────────────────────────────
function setFeedback(message, error) {
  snackbar.trigger({ message, color: error ? 'error' : 'success' })
}
</script>

<style scoped>
.user-mgmt { max-width: 1180px; }

.layout-grid {
  display: grid;
  grid-template-columns: 360px 1fr;
  gap: 1rem;
  align-items: start;
}
@media (max-width: 900px) {
  .layout-grid { grid-template-columns: 1fr; }
}

.form-card {
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.permissions-card { min-height: 100%; }

.label {
  display: block;
  font-size: 0.9rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 0.35rem;
}

.field { display: flex; flex-direction: column; }

.field-row {
  display: flex;
  gap: 1rem;
}

.field-row .field { flex: 1; }
.field-row .field--sm { flex: 1 1 0; min-width: 0; }

.divider {
  border: none;
  border-top: 1px solid #f1f5f9;
  margin: 0;
}

.section-heading {
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #64748b;
}

.actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-top: 0.25rem;
}
.spacer { flex: 1; }

input, select {
  padding: 0.45rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 15px;
}
</style>
