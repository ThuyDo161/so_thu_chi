<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { Bar, Doughnut } from "vue-chartjs";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { formatVND, getAllTransactions } from "../services/financeService";

ChartJS.register(
  BarElement,
  CategoryScale,
  LinearScale,
  ArcElement,
  Tooltip,
  Legend,
);

const props = defineProps({
  householdId: String,
  currentYear: Number,
});

const now = new Date();
const reportTab = ref("month"); // 'month' | 'year' | 'compare'
const selectedMonth = ref(now.getMonth() + 1);
const selectedYear = ref(props.currentYear || now.getFullYear());
const catFilterType = ref("expense"); // 'expense' | 'income'

const allTxs = ref([]);
const loading = ref(false);
const CHART_COLORS = [
  "#FACC15",
  "#EF4444",
  "#10B981",
  "#A855F7",
  "#38BDF8",
  "#F97316",
  "#64748B",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
];

async function loadAllData() {
  loading.value = true;
  try {
    allTxs.value = await getAllTransactions(props.householdId);
  } finally {
    loading.value = false;
  }
}

onMounted(loadAllData);

// Tự động lấy danh sách các năm thực tế có dữ liệu (cộng thêm năm hiện tại)
const availableYears = computed(() => {
  const set = new Set([selectedYear.value, now.getFullYear()]);
  for (const tx of allTxs.value) {
    if (tx.tx_date) set.add(Number(tx.tx_date.slice(0, 4)));
  }
  return Array.from(set).sort((a, b) => b - a);
});

// Giao dịch lọc theo năm đang chọn
const yearTxs = computed(() =>
  allTxs.value.filter(
    (t) => Number(t.tx_date.slice(0, 4)) === Number(selectedYear.value),
  ),
);

// Giao dịch lọc theo tháng + năm đang chọn
const monthTxs = computed(() =>
  yearTxs.value.filter(
    (t) => Number(t.tx_date.slice(5, 7)) === Number(selectedMonth.value),
  ),
);

// Hàm tính tổng Thu / Chi / Chênh lệch
function calcSummary(list) {
  let income = 0;
  let expense = 0;
  for (const t of list) {
    const amt = Number(t.amount || 0);
    if (t.type === "income") income += amt;
    else if (t.type === "expense") expense += amt;
  }
  return { income, expense, diff: income - expense };
}

const monthSummary = computed(() => calcSummary(monthTxs.value));
const yearSummary = computed(() => calcSummary(yearTxs.value));

// Hàm gom nhóm hạng mục (dùng chung cho cả Tháng và Năm, cả Thu và Chi)
function buildCategoryStats(list, type) {
  const map = {};
  for (const tx of list) {
    if (tx.type !== type) continue;
    const name = tx.category?.name || "Khác";
    const icon =
      tx.category?.icon && tx.category.icon !== "tag" ? tx.category.icon : "📌";
    const color = tx.category?.color || null;
    if (!map[name]) map[name] = { name, icon, color, amount: 0, count: 0 };
    map[name].amount += Number(tx.amount || 0);
    map[name].count += 1;
  }
  const arr = Object.values(map).sort((a, b) => b.amount - a.amount);
  const total = arr.reduce((s, i) => s + i.amount, 0) || 1;
  return arr.map((item, idx) => ({
    ...item,
    percent: ((item.amount / total) * 100).toFixed(1),
    color: item.color || CHART_COLORS[idx % CHART_COLORS.length],
  }));
}

const monthCatStats = computed(() =>
  buildCategoryStats(monthTxs.value, catFilterType.value),
);
const yearCatStats = computed(() =>
  buildCategoryStats(yearTxs.value, catFilterType.value),
);

function makeDoughnutData(stats) {
  return {
    labels: stats.map((i) => i.name),
    datasets: [
      {
        data: stats.length ? stats.map((i) => i.amount) : [1],
        backgroundColor: stats.length ? stats.map((i) => i.color) : ["#E2E8F0"],
        borderWidth: 0,
        cutout: "60%",
      },
    ],
  };
}

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: { legend: { display: false } },
};

