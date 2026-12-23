<script setup>
import { ref, computed } from "vue";
import { ArrowLeft, Plus, Pencil, Trash2, X } from "lucide-vue-next";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/financeService";

const props = defineProps({
  householdId: String,
  categories: Array,
});
const emit = defineEmits(["back", "updated"]);

const filterType = ref("expense"); // 'expense' | 'income'
const showModal = ref(false);
const editingId = ref(null);

const formName = ref("");
const formType = ref("expense");
const formIcon = ref("📌");
const formColor = ref("#29ABE2");
const saving = ref(false);
const errorMsg = ref("");

const EMOJI_OPTIONS = [
  "🏠",
  "🍜",
  "⛽",
  "💊",
  "☕",
  "🛍️",
  "🎁",
  "📌",
  "🛒",
  "🚗",
  "💡",
  "📱",
  "🎬",
  "✈️",
  "📚",
  "👶",
  "💰",
  "💵",
  "💳",
  "📈",
  "🏆",
  "💼",
  "🧾",
  "❤️",
];

const COLOR_OPTIONS = [
  "#29ABE2",
  "#10B981",
  "#EF4444",
  "#F59E0B",
  "#A855F7",
  "#EC4899",
  "#64748B",
  "#0EA5E9",
];

const filteredList = computed(() =>
  props.categories.filter((c) => c.type === filterType.value),
);

function openAdd() {
  editingId.value = null;
  formName.value = "";
  formType.value = filterType.value;
  formIcon.value = filterType.value === "income" ? "💰" : "📌";
  formColor.value = filterType.value === "income" ? "#10B981" : "#29ABE2";
  errorMsg.value = "";
  showModal.value = true;
}

function openEdit(cat) {
  editingId.value = cat.id;
  formName.value = cat.name;
  formType.value = cat.type;
  formIcon.value = cat.icon && cat.icon !== "tag" ? cat.icon : "📌";
  formColor.value = cat.color || "#29ABE2";
  errorMsg.value = "";
  showModal.value = true;
}

async function handleSave() {
  if (!formName.value.trim()) {
    errorMsg.value = "Vui lòng nhập tên hạng mục";
    return;
  }
  saving.value = true;
  errorMsg.value = "";
  try {
    const payload = {
      name: formName.value.trim(),
      type: formType.value,
      icon: formIcon.value,
      color: formColor.value,
    };
    if (editingId.value) {
      await updateCategory(editingId.value, payload);
    } else {
      await createCategory({
        household_id: props.householdId,
        ...payload,
        sort_order: props.categories.length + 1,
      });
    }
    showModal.value = false;
    emit("updated");
  } catch (err) {
    errorMsg.value = err.message || "Không thể lưu hạng mục";
  } finally {
    saving.value = false;
  }
}

async function handleDelete(cat) {
  if (
    !confirm(
      `Xóa hạng mục "${cat.name}"? Các giao dịch cũ vẫn được giữ lại nhưng sẽ không còn gắn hạng mục này.`,
    )
  ) {
    return;
  }
  await deleteCategory(cat.id);
  emit("updated");
}
</script>

