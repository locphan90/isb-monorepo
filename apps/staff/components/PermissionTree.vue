<!--
  components/PermissionTree.vue
  Dùng:
    <PermissionTree :permissions="form.permissions" />
    <PermissionTree :permissions="form.permissions" :exclude-keys="['system', 'access-management']" />

  `excludeKeys`: key các menu CẤP TRÊN CÙNG không hiện trong cây (kèm cả menu con của chúng), dùng ở Access Menu.

  `permissions` là 1 reactive object, component này SỬA TRỰC TIẾP lên nó
  khi user tick/bỏ tick — cha chỉ cần đọc lại object này lúc Lưu.
-->
<template>
  <div class="permission-tree">
    <p v-if="loading" class="loading">Đang tải danh sách nút...</p>
    <PermissionTreeNode v-for="node in visibleNodes" :key="node.key" :node="node" :permissions="permissions"
      :button-catalog="buttonCatalog" />
  </div>
</template>

<script setup>
import { menuItems } from '~/config/menu.js'

const props = defineProps({
  permissions: { type: Object, required: true },
  excludeKeys: { type: Array, default: () => [] },
})

const visibleNodes = computed(() => menuItems.filter((n) => !props.excludeKeys.includes(n.key)))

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

.loading {
  color: #94a3b8;
  font-size: 0.85rem;
  margin-bottom: 8px;
}
</style>
