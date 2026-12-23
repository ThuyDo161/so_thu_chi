<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import BottomNav from "./components/BottomNav.vue";
import QuickAddModal from "./components/QuickAddModal.vue";
import HomeView from "./views/HomeView.vue";
import TransactionsView from "./views/TransactionsView.vue";
import WalletsView from "./views/WalletsView.vue";
import ReportsView from "./views/ReportsView.vue";
import MoreView from "./views/MoreView.vue";
import CategoriesView from "./views/CategoriesView.vue";
import {
  getWalletsWithBalance,
  getCategories,
  getTransactionsByMonth,
  subscribeTransactions,
} from "./services/financeService";

// THAY BẰNG UUID CỦA BẠN TRÊN SUPABASE
const HOUSEHOLD_ID = "e7dc2c96-7151-46ad-8287-04deffde4d3e";

const activeTab = ref("home");
const showAddModal = ref(false);
const now = new Date();
const currentMonth = ref(now.getMonth() + 1);
const currentYear = ref(now.getFullYear());

const wallets = ref([]);
const categories = ref([]);
const transactions = ref([]);
const loading = ref(true);
let realtimeChannel = null;

async function loadAll() {
  try {
    const [w, c, t] = await Promise.all([
      getWalletsWithBalance(HOUSEHOLD_ID),
      getCategories(HOUSEHOLD_ID),
      getTransactionsByMonth(
        HOUSEHOLD_ID,
        currentYear.value,
        currentMonth.value,
      ),
    ]);
    wallets.value = w;
    categories.value = c;
    transactions.value = t;
  } catch (err) {
    console.error("Lỗi tải dữ liệu:", err);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await loadAll();
  realtimeChannel = subscribeTransactions(HOUSEHOLD_ID, loadAll);
});

onUnmounted(() => {
  if (realtimeChannel) realtimeChannel.unsubscribe();
});
</script>

<template>
  <div class="max-w-[480px] mx-auto min-h-screen bg-[#F4F6F9] pb-20 relative">
    <div v-if="loading" class="p-8 text-center text-slate-400 text-sm">
      Đang tải dữ liệu...
    </div>

    <template v-else>
      <HomeView
        v-if="activeTab === 'home'"
        :wallets="wallets"
        :transactions="transactions"
        :current-month="currentMonth"
        :current-year="currentYear"
        @go-transactions="activeTab = 'transactions'"
        @go-wallets="activeTab = 'wallets'"
        @refresh="loadAll"
      />

      <TransactionsView
        v-else-if="activeTab === 'transactions'"
        :transactions="transactions"
        @deleted="loadAll"
      />

      <WalletsView
        v-else-if="activeTab === 'wallets'"
        :household-id="HOUSEHOLD_ID"
        :wallets="wallets"
        @updated="loadAll"
      />

      <ReportsView
        v-else-if="activeTab === 'reports'"
        :household-id="HOUSEHOLD_ID"
        :current-year="currentYear"
      />

      <CategoriesView
        v-else-if="activeTab === 'categories'"
        :household-id="HOUSEHOLD_ID"
        :categories="categories"
        @back="activeTab = 'more'"
        @updated="loadAll"
      />

      <MoreView
        v-else-if="activeTab === 'more'"
        :household-id="HOUSEHOLD_ID"
        :current-year="currentYear"
        @go-transactions="activeTab = 'transactions'"
        @go-categories="activeTab = 'categories'"
        @refresh="loadAll"
      />
    </template>

    <BottomNav
      :active-tab="activeTab"
      @change-tab="activeTab = $event"
      @open-add="showAddModal = true"
    />

    <QuickAddModal
      :show="showAddModal"
      :household-id="HOUSEHOLD_ID"
      :wallets="wallets"
      :categories="categories"
      @close="showAddModal = false"
      @saved="loadAll"
    />
  </div>
</template>