<template>
  <div class="bg-[#F4F6F9] min-h-screen">
    <!-- Header xanh trời giống MISA -->
    <div
      class="bg-gradient-to-br from-[#1C98DC] via-[#29ABE2] to-[#56CCF2] text-white px-4 py-4 flex items-center justify-between sticky top-0 z-20"
    >
      <div class="flex items-center gap-2">
        <button
          @click="emit('back')"
          class="p-1.5 -ml-1.5 rounded-full hover:bg-white/15"
        >
          <ArrowLeft class="w-5 h-5" />
        </button>
        <h1 class="text-lg font-bold">Quản lý hạng mục</h1>
      </div>
      <button
        @click="openAdd"
        class="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/20 text-xs font-semibold active:scale-95"
      >
        <Plus class="w-4 h-4" /> Thêm mới
      </button>
    </div>

    <!-- Chuyển tab Chi / Thu -->
    <div
      class="bg-white px-4 py-2.5 border-b border-slate-100 grid grid-cols-2 gap-2"
    >
      <button
        @click="filterType = 'expense'"
        :class="
          filterType === 'expense'
            ? 'bg-[#FEF2F2] text-[#EF4444] border-[#EF4444]'
            : 'bg-slate-50 text-slate-500 border-transparent'
        "
        class="py-2 rounded-xl border text-sm font-bold transition"
      >
        Chi tiền
      </button>
      <button
        @click="filterType = 'income'"
        :class="
          filterType === 'income'
            ? 'bg-[#F0FDF4] text-[#16A34A] border-[#16A34A]'
            : 'bg-slate-50 text-slate-500 border-transparent'
        "
        class="py-2 rounded-xl border text-sm font-bold transition"
      >
        Thu tiền
      </button>
    </div>

    <!-- Danh sách hạng mục -->
    <div class="p-3 space-y-2">
      <div
        v-if="!filteredList.length"
        class="text-center py-10 text-xs text-slate-400"
      >
        Chưa có hạng mục nào. Bấm <strong>Thêm mới</strong> để tạo.
      </div>

      <div
        v-for="cat in filteredList"
        :key="cat.id"
        class="bg-white rounded-2xl px-4 py-3 shadow-sm flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <span
            class="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0"
            :style="{ backgroundColor: (cat.color || '#29ABE2') + '20' }"
          >
            {{ cat.icon && cat.icon !== "tag" ? cat.icon : "📌" }}
          </span>
          <span class="font-semibold text-sm text-slate-800 truncate">{{
            cat.name
          }}</span>
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button
            @click="openEdit(cat)"
            class="p-2 text-slate-400 hover:text-[#29ABE2] rounded-lg"
            title="Sửa"
          >
            <Pencil class="w-4 h-4" />
          </button>
          <button
            @click="handleDelete(cat)"
            class="p-2 text-slate-400 hover:text-red-500 rounded-lg"
            title="Xóa"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Thêm / Sửa hạng mục -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 bg-black/40 flex items-end justify-center"
    >
      <div
        class="w-full max-w-[480px] bg-white rounded-t-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div class="flex items-center justify-between">
          <h2 class="font-bold text-base text-slate-900">
            {{ editingId ? "Sửa hạng mục" : "Thêm hạng mục mới" }}
          </h2>
          <button
            @click="showModal = false"
            class="p-1.5 rounded-full bg-slate-100"
          >
            <X class="w-5 h-5 text-slate-600" />
          </button>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-500 mb-1"
            >Tên hạng mục</label
          >
          <input
            v-model="formName"
            type="text"
            placeholder="VD: Tiền điện nước, Thưởng..."
            class="w-full h-11 px-3 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#29ABE2]"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-500 mb-1"
            >Loại</label
          >
          <div class="grid grid-cols-2 gap-2">
            <button
              @click="formType = 'expense'"
              :class="
                formType === 'expense'
                  ? 'border-red-500 bg-red-50 text-red-600'
                  : 'border-slate-200 text-slate-500'
              "
              class="py-2 rounded-xl border text-sm font-semibold"
            >
              Chi tiền
            </button>
            <button
              @click="formType = 'income'"
              :class="
                formType === 'income'
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-600'
                  : 'border-slate-200 text-slate-500'
              "
              class="py-2 rounded-xl border text-sm font-semibold"
            >
              Thu tiền
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-500 mb-1.5"
            >Chọn biểu tượng</label
          >
          <div class="grid grid-cols-8 gap-1.5">
            <button
              v-for="em in EMOJI_OPTIONS"
              :key="em"
              @click="formIcon = em"
              :class="
                formIcon === em
                  ? 'bg-[#E0F4FD] ring-2 ring-[#29ABE2]'
                  : 'bg-slate-50'
              "
              class="h-9 rounded-lg text-lg flex items-center justify-center"
            >
              {{ em }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-500 mb-1.5"
            >Chọn màu sắc</label
          >
          <div class="flex gap-2.5 flex-wrap">
            <button
              v-for="col in COLOR_OPTIONS"
              :key="col"
              @click="formColor = col"
              :style="{ backgroundColor: col }"
              :class="
                formColor === col
                  ? 'ring-2 ring-offset-2 ring-slate-700 scale-110'
                  : ''
              "
              class="w-7 h-7 rounded-full transition"
            />
          </div>
        </div>

        <p v-if="errorMsg" class="text-xs text-red-600 font-medium text-center">
          {{ errorMsg }}
        </p>

        <button
          @click="handleSave"
          :disabled="saving"
          class="w-full py-3 rounded-xl bg-[#29ABE2] text-white font-bold text-sm disabled:opacity-60"
        >
          {{ saving ? "Đang lưu..." : "Lưu hạng mục" }}
        </button>
      </div>
    </div>
  </div>
</template>
