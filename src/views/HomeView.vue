<script setup>
import { ref, computed } from "vue";
import {
  Eye,
  EyeOff,
  Bell,
  RefreshCw,
  ChevronRight,
  Settings,
} from "lucide-vue-next";
import { Doughnut } from "vue-chartjs";
import { Chart as ChartJS, ArcElement, Tooltip } from "chart.js";
import { formatVND } from "../services/financeService";

ChartJS.register(ArcElement, Tooltip);

const props = defineProps({
  wallets: Array,
  transactions: Array,
  currentMonth: Number,
  currentYear: Number,
  userName: { type: String, default: "Thuỳ & Trung" },
});
const emit = defineEmits(["go-transactions", "go-wallets", "refresh"]);

const hideBalance = ref(false);
const CHART_COLORS = [
  "#FACC15",
  "#EF4444",
  "#10B981",
  "#A855F7",
  "#38BDF8",
  "#F97316",
  "#64748B",
  "#EC4899",
];

const totalBalance = computed(() =>
  props.wallets.reduce((sum, w) => sum + Number(w.balance || 0), 0),
);
const monthIncome = computed(() =>
  props.transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0),
);
const monthExpense = computed(() =>
  props.transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0),
);
const diffAmount = computed(() => monthIncome.value - monthExpense.value);

// Tỷ lệ chiều cao 2 cột dọc Thu - Chi
const maxCol = computed(() =>
  Math.max(monthIncome.value, monthExpense.value, 1),
);
const incomeBarH = computed(() =>
  Math.max(
    (monthIncome.value / maxCol.value) * 86,
    monthIncome.value > 0 ? 10 : 4,
  ),
);
const expenseBarH = computed(() =>
  Math.max(
    (monthExpense.value / maxCol.value) * 86,
    monthExpense.value > 0 ? 10 : 4,
  ),
);

// Gom nhóm tỷ trọng chi tiêu theo hạng mục cho biểu đồ Donut
const categoryBreakdown = computed(() => {
  const map = {};
  for (const tx of props.transactions) {
    if (tx.type !== "expense") continue;
    const name = tx.category?.name || "Khác";
    map[name] = (map[name] || 0) + Number(tx.amount || 0);
  }
  const sorted = Object.entries(map)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  const total = sorted.reduce((s, i) => s + i.amount, 0) || 1;
  return sorted.slice(0, 6).map((item, idx) => ({
    ...item,
    percent: ((item.amount / total) * 100).toFixed(1),
    color: CHART_COLORS[idx % CHART_COLORS.length],
  }));
});

const doughnutData = computed(() => ({
  labels: categoryBreakdown.value.map((i) => i.name),
  datasets: [
    {
      data: categoryBreakdown.value.length
        ? categoryBreakdown.value.map((i) => i.amount)
        : [1],
      backgroundColor: categoryBreakdown.value.length
        ? categoryBreakdown.value.map((i) => i.color)
        : ["#E2E8F0"],
      borderWidth: 0,
      cutout: "62%",
    },
  ],
}));

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: { legend: { display: false }, tooltip: { enabled: true } },
};

const recentTx = computed(() => props.transactions.slice(0, 4));
</script>

