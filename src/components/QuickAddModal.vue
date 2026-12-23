<script setup>
import { ref, computed, watch } from "vue";
import {
  X,
  History,
  Calendar,
  Wallet,
  FileText,
  ChevronRight,
} from "lucide-vue-next";
import { createTransaction } from "../services/financeService";

const props = defineProps({
  show: Boolean,
  householdId: String,
  wallets: Array,
  categories: Array,
});
const emit = defineEmits(["close", "saved"]);

const txType = ref("expense"); // 'expense' | 'income' | 'transfer'
const amountText = ref("");
const walletId = ref("");
const toWalletId = ref("");
const categoryId = ref("");
const note = ref("");
const txDate = ref(new Date().toISOString().slice(0, 10));
const saving = ref(false);
const errorMsg = ref("");

// Icon emoji gọn đẹp cho lưới "Mục hay dùng" kiểu MISA
const ICON_MAP = {
  "Nhà cửa": "🏠",
  "Ăn uống": "🍜",
  "Đi lại": "⛽",
  "Sức khỏe": "💊",
  "Ăn ngoài": "☕",
  "Mua sắm": "🛍️",
  "Hiếu hỉ": "🎁",
  Lương: "💰",
  "Thu nhập phụ": "💵",
};

function getEmoji(name = "") {
  for (const [key, icon] of Object.entries(ICON_MAP)) {
    if (name.includes(key)) return icon;
  }
  return "📌";
}

const filteredCategories = computed(() =>
  props.categories.filter((c) => c.type === txType.value),
);

watch(
  () => props.show,
  (isOpen) => {
    if (isOpen) {
      errorMsg.value = "";
      txDate.value = new Date().toISOString().slice(0, 10);
      if (!walletId.value && props.wallets.length)
        walletId.value = props.wallets[0].id;
      if (!toWalletId.value && props.wallets.length > 1)
        toWalletId.value = props.wallets[1].id;
      if (filteredCategories.value.length)
        categoryId.value = filteredCategories.value[0].id;
    }
  },
);

watch(txType, () => {
  categoryId.value = filteredCategories.value.length
    ? filteredCategories.value[0].id
    : "";
});

function onAmountInput(e) {
  const raw = e.target.value.replace(/[^\d]/g, "");
  amountText.value = raw ? Number(raw).toLocaleString("en-US") : "";
}

