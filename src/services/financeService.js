import { supabase } from "../lib/supabase";

// Lấy danh sách ví và tự tính số dư hiện tại
export async function getWalletsWithBalance(householdId) {
  const { data: wallets, error: wErr } = await supabase
    .from("wallets")
    .select("*")
    .eq("household_id", householdId)
    .order("created_at", { ascending: true });

  if (wErr) throw wErr;

  const { data: txs, error: tErr } = await supabase
    .from("transactions")
    .select("wallet_id, to_wallet_id, type, amount")
    .eq("household_id", householdId);

  if (tErr) throw tErr;

  return wallets.map((w) => {
    let balance = Number(w.initial_balance || 0);
    for (const tx of txs) {
      const amt = Number(tx.amount || 0);
      if (tx.wallet_id === w.id) {
        if (tx.type === "income") balance += amt;
        else balance -= amt; // expense hoặc transfer đi
      }
      if (tx.type === "transfer" && tx.to_wallet_id === w.id) {
        balance += amt; // transfer đến
      }
    }
    return { ...w, balance };
  });
}

// Lấy danh sách hạng mục (Thu / Chi)
export async function getCategories(householdId) {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("household_id", householdId)
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return data;
}

// Lấy giao dịch theo tháng/năm
export async function getTransactionsByMonth(householdId, year, month) {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, "0")}-${lastDay}`;

  const { data, error } = await supabase
    .from("transactions")
    .select(
      `
      *,
      wallet:wallets!transactions_wallet_id_fkey(id, name),
      to_wallet:wallets!transactions_to_wallet_id_fkey(id, name),
      category:categories(id, name, type, color)
    `,
    )
    .eq("household_id", householdId)
    .gte("tx_date", startDate)
    .lte("tx_date", endDate)
    .order("tx_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}

// Thêm giao dịch mới
export async function createTransaction(payload) {
  const { data, error } = await supabase
    .from("transactions")
    .insert([payload])
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Xóa giao dịch
export async function deleteTransaction(id) {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) throw error;
}

// Lắng nghe thay đổi Realtime (chồng vừa thêm là máy vợ tự cập nhật)
export function subscribeTransactions(householdId, onChange) {
  return supabase
    .channel(`tx-${householdId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "transactions",
        filter: `household_id=eq.${householdId}`,
      },
      () => onChange(),
    )
    .subscribe();
}

// Định dạng tiền VNĐ
export function formatVND(value) {
  return Number(value || 0).toLocaleString("en-US") + " đ";
}

// Thêm ví mới
export async function createWallet(payload) {
  const { data, error } = await supabase
    .from("wallets")
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Xóa ví
export async function deleteWallet(id) {
  const { error } = await supabase.from("wallets").delete().eq("id", id);
  if (error) throw error;
}

// Lấy toàn bộ giao dịch trong 1 năm (cho biểu đồ 12 tháng & xuất Excel)
export async function getTransactionsByYear(householdId, year) {
  const { data, error } = await supabase
    .from("transactions")
    .select(
      `
      *,
      wallet:wallets!transactions_wallet_id_fkey(id, name),
      to_wallet:wallets!transactions_to_wallet_id_fkey(id, name),
      category:categories(id, name, type, color)
    `,
    )
    .eq("household_id", householdId)
    .gte("tx_date", `${year}-01-01`)
    .lte("tx_date", `${year}-12-31`)
    .order("tx_date", { ascending: false });
  if (error) throw error;
  return data;
}

// Thêm hạng mục mới
export async function createCategory(payload) {
  const { data, error } = await supabase
    .from("categories")
    .insert([payload])
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Sửa hạng mục
export async function updateCategory(id, payload) {
  const { data, error } = await supabase
    .from("categories")
    .update(payload)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Xóa hạng mục
export async function deleteCategory(id) {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw error;
}

// Lấy toàn bộ giao dịch (phục vụ báo cáo so sánh giữa các năm)
export async function getAllTransactions(householdId) {
  const { data, error } = await supabase
    .from("transactions")
    .select(
      `
      *,
      wallet:wallets!transactions_wallet_id_fkey(id, name),
      category:categories(id, name, type, color, icon)
    `,
    )
    .eq("household_id", householdId)
    .order("tx_date", { ascending: false });
  if (error) throw error;
  return data;
}