<template>
  <div class="bg-[#F4F6F9] min-h-screen pb-4">
    <!-- Header xanh trời gradient giống hệt MISA -->
    <div
      class="bg-gradient-to-br from-[#1C98DC] via-[#29ABE2] to-[#56CCF2] text-white px-4 pt-5 pb-7 rounded-b-2xl"
    >
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div
            class="w-11 h-11 rounded-full bg-white/25 border border-white/40 flex items-center justify-center font-bold text-sm"
          >
            TT
          </div>
          <div>
            <p class="text-xs text-white/85">Xin chào!</p>
            <p class="font-bold text-base leading-tight">{{ userName }}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            @click="emit('refresh')"
            class="p-2 rounded-full bg-white/15 active:scale-95"
          >
            <RefreshCw class="w-4 h-4" />
          </button>
          <button class="p-2 rounded-full bg-white/15">
            <Bell class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Tổng số dư -->
      <div class="mt-5 flex items-center justify-between">
        <div>
          <p class="text-xs text-white/85">Tổng số dư</p>
          <div class="flex items-center gap-2 mt-1">
            <p class="text-2xl font-bold tracking-tight">
              {{ hideBalance ? "****** đ" : formatVND(totalBalance) }}
            </p>
            <button @click="hideBalance = !hideBalance" class="text-white/85">
              <EyeOff v-if="hideBalance" class="w-4 h-4" />
              <Eye v-else class="w-4 h-4" />
            </button>
          </div>
        </div>
        <button
          @click="emit('go-wallets')"
          class="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center"
        >
          <ChevronRight class="w-5 h-5" />
        </button>
      </div>
    </div>

    <!-- Card: Tình hình thu chi -->
    <div class="px-3 -mt-4 space-y-3">
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <div class="flex items-center justify-between mb-4">
          <h2 class="font-bold text-[15px] text-slate-800">
            Tình hình thu chi
          </h2>
          <div class="flex items-center gap-2">
            <button class="p-1.5 rounded-lg bg-slate-100 text-slate-500">
              <Settings class="w-4 h-4" />
            </button>
            <span
              class="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
            >
              Tháng {{ currentMonth }}/{{ currentYear }}
            </span>
          </div>
        </div>

        <!-- 2 cột dọc Thu - Chi + Số liệu bên phải -->
        <div class="flex items-end gap-4 pb-4 border-b border-slate-100">
          <div class="flex items-end gap-3 h-[100px] pl-1 shrink-0">
            <div class="flex flex-col items-center gap-1">
              <div
                class="w-9 bg-[#22C55E] rounded-t-md transition-all"
                :style="{ height: incomeBarH + 'px' }"
              ></div>
              <span class="text-[11px] text-slate-500">Thu</span>
            </div>
            <div class="flex flex-col items-center gap-1">
              <div
                class="w-9 bg-[#EF4444] rounded-t-md transition-all"
                :style="{ height: expenseBarH + 'px' }"
              ></div>
              <span class="text-[11px] text-slate-500">Chi</span>
            </div>
          </div>

          <div class="flex-1 space-y-2 text-[13px]">
            <div class="flex justify-between">
              <span class="text-slate-500">Tổng tiền thu</span>
              <span class="font-bold text-[#16A34A]">{{
                formatVND(monthIncome)
              }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-500">Tổng tiền chi</span>
              <span class="font-bold text-[#EF4444]">{{
                formatVND(monthExpense)
              }}</span>
            </div>
            <div class="flex justify-between pt-1.5 border-t border-slate-100">
              <span class="text-slate-700 font-medium">Chênh lệch</span>
              <span class="font-bold text-slate-900">{{
                formatVND(diffAmount)
              }}</span>
            </div>
          </div>
        </div>

        <!-- Biểu đồ Donut + % Hạng mục -->
        <div class="mt-4 flex items-center gap-4">
          <div class="w-[126px] h-[126px] shrink-0">
            <Doughnut :data="doughnutData" :options="doughnutOptions" />
          </div>
          <div class="flex-1 space-y-1.5 text-xs">
            <p v-if="!categoryBreakdown.length" class="text-slate-400">
              Chưa có khoản chi tháng này
            </p>
            <div
              v-for="item in categoryBreakdown"
              :key="item.name"
              class="flex items-center justify-between gap-2"
            >
              <div class="flex items-center gap-1.5 min-w-0">
                <span
                  class="w-2.5 h-2.5 rounded-full shrink-0"
                  :style="{ backgroundColor: item.color }"
                ></span>
                <span class="text-slate-600 truncate">{{ item.name }}</span>
              </div>
              <span class="font-bold text-slate-900 shrink-0"
                >{{ item.percent }}%</span
              >
            </div>
          </div>
        </div>

        <div class="mt-4 flex justify-end">
          <button
            @click="emit('go-transactions')"
            class="px-4 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 active:bg-slate-50"
          >
            Lịch sử ghi chép
          </button>
        </div>
      </div>

      <!-- Card: Ghi chép gần đây -->
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <div class="flex items-center justify-between mb-2">
          <h2 class="font-bold text-[15px] text-slate-800">Ghi chép gần đây</h2>
          <button
            @click="emit('go-transactions')"
            class="text-xs font-semibold text-[#29ABE2] flex items-center gap-0.5"
          >
            Xem tất cả <ChevronRight class="w-3.5 h-3.5" />
          </button>
        </div>
        <div
          v-if="!recentTx.length"
          class="py-4 text-center text-xs text-slate-400"
        >
          Chưa có giao dịch nào
        </div>
        <div v-else class="divide-y divide-slate-100">
          <div
            v-for="tx in recentTx"
            :key="tx.id"
            class="py-2.5 flex items-center justify-between gap-2"
          >
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-800 truncate">
                {{
                  tx.type === "transfer"
                    ? "Chuyển khoản"
                    : tx.category?.name || "Khác"
                }}
              </p>
              <p class="text-[11px] text-slate-400 truncate">
                {{ tx.tx_date }}<span v-if="tx.note"> · {{ tx.note }}</span>
              </p>
            </div>
            <span
              class="text-sm font-bold shrink-0"
              :class="
                tx.type === 'income'
                  ? 'text-[#16A34A]'
                  : tx.type === 'expense'
                    ? 'text-[#EF4444]'
                    : 'text-[#29ABE2]'
              "
            >
              {{ formatVND(tx.amount) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
