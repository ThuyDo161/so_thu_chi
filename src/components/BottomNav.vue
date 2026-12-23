<script setup>
import { Home, Wallet, Plus, BarChart3, LayoutGrid } from "lucide-vue-next";

defineProps({
  activeTab: { type: String, required: true },
});
const emit = defineEmits(["change-tab", "open-add"]);
</script>

<template>
  <nav
    class="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-slate-200 px-1 pb-[env(safe-area-inset-bottom)] z-40"
  >
    <div class="grid grid-cols-5 items-end h-[64px] pb-1.5">
      <button
        @click="emit('change-tab', 'home')"
        :class="activeTab === 'home' ? 'text-[#29ABE2]' : 'text-slate-400'"
        class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium"
      >
        <Home
          class="w-5 h-5"
          :class="activeTab === 'home' ? 'fill-[#29ABE2]/15' : ''"
        />
        <span>Tổng quan</span>
      </button>

      <button
        @click="emit('change-tab', 'wallets')"
        :class="activeTab === 'wallets' ? 'text-[#29ABE2]' : 'text-slate-400'"
        class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium"
      >
        <Wallet class="w-5 h-5" />
        <span>Tài khoản</span>
      </button>

      <button
        @click="emit('open-add')"
        class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500"
      >
        <span
          class="-mt-7 w-12 h-12 rounded-full bg-[#29ABE2] text-white shadow-lg shadow-[#29ABE2]/40 flex items-center justify-center active:scale-95 transition border-4 border-white"
        >
          <Plus class="w-6 h-6 stroke-[2.5]" />
        </span>
        <span>Ghi chép</span>
      </button>

      <button
        @click="emit('change-tab', 'reports')"
        :class="activeTab === 'reports' ? 'text-[#29ABE2]' : 'text-slate-400'"
        class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium"
      >
        <BarChart3 class="w-5 h-5" />
        <span>Báo cáo</span>
      </button>

      <button
        @click="emit('change-tab', 'more')"
        :class="activeTab === 'more' ? 'text-[#29ABE2]' : 'text-slate-400'"
        class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium"
      >
        <LayoutGrid class="w-5 h-5" />
        <span>Khác</span>
      </button>
    </div>
  </nav>
</template>