// ==========================================
// 1. BẢNG TỔNG HỢP THU - CHI TỪNG NGÀY TRONG THÁNG
// ==========================================
const dailyRows = computed(() => {
  const map = {};
  for (const tx of monthTxs.value) {
    if (tx.type === "transfer") continue;
    const d = tx.tx_date;
    if (!map[d]) map[d] = { date: d, income: 0, expense: 0, count: 0 };
    if (tx.type === "income") map[d].income += Number(tx.amount || 0);
    if (tx.type === "expense") map[d].expense += Number(tx.amount || 0);
    map[d].count += 1;
  }
  return Object.values(map)
    .map((r) => ({ ...r, diff: r.income - r.expense }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
});

function formatShortDate(dateStr) {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}`;
}

// ==========================================
// 2. BIỂU ĐỒ CỘT 12 THÁNG TRONG NĂM
// ==========================================
const yearBarData = computed(() => {
  const incomes = Array(12).fill(0);
  const expenses = Array(12).fill(0);
  for (const tx of yearTxs.value) {
    const m = Number(tx.tx_date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) {
      if (tx.type === "income") incomes[m] += Number(tx.amount);
      if (tx.type === "expense") expenses[m] += Number(tx.amount);
    }
  }
  return {
    labels: [
      "T1",
      "T2",
      "T3",
      "T4",
      "T5",
      "T6",
      "T7",
      "T8",
      "T9",
      "T10",
      "T11",
      "T12",
    ],
    datasets: [
      {
        label: "Thu",
        data: incomes,
        backgroundColor: "#22C55E",
        borderRadius: 4,
      },
      {
        label: "Chi",
        data: expenses,
        backgroundColor: "#EF4444",
        borderRadius: 4,
      },
    ],
  };
});

const barOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: "top" } },
  scales: {
    y: {
      ticks: {
        callback: (v) =>
          v >= 1e6 ? v / 1e6 + "tr" : v >= 1e3 ? v / 1e3 + "k" : v,
      },
    },
  },
};

// ==========================================
// 3. SO SÁNH BÁO CÁO GIỮA CÁC NĂM CÓ DỮ LIỆU
// ==========================================
const compareYearRows = computed(() => {
  const map = {};
  for (const tx of allTxs.value) {
    if (!tx.tx_date || tx.type === "transfer") continue;
    const y = Number(tx.tx_date.slice(0, 4));
    if (!map[y]) map[y] = { year: y, income: 0, expense: 0 };
    if (tx.type === "income") map[y].income += Number(tx.amount || 0);
    if (tx.type === "expense") map[y].expense += Number(tx.amount || 0);
  }
  return Object.values(map)
    .map((r) => ({ ...r, diff: r.income - r.expense }))
    .sort((a, b) => a.year - b.year);
});

const compareBarData = computed(() => ({
  labels: compareYearRows.value.map((r) => `Năm ${r.year}`),
  datasets: [
    {
      label: "Thu",
      data: compareYearRows.value.map((r) => r.income),
      backgroundColor: "#22C55E",
      borderRadius: 4,
    },
    {
      label: "Chi",
      data: compareYearRows.value.map((r) => r.expense),
      backgroundColor: "#EF4444",
      borderRadius: 4,
    },
    {
      label: "Chênh lệch",
      data: compareYearRows.value.map((r) => r.diff),
      backgroundColor: "#29ABE2",
      borderRadius: 4,
    },
  ],
}));
</script>

<template>
  <div class="bg-[#F4F6F9] min-h-screen pb-4">
    <!-- Header xanh trời giống MISA -->
    <div
      class="bg-gradient-to-br from-[#1C98DC] via-[#29ABE2] to-[#56CCF2] text-white px-4 pt-4 pb-3 sticky top-0 z-20"
    >
      <div class="flex items-center justify-between">
        <h1 class="text-lg font-bold">Báo cáo</h1>
        <div v-if="reportTab !== 'compare'" class="flex items-center gap-1.5">
          <select
            v-if="reportTab === 'month'"
            v-model="selectedMonth"
            class="px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-bold outline-none"
          >
            <option v-for="m in 12" :key="m" :value="m" class="text-slate-900">
              Tháng {{ m }}
            </option>
          </select>
          <select
            v-model="selectedYear"
            class="px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-bold outline-none"
          >
            <option
              v-for="y in availableYears"
              :key="y"
              :value="y"
              class="text-slate-900"
            >
              Năm {{ y }}
            </option>
          </select>
        </div>
      </div>

      <!-- 3 tab con: Theo tháng | Theo năm | So sánh năm -->
      <div class="grid grid-cols-3 gap-1.5 mt-3 bg-white/15 p-1 rounded-xl">
        <button
          @click="reportTab = 'month'"
          :class="
            reportTab === 'month'
              ? 'bg-white text-[#1C98DC] shadow-sm'
              : 'text-white/90'
          "
          class="py-1.5 rounded-lg text-xs font-bold transition"
        >
          Theo tháng
        </button>
        <button
          @click="reportTab = 'year'"
          :class="
            reportTab === 'year'
              ? 'bg-white text-[#1C98DC] shadow-sm'
              : 'text-white/90'
          "
          class="py-1.5 rounded-lg text-xs font-bold transition"
        >
          Theo năm
        </button>
        <button
          @click="reportTab = 'compare'"
          :class="
            reportTab === 'compare'
              ? 'bg-white text-[#1C98DC] shadow-sm'
              : 'text-white/90'
          "
          class="py-1.5 rounded-lg text-xs font-bold transition"
        >
          So sánh năm
        </button>
      </div>
    </div>

    <div v-if="loading" class="p-8 text-center text-sm text-slate-400">
      Đang tổng hợp báo cáo...
    </div>

    <!-- ==================== TAB 1: THEO THÁNG ==================== -->
    <div v-else-if="reportTab === 'month'" class="p-3 space-y-3">
      <!-- Tổng hợp Thu - Chi tháng -->
      <div
        class="bg-white rounded-2xl p-4 shadow-sm grid grid-cols-3 gap-2 text-center"
      >
        <div>
          <p class="text-[11px] text-slate-400">
            Thu tháng {{ selectedMonth }}
          </p>
          <p class="text-xs font-bold text-[#16A34A] mt-0.5">
            {{ formatVND(monthSummary.income) }}
          </p>
        </div>
        <div>
          <p class="text-[11px] text-slate-400">
            Chi tháng {{ selectedMonth }}
          </p>
          <p class="text-xs font-bold text-[#EF4444] mt-0.5">
            {{ formatVND(monthSummary.expense) }}
          </p>
        </div>
        <div>
          <p class="text-[11px] text-slate-400">Chênh lệch</p>
          <p class="text-xs font-bold text-slate-900 mt-0.5">
            {{ formatVND(monthSummary.diff) }}
          </p>
        </div>
      </div>

      <!-- Hạng mục theo tháng (chuyển đổi Chi / Thu) -->
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-bold text-slate-800">
            Theo hạng mục tháng {{ selectedMonth }}
          </h2>
          <div class="flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
            <button
              @click="catFilterType = 'expense'"
              :class="
                catFilterType === 'expense'
                  ? 'bg-white text-[#EF4444] shadow-sm'
                  : 'text-slate-500'
              "
              class="px-2.5 py-1 rounded-md"
            >
              Chi
            </button>
            <button
              @click="catFilterType = 'income'"
              :class="
                catFilterType === 'income'
                  ? 'bg-white text-[#16A34A] shadow-sm'
                  : 'text-slate-500'
              "
              class="px-2.5 py-1 rounded-md"
            >
              Thu
            </button>
          </div>
        </div>

        <div
          v-if="!monthCatStats.length"
          class="text-center py-4 text-xs text-slate-400"
        >
          Chưa có dữ liệu
          {{ catFilterType === "expense" ? "chi" : "thu" }} tháng
          {{ selectedMonth }}/{{ selectedYear }}
        </div>
        <div v-else class="space-y-3">
          <div class="flex items-center gap-4">
            <div class="w-28 h-28 shrink-0">
              <Doughnut
                :data="makeDoughnutData(monthCatStats)"
                :options="doughnutOptions"
              />
            </div>
            <div class="flex-1 space-y-1.5 text-xs">
              <div
                v-for="item in monthCatStats.slice(0, 5)"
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

          <div class="divide-y divide-slate-100 border-t border-slate-100 pt-1">
            <div
              v-for="item in monthCatStats"
              :key="item.name"
              class="py-2 flex items-center justify-between text-xs"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-base">{{ item.icon }}</span>
                <span class="font-semibold text-slate-700 truncate">{{
                  item.name
                }}</span>
                <span class="text-[10px] text-slate-400"
                  >({{ item.count }} lần)</span
                >
              </div>
              <span
                class="font-bold shrink-0"
                :class="
                  catFilterType === 'income'
                    ? 'text-[#16A34A]'
                    : 'text-[#EF4444]'
                "
              >
                {{ formatVND(item.amount) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Bảng tổng hợp Thu - Chi từng ngày trong tháng -->
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <h2 class="text-sm font-bold text-slate-800 mb-3">
          Tổng hợp theo ngày (Tháng {{ selectedMonth }}/{{ selectedYear }})
        </h2>

        <div
          v-if="!dailyRows.length"
          class="text-center py-4 text-xs text-slate-400"
        >
          Chưa có giao dịch nào trong tháng này
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead>
              <tr class="text-slate-400 border-b border-slate-100">
                <th class="text-left py-2 font-semibold">Ngày</th>
                <th class="text-right py-2 font-semibold">Thu</th>
                <th class="text-right py-2 font-semibold">Chi</th>
                <th class="text-right py-2 font-semibold">Chênh lệch</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="row in dailyRows" :key="row.date">
                <td class="py-2.5 font-semibold text-slate-700">
                  {{ formatShortDate(row.date) }}
                </td>
                <td class="py-2.5 text-right text-[#16A34A] font-medium">
                  {{ row.income > 0 ? formatVND(row.income) : "-" }}
                </td>
                <td class="py-2.5 text-right text-[#EF4444] font-medium">
                  {{ row.expense > 0 ? formatVND(row.expense) : "-" }}
                </td>
                <td
                  class="py-2.5 text-right font-bold"
                  :class="row.diff >= 0 ? 'text-slate-800' : 'text-[#EF4444]'"
                >
                  {{ formatVND(row.diff) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 2: THEO NĂM ==================== -->
    <div v-else-if="reportTab === 'year'" class="p-3 space-y-3">
      <!-- Tổng hợp năm -->
      <div
        class="bg-white rounded-2xl p-4 shadow-sm grid grid-cols-3 gap-2 text-center"
      >
        <div>
          <p class="text-[11px] text-slate-400">Tổng thu</p>
          <p class="text-xs font-bold text-[#16A34A] mt-0.5">
            {{ formatVND(yearSummary.income) }}
          </p>
        </div>
        <div>
          <p class="text-[11px] text-slate-400">Tổng chi</p>
          <p class="text-xs font-bold text-[#EF4444] mt-0.5">
            {{ formatVND(yearSummary.expense) }}
          </p>
        </div>
        <div>
          <p class="text-[11px] text-slate-400">Chênh lệch</p>
          <p class="text-xs font-bold text-slate-900 mt-0.5">
            {{ formatVND(yearSummary.diff) }}
          </p>
        </div>
      </div>

      <!-- Biểu đồ cột 12 tháng -->
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <h2 class="text-sm font-bold text-slate-800 mb-3">
          Thu - Chi 12 tháng ({{ selectedYear }})
        </h2>
        <div class="h-56">
          <Bar :data="yearBarData" :options="barOptions" />
        </div>
      </div>

      <!-- Hạng mục trong năm (chuyển đổi Chi / Thu) -->
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-bold text-slate-800">
            Hạng mục năm {{ selectedYear }}
          </h2>
          <div class="flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
            <button
              @click="catFilterType = 'expense'"
              :class="
                catFilterType === 'expense'
                  ? 'bg-white text-[#EF4444] shadow-sm'
                  : 'text-slate-500'
              "
              class="px-2.5 py-1 rounded-md"
            >
              Chi
            </button>
            <button
              @click="catFilterType = 'income'"
              :class="
                catFilterType === 'income'
                  ? 'bg-white text-[#16A34A] shadow-sm'
                  : 'text-slate-500'
              "
              class="px-2.5 py-1 rounded-md"
            >
              Thu
            </button>
          </div>
        </div>

        <div
          v-if="!yearCatStats.length"
          class="text-center py-4 text-xs text-slate-400"
        >
          Chưa có dữ liệu {{ catFilterType === "expense" ? "chi" : "thu" }} năm
          {{ selectedYear }}
        </div>
        <div v-else class="space-y-3">
          <div class="flex items-center gap-4">
            <div class="w-28 h-28 shrink-0">
              <Doughnut
                :data="makeDoughnutData(yearCatStats)"
                :options="doughnutOptions"
              />
            </div>
            <div class="flex-1 space-y-1.5 text-xs">
              <div
                v-for="item in yearCatStats.slice(0, 5)"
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

          <div class="divide-y divide-slate-100 border-t border-slate-100 pt-1">
            <div
              v-for="item in yearCatStats"
              :key="item.name"
              class="py-2 flex items-center justify-between text-xs"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-base">{{ item.icon }}</span>
                <span class="font-semibold text-slate-700 truncate">{{
                  item.name
                }}</span>
                <span class="text-[10px] text-slate-400"
                  >({{ item.count }} lần)</span
                >
              </div>
              <span
                class="font-bold shrink-0"
                :class="
                  catFilterType === 'income'
                    ? 'text-[#16A34A]'
                    : 'text-[#EF4444]'
                "
              >
                {{ formatVND(item.amount) }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== TAB 3: SO SÁNH CÁC NĂM ==================== -->
    <div v-else class="p-3 space-y-3">
      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <h2 class="text-sm font-bold text-slate-800 mb-3">
          Biểu đồ so sánh các năm
        </h2>
        <div
          v-if="!compareYearRows.length"
          class="text-center py-6 text-xs text-slate-400"
        >
          Chưa có dữ liệu để so sánh
        </div>
        <div v-else class="h-60">
          <Bar :data="compareBarData" :options="barOptions" />
        </div>
      </div>

      <div class="bg-white rounded-2xl p-4 shadow-sm">
        <h2 class="text-sm font-bold text-slate-800 mb-3">
          Bảng đối chiếu giữa các năm
        </h2>
        <div
          v-if="!compareYearRows.length"
          class="text-center py-4 text-xs text-slate-400"
        >
          Chưa có dữ liệu
        </div>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead>
              <tr class="text-slate-400 border-b border-slate-100">
                <th class="text-left py-2 font-semibold">Năm</th>
                <th class="text-right py-2 font-semibold">Tổng thu</th>
                <th class="text-right py-2 font-semibold">Tổng chi</th>
                <th class="text-right py-2 font-semibold">Dư ròng</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="row in compareYearRows" :key="row.year">
                <td class="py-2.5 font-bold text-slate-800">{{ row.year }}</td>
                <td class="py-2.5 text-right text-[#16A34A] font-medium">
                  {{ formatVND(row.income) }}
                </td>
                <td class="py-2.5 text-right text-[#EF4444] font-medium">
                  {{ formatVND(row.expense) }}
                </td>
                <td
                  class="py-2.5 text-right font-bold"
                  :class="row.diff >= 0 ? 'text-[#29ABE2]' : 'text-[#EF4444]'"
                >
                  {{ formatVND(row.diff) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
