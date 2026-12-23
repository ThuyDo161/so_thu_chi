<script setup>
import { computed } from "vue";
import { Trash2 } from "lucide-vue-next";
import { formatVND, deleteTransaction } from "../services/financeService";

const props = defineProps({
  transactions: Array,
});
const emit = defineEmits(["deleted"]);

// Gom nhóm giao dịch theo từng ngày giống MISA
const groupedByDate = computed(() => {
  const map = {};
  for (const tx of props.transactions) {
    if (!map[tx.tx_date])
      map[tx.tx_date] = { date: tx.tx_date, items: [], income: 0, expense: 0 };
    map[tx.tx_date].items.push(tx);
    if (tx.type === "income") map[tx.tx_date].income += Number(tx.amount);
    if (tx.type === "expense") map[tx.tx_date].expense += Number(tx.amount);
  }
  return Object.values(map).sort((a, b) => (a.date < b.date ? 1 : -1));
});

async function handleDelete(id) {
  if (!confirm("Xóa giao dịch này?")) return;
  await deleteTransaction(id);
  emit("deleted");
}
</script>

<template>
  <div class="p-4 space-y-3">
    <div
      v-if="groupedByDate.length === 0"
      class="text-center py-12 text-slate-400 text-sm"
    >
      Chưa có giao dịch nào trong tháng này
    </div>

    <div
      v-for="group in groupedByDate"
      :key="group.date"
      class="bg-white rounded-2xl shadow-sm overflow-hidden"
    >
      <div
        class="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs"
      >
        <span class="font-bold text-slate-700">{{ group.date }}</span>
        <div class="flex gap-3">
          <span v-if="group.income > 0" class="text-emerald-600 font-semibold"
            >+{{ formatVND(group.income) }}</span
          >
          <span v-if="group.expense > 0" class="text-red-600 font-semibold"
            >-{{ formatVND(group.expense) }}</span
          >
        </div>
      </div>

      <div class="divide-y divide-slate-100">
        <div
          v-for="tx in group.items"
          :key="tx.id"
          class="px-4 py-3 flex items-center justify-between gap-2"
        >
          <div class="min-w-0">
            <p class="font-semibold text-sm text-slate-900 truncate">
              {{
                tx.type === "transfer"
                  ? "Chuyển ví nội bộ"
                  : tx.category?.name || "Khác"
              }}
            </p>
            <p class="text-xs text-slate-400 truncate">
              {{ tx.wallet?.name
              }}<span v-if="tx.to_wallet"> → {{ tx.to_wallet.name }}</span>
              <span v-if="tx.note"> · {{ tx.note }}</span>
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span
              class="font-bold text-sm"
              :class="
                tx.type === 'income'
                  ? 'text-emerald-600'
                  : tx.type === 'expense'
                    ? 'text-red-600'
                    : 'text-blue-700'
              "
            >
              {{ tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""
              }}{{ formatVND(tx.amount) }}
            </span>
            <button
              @click="handleDelete(tx.id)"
              class="p-1 text-slate-300 hover:text-red-500"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
