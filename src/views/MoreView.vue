<script setup>
import { ref } from "vue";
import {
  FileSpreadsheet,
  List,
  ChevronRight,
  RefreshCw,
  Tags,
} from "lucide-vue-next";
import * as XLSX from "xlsx";
import { getTransactionsByYear } from "../services/financeService";

const props = defineProps({
  householdId: String,
  currentYear: Number,
});
const emit = defineEmits(["go-transactions", "go-categories", "refresh"]);
const exporting = ref(false);

async function exportExcel() {
  exporting.value = true;
  try {
    const txs = await getTransactionsByYear(
      props.householdId,
      props.currentYear,
    );
    const rows = txs.map((t) => ({
      Ngày: t.tx_date,
      Loại:
        t.type === "income"
          ? "Thu"
          : t.type === "expense"
            ? "Chi"
            : "Chuyển ví",
      "Hạng mục":
        t.category?.name || (t.type === "transfer" ? "Chuyển ví" : "Khác"),
      "Ví nguồn": t.wallet?.name || "",
      "Ví đích": t.to_wallet?.name || "",
      "Số tiền (VNĐ)": Number(t.amount),
      "Diễn giải": t.note || "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Thu_Chi_${props.currentYear}`);
    XLSX.writeFile(wb, `So_Thu_Chi_${props.currentYear}.xlsx`);
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <div class="bg-[#F4F6F9] min-h-screen">
    <div
      class="bg-gradient-to-br from-[#1C98DC] via-[#29ABE2] to-[#56CCF2] text-white px-4 py-4"
    >
      <h1 class="text-lg font-bold">Tiện ích khác</h1>
    </div>

    <div class="p-3 space-y-2.5">
      <div
        class="bg-white rounded-2xl divide-y divide-slate-100 shadow-sm overflow-hidden"
      >
        <button
          @click="emit('go-categories')"
          class="w-full px-4 py-3.5 flex items-center justify-between active:bg-slate-50"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-9 h-9 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center"
            >
              <Tags class="w-5 h-5" />
            </div>
            <div class="text-left">
              <p class="text-sm font-semibold text-slate-800">
                Quản lý hạng mục
              </p>
              <p class="text-[11px] text-slate-400">
                Thêm, sửa, xóa hạng mục thu chi
              </p>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-slate-400" />
        </button>

        <button
          @click="emit('go-transactions')"
          class="w-full px-4 py-3.5 flex items-center justify-between active:bg-slate-50"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-9 h-9 rounded-xl bg-sky-50 text-[#29ABE2] flex items-center justify-center"
            >
              <List class="w-5 h-5" />
            </div>
            <span class="text-sm font-semibold text-slate-800"
              >Lịch sử ghi chép</span
            >
          </div>
          <ChevronRight class="w-4 h-4 text-slate-400" />
        </button>

        <button
          @click="exportExcel"
          :disabled="exporting"
          class="w-full px-4 py-3.5 flex items-center justify-between active:bg-slate-50 disabled:opacity-60"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"
            >
              <FileSpreadsheet class="w-5 h-5" />
            </div>
            <div class="text-left">
              <p class="text-sm font-semibold text-slate-800">
                {{
                  exporting
                    ? "Đang xuất file..."
                    : `Xuất Excel năm ${currentYear}`
                }}
              </p>
              <p class="text-[11px] text-slate-400">
                Tải toàn bộ dữ liệu .xlsx về máy
              </p>
            </div>
          </div>
          <ChevronRight class="w-4 h-4 text-slate-400" />
        </button>

        <button
          @click="emit('refresh')"
          class="w-full px-4 py-3.5 flex items-center justify-between active:bg-slate-50"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"
            >
              <RefreshCw class="w-5 h-5" />
            </div>
            <span class="text-sm font-semibold text-slate-800"
              >Đồng bộ lại dữ liệu</span
            >
          </div>
          <ChevronRight class="w-4 h-4 text-slate-400" />
        </button>
      </div>
    </div>
  </div>
</template>