async function handleSave() {
  const amount = Number(amountText.value.replace(/[^\d]/g, "")) || 0;
  if (amount <= 0) {
    errorMsg.value = "Vui lòng nhập số tiền lớn hơn 0";
    return;
  }
  saving.value = true;
  errorMsg.value = "";
  try {
    await createTransaction({
      household_id: props.householdId,
      wallet_id: walletId.value,
      to_wallet_id: txType.value === "transfer" ? toWalletId.value : null,
      category_id:
        txType.value === "transfer" ? null : categoryId.value || null,
      type: txType.value,
      amount,
      tx_date: txDate.value,
      note: note.value.trim(),
    });
    amountText.value = "";
    note.value = "";
    emit("saved");
    emit("close");
  } catch (err) {
    errorMsg.value = err.message || "Không thể lưu giao dịch";
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div
    v-if="show"
    class="fixed inset-0 z-50 bg-[#F4F6F9] flex flex-col max-w-[480px] mx-auto"
  >
    <!-- Top bar: X | Dropdown Chi tiền | Lịch sử -->
    <div
      class="bg-white px-4 py-3 flex items-center justify-between border-b border-slate-100"
    >
      <button @click="emit('close')" class="p-1 text-slate-600">
        <X class="w-6 h-6" />
      </button>
      <select
        v-model="txType"
        class="px-4 py-1.5 rounded-full border border-[#29ABE2] text-[#29ABE2] font-bold text-sm bg-white outline-none"
      >
        <option value="expense">Chi tiền</option>
        <option value="income">Thu tiền</option>
        <option value="transfer">Chuyển khoản</option>
      </select>
      <button @click="emit('close')" class="p-1 text-slate-400">
        <History class="w-5 h-5" />
      </button>
    </div>

    <div class="flex-1 overflow-y-auto p-3 space-y-3">
      <!-- Ô Số tiền lớn căn giữa kiểu MISA -->
      <div class="bg-white rounded-2xl p-4 text-center shadow-sm">
        <p class="text-xs text-slate-400 mb-1">Số tiền</p>
        <div class="flex items-center justify-center gap-1">
          <input
            type="text"
            inputmode="numeric"
            :value="amountText"
            @input="onAmountInput"
            placeholder="0"
            class="w-48 text-center text-3xl font-bold outline-none bg-transparent"
            :class="
              txType === 'income'
                ? 'text-[#16A34A]'
                : txType === 'expense'
                  ? 'text-[#EF4444]'
                  : 'text-[#29ABE2]'
            "
          />
          <span class="text-2xl font-bold text-slate-400">đ</span>
        </div>
      </div>

      <!-- Lưới "Mục hay dùng" 4 cột giống hệt MISA -->
      <div
        v-if="txType !== 'transfer'"
        class="bg-white rounded-2xl p-4 shadow-sm"
      >
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-bold text-slate-600">Mục hay dùng</span>
          <span class="text-xs font-semibold text-[#29ABE2] flex items-center">
            Tất cả <ChevronRight class="w-3.5 h-3.5" />
          </span>
        </div>
        <div class="grid grid-cols-4 gap-2">
          <button
            v-for="c in filteredCategories"
            :key="c.id"
            @click="categoryId = c.id"
            class="flex flex-col items-center gap-1 p-2 rounded-xl transition"
            :class="
              categoryId === c.id
                ? 'bg-[#E0F4FD] ring-1 ring-[#29ABE2]'
                : 'hover:bg-slate-50'
            "
          >
            <span
              class="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xl"
            >
              {{ c.icon && c.icon !== "tag" ? c.icon : getEmoji(c.name) }}
            </span>
            <span
              class="text-[11px] text-center leading-tight text-slate-700 line-clamp-2"
            >
              {{ c.name.replace(/^\d+\.\s*/, "") }}
            </span>
          </button>
        </div>
      </div>

      <!-- Danh sách Ví, Ngày, Diễn giải -->
      <div
        class="bg-white rounded-2xl divide-y divide-slate-100 shadow-sm px-4"
      >
        <div class="py-3 flex items-center gap-3">
          <Wallet class="w-5 h-5 text-slate-400 shrink-0" />
          <select
            v-model="walletId"
            class="flex-1 text-sm font-medium bg-white outline-none"
          >
            <option v-for="w in wallets" :key="w.id" :value="w.id">
              {{ w.name }}
            </option>
          </select>
        </div>

        <div v-if="txType === 'transfer'" class="py-3 flex items-center gap-3">
          <Wallet class="w-5 h-5 text-[#29ABE2] shrink-0" />
          <select
            v-model="toWalletId"
            class="flex-1 text-sm font-medium bg-white outline-none"
          >
            <option v-for="w in wallets" :key="w.id" :value="w.id">
              Đến: {{ w.name }}
            </option>
          </select>
        </div>

        <div class="py-3 flex items-center gap-3">
          <Calendar class="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="date"
            v-model="txDate"
            class="flex-1 text-sm font-medium bg-white outline-none overflow-hidden"
          />
        </div>

        <div class="py-3 flex items-center gap-3">
          <FileText class="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            v-model="note"
            placeholder="Diễn giải"
            class="flex-1 text-sm outline-none"
          />
        </div>
      </div>

      <p v-if="errorMsg" class="text-center text-xs font-medium text-red-600">
        {{ errorMsg }}
      </p>
    </div>

    <!-- Nút Lưu lại full chiều ngang giống MISA -->
    <div
      class="p-3 bg-white border-t border-slate-100 pb-[max(12px,env(safe-area-inset-bottom))]"
    >
      <button
        @click="handleSave"
        :disabled="saving"
        class="w-full py-3.5 rounded-xl bg-[#29ABE2] text-white font-bold text-base shadow-sm active:opacity-90 disabled:opacity-60"
      >
        {{ saving ? "Đang lưu..." : "Lưu lại" }}
      </button>
    </div>
  </div>
</template>
