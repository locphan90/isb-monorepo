<!--
  components/PermissionTree.vue
  Dùng:
    <PermissionTree :permissions="form.permissions" />
    <PermissionTree :permissions="form.permissions" :exclude-keys="['system', 'access-management']" :domains="['EAP']" />

  `excludeKeys`: key các menu CẤP TRÊN CÙNG không hiện trong cây (kèm cả menu con của chúng), dùng ở Access Menu.

  Menu có luật `domain` (config/menu.js) chỉ hiện khi domain đang chọn ở header được vào menu đó.
  `domains`: các domain của user đang được phân quyền (mảng, lấy từ cột Domain), dùng để nhắc khi user chưa có domain ở header.

  `permissions` là 1 reactive object, component này SỬA TRỰC TIẾP lên nó
  khi user tick/bỏ tick — cha chỉ cần đọc lại object này lúc Lưu.
-->
<template>
  <div class="permission-tree">
    <p v-if="loading" class="loading">Đang tải danh sách nút...</p>
    <!-- Cây đang hiện menu của domain ở header; user chưa thuộc domain đó thì tick quyền cũng chưa dùng được -->
    <p v-if="missingDomain" class="domain-hint">Add {{ headerDomain }} to this user's Domain so they can use these menus.</p>
    <PermissionTreeNode v-for="node in visibleNodes" :key="node.key" :node="node" :permissions="permissions"
      :button-catalog="buttonCatalog" />
  </div>
</template>

<script setup>
import { menuItems, permissionTreeNodes } from '~/config/menu.js'

const props = defineProps({
  permissions: { type: Object, required: true },
  excludeKeys: { type: Array, default: () => [] },
  domains: { type: Array, default: null },
})

// Cây lọc theo domain đang chọn ở header (đăng nhập domain nào thì phân quyền theo domain đó), không cần nhập Domain cho user trước.
// Header chưa có domain thì lọc theo `domains` của user đang phân quyền. Quyền của mục đang ẩn vẫn giữ nguyên trong `permissions`.
const userStore = useUserStore()
const headerDomain = computed(() => userStore.user.domain)
const treeDomains = computed(() => (headerDomain.value ? [headerDomain.value] : props.domains))
const visibleNodes = computed(() => permissionTreeNodes(menuItems, treeDomains.value).filter((n) => !props.excludeKeys.includes(n.key)))
const missingDomain = computed(() => !!headerDomain.value && props.domains !== null && !props.domains.includes(headerDomain.value))

const { getCatalog } = useButtonRegistry()
const buttonCatalog = ref({})
const loading = ref(true)

onMounted(async () => {
  buttonCatalog.value = await getCatalog()
  loading.value = false
})
</script>

<style scoped>
.permission-tree {
  font-size: 0.92rem;
}

.domain-hint {
  color: #b45309;
  font-size: 0.85rem;
  margin-bottom: 8px;
}

.loading {
  color: #94a3b8;
  font-size: 0.85rem;
  margin-bottom: 8px;
}
</style>