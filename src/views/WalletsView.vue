<script setup>
import { ref, computed } from "vue";
import { Plus, Trash2, Wallet, X } from "lucide-vue-next";
import {
  formatVND,
  createWallet,
  deleteWallet,
} from "../services/financeService";

const props = defineProps({
  householdId: String,
  wallets: Array,
});
const emit = defineEmits(["updated"]);

const showAdd = ref(false);
const name = ref("");
const initialBalance = ref("");
const isShared = ref(true);
const saving = ref(false);

const totalBalance = computed(() =>
  props.wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0),
);

function onBalanceInput(e) {
  const raw = e.target.value.replace(/[^\d]/g, "");
  initialBalance.value = raw ? Number(raw).toLocaleString("en-US") : "";
}

async function handleAddWallet() {
  if (!name.value.trim()) return;
  saving.value = true;
  try {
    await createWallet({
      household_id: props.householdId,
      name: name.value.trim(),
      type: "cash",
      initial_balance: Number(initialBalance.value.replace(/[^\d]/g, "")) || 0,
      is_shared: isShared.value,
    });
    name.value = "";
    initialBalance.value = "";
    showAdd.value = false;
    emit("updated");
  } finally {
    saving.value = false;
  }
}

async function handleDelete(w) {
  if (
    !confirm(`Xóa ví "${w.name}"? Các giao dịch thuộc ví này cũng sẽ bị xóa.`)
  )
    return;
  await deleteWallet(w.id);
  emit("updated");
}
</script>

<template>
  <div class="bg-[#F4F6F9] min-h-screen">
    <!-- Header xanh trời giống MISA -->
    <div
      class="bg-gradient-to-br from-[#1C98DC] via-[#29ABE2] to-[#56CCF2] text-white px-4 pt-5 pb-6"
    >
      <div class="flex items-center justify-between">
        <h1 class="text-lg font-bold">Tài khoản</h1>
        <button
          @click="showAdd = true"
          class="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/20 text-xs font-semibold"
        >
          <Plus class="w-4 h-4" /> Thêm ví
        </button>
      </div>
      <div class="mt-4">
        <p class="text-xs text-white/80">Tổng tiền</p>
        <p class="text-2xl font-bold mt-0.5">{{ formatVND(totalBalance) }}</p>
      </div>
    </div>

    <!-- Danh sách ví -->
    <div class="p-3 space-y-2.5 -mt-3">
      <div
        v-for="w in wallets"
        :key="w.id"
        class="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="w-11 h-11 rounded-xl bg-[#E0F4FD] text-[#29ABE2] flex items-center justify-center shrink-0"
          >
            <Wallet class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <p class="font-bold text-sm text-slate-800 truncate">
              {{ w.name }}
            </p>
            <p class="text-xs text-slate-400">
              {{ w.is_shared ? "Ví chung gia đình" : "Ví riêng" }}
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-bold text-sm text-slate-900">{{
            formatVND(w.balance)
          }}</span>
          <button
            @click="handleDelete(w)"
            class="p-1.5 text-slate-300 hover:text-red-500"
          >
            <Trash2 class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Thêm ví mới -->
    <div
      v-if="showAdd"
      class="fixed inset-0 z-50 bg-black/40 flex items-end justify-center"
    >
      <div class="w-full max-w-[480px] bg-white rounded-t-3xl p-5 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="font-bold text-base">Thêm ví mới</h2>
          <button
            @click="showAdd = false"
            class="p-1.5 rounded-full bg-slate-100"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-500 mb-1"
            >Tên ví / Tài khoản</label
          >
          <input
            v-model="name"
            type="text"
            placeholder="VD: Vietcombank, Tiền mặt, Quỹ tiết kiệm..."
            class="w-full h-11 px-3 border border-slate-300 rounded-xl text-sm outline-none focus:border-[#29ABE2]"
          />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-500 mb-1"
            >Số dư ban đầu (VNĐ)</label
          >
          <input
            :value="initialBalance"
            @input="onBalanceInput"
            type="text"
            inputmode="numeric"
            placeholder="0"
            class="w-full h-11 px-3 border border-slate-300 rounded-xl text-sm font-bold text-right outline-none focus:border-[#29ABE2]"
          />
        </div>

        <label class="flex items-center gap-2 text-sm text-slate-700 pt-1">
          <input
            v-model="isShared"
            type="checkbox"
            class="w-4 h-4 accent-[#29ABE2]"
          />
          Ví dùng chung 2 vợ chồng
        </label>

        <button
          @click="handleAddWallet"
          :disabled="saving"
          class="w-full py-3 rounded-xl bg-[#29ABE2] text-white font-bold text-sm disabled:opacity-60"
        >
          {{ saving ? "Đang tạo..." : "Lưu ví mới" }}
        </button>
      </div>
    </div>
  </div>
</template>
