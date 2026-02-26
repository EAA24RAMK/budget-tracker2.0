"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

import { authApi, categoryApi, reportApi, transactionApi } from "../lib/api";
import type { Category, MonthlyReport, Tab, Transaction, ViewMode } from "../lib/types";

const currency = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
  maximumFractionDigits: 2,
});

const pad = (value: number) => String(value).padStart(2, "0");
const today = new Date();
const currentYear = today.getFullYear();
const currentMonthNumber = today.getMonth() + 1;
const currentMonthKey = `${currentYear}-${pad(currentMonthNumber)}`;

function toAmount(value: string): string {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "0.00";
}

function polarToCartesian(centerX: number, centerY: number, radius: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(angleRad),
    y: centerY + radius * Math.sin(angleRad),
  };
}

function describePieSlice(
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(centerX, centerY, radius, endAngle);
  const end = polarToCartesian(centerX, centerY, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    `M ${centerX} ${centerY}`,
    `L ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    "Z",
  ].join(" ");
}

function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function transactionAmountForPeriod(tx: Transaction, viewMode: ViewMode, year: number, month: number): number {
  const amount = Number(tx.amount);
  if (!Number.isFinite(amount) || amount <= 0) return 0;

  const txDate = parseIsoDate(tx.transaction_date);
  const txYear = txDate.getFullYear();
  const txMonth = txDate.getMonth() + 1;
  const monthsActiveInYear = txYear > year ? 0 : txYear === year ? 13 - txMonth : 12;

  if (tx.recurrence === "none") {
    if (viewMode === "month") {
      return txYear === year && txMonth === month ? amount : 0;
    }
    return txYear === year ? amount : 0;
  }

  if (viewMode === "month") {
    if (txYear > year || (txYear === year && txMonth > month)) return 0;
    if (tx.recurrence === "monthly") return amount;
    if (tx.recurrence === "quarterly") return amount / 3;
    if (tx.recurrence === "semi_annual") return amount / 6;
    return amount / 12;
  }

  if (monthsActiveInYear <= 0) return 0;
  if (tx.recurrence === "monthly") return amount * monthsActiveInYear;
  if (tx.recurrence === "quarterly") return (amount / 3) * monthsActiveInYear;
  if (tx.recurrence === "semi_annual") return (amount / 6) * monthsActiveInYear;
  return (amount / 12) * monthsActiveInYear;
}

export default function HomePage() {
  const [checking, setChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [tab, setTab] = useState<Tab>("overview");
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState("");
  const [expandedCategoryRows, setExpandedCategoryRows] = useState<Record<string, boolean>>({});

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseCategoryId, setExpenseCategoryId] = useState("");
  const [expenseRecurrence, setExpenseRecurrence] = useState<
    "monthly" | "quarterly" | "semi_annual" | "yearly"
  >("monthly");
  const [expenseError, setExpenseError] = useState("");
  const [deletingExpenseId, setDeletingExpenseId] = useState<number | null>(null);
  const [editingExpenseId, setEditingExpenseId] = useState<number | null>(null);
  const [editingExpenseAmount, setEditingExpenseAmount] = useState("");
  const [editingExpenseDescription, setEditingExpenseDescription] = useState("");
  const [editingExpenseCategoryId, setEditingExpenseCategoryId] = useState("");
  const [editingExpenseRecurrence, setEditingExpenseRecurrence] = useState<
    "monthly" | "quarterly" | "semi_annual" | "yearly" | "none"
  >("monthly");
  const [savingExpenseId, setSavingExpenseId] = useState<number | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [deletingCategoryId, setDeletingCategoryId] = useState<number | null>(null);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [savingCategoryId, setSavingCategoryId] = useState<number | null>(null);
  const [categorySort, setCategorySort] = useState<"highest" | "lowest" | "a-z" | "z-a">("highest");

  const [incomeName, setIncomeName] = useState("");
  const [monthlyIncomeAmount, setMonthlyIncomeAmount] = useState("");
  const [incomeRecurrence, setIncomeRecurrence] = useState<
    "monthly" | "quarterly" | "semi_annual" | "yearly"
  >("monthly");
  const [incomeError, setIncomeError] = useState("");
  const [deletingIncomeId, setDeletingIncomeId] = useState<number | null>(null);
  const [editingIncomeId, setEditingIncomeId] = useState<number | null>(null);
  const [editingIncomeName, setEditingIncomeName] = useState("");
  const [editingIncomeAmount, setEditingIncomeAmount] = useState("");
  const [editingIncomeRecurrence, setEditingIncomeRecurrence] = useState<
    "monthly" | "quarterly" | "semi_annual" | "yearly" | "none"
  >("monthly");
  const [savingIncomeId, setSavingIncomeId] = useState<number | null>(null);
  const [hoveredPieIndex, setHoveredPieIndex] = useState<number | null>(null);
  const [selectedPieIndex, setSelectedPieIndex] = useState<number | null>(null);

  const year = currentYear;
  const monthNumber = currentMonthNumber;
  const freePerMonth = report ? Number(report.normalized_net) : 0;
  const expenseTransactions = useMemo(
    () => transactions.filter((tx) => tx.type === "expense"),
    [transactions],
  );
  const incomeTransactions = useMemo(
    () => transactions.filter((tx) => tx.type === "income"),
    [transactions],
  );
  const monthHeaders = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const piePalette = [
    "#0f766e",
    "#1d4ed8",
    "#7c3aed",
    "#be185d",
    "#b45309",
    "#4d7c0f",
    "#0e7490",
    "#374151",
    "#9333ea",
    "#dc2626",
    "#2563eb",
    "#16a34a",
  ];

  const yearRecapRows = useMemo(() => {
    const categoryMap = new Map<number, number[]>();
    for (const category of categories) {
      categoryMap.set(category.id, Array(12).fill(0));
    }

    const uncategorized = Array(12).fill(0) as number[];

    for (const transaction of expenseTransactions) {
      const startDate = parseIsoDate(transaction.transaction_date);
      const amount = Number(transaction.amount);
      if (!Number.isFinite(amount) || amount <= 0) continue;

      const rowRef =
        transaction.category_id == null
          ? uncategorized
          : (categoryMap.get(transaction.category_id) ?? Array(12).fill(0));

      if (transaction.category_id != null && !categoryMap.has(transaction.category_id)) {
        categoryMap.set(transaction.category_id, rowRef);
      }

      for (let month = 1; month <= 12; month += 1) {
        const idx = month - 1;

        if (transaction.recurrence === "monthly") {
          rowRef[idx] += amount;
          continue;
        }
        if (transaction.recurrence === "quarterly") {
          rowRef[idx] += amount / 3;
          continue;
        }
        if (transaction.recurrence === "semi_annual") {
          rowRef[idx] += amount / 6;
          continue;
        }
        if (transaction.recurrence === "yearly") {
          rowRef[idx] += amount / 12;
          continue;
        }

        const txYear = startDate.getFullYear();
        const txMonth = startDate.getMonth() + 1;
        if (txYear === year && txMonth === month) {
          rowRef[idx] += amount;
        }
      }
    }

    const categoryRows = categories.map((category) => ({
      key: `cat-${category.id}`,
      label: category.name,
      totals: categoryMap.get(category.id) ?? Array(12).fill(0),
    }));

    if (uncategorized.some((value) => value > 0)) {
      categoryRows.push({
        key: "uncategorized",
        label: "Uncategorized",
        totals: uncategorized,
      });
    }

    return categoryRows;
  }, [categories, expenseTransactions, year]);

  const pieData = useMemo(() => {
    const rows = yearRecapRows
      .map((row) => {
        const total = row.totals.reduce((sum, value) => sum + value, 0);
        return { label: row.label, total };
      })
      .filter((row) => row.total > 0)
      .sort((a, b) => b.total - a.total);

    const grandTotal = rows.reduce((sum, row) => sum + row.total, 0);
    let angleCursor = 0;
    const segments = rows.map((row, idx) => {
      const percentage = grandTotal > 0 ? (row.total / grandTotal) * 100 : 0;
      const sweep = (percentage / 100) * 360;
      const segment = {
        ...row,
        color: piePalette[idx % piePalette.length],
        percentage,
        startAngle: angleCursor,
        endAngle: angleCursor + sweep,
      };
      angleCursor += sweep;
      return segment;
    });

    return { segments, grandTotal };
  }, [yearRecapRows]);
  const activePieIndex = hoveredPieIndex ?? selectedPieIndex;
  const activePieSegment = activePieIndex != null ? pieData.segments[activePieIndex] : null;
  const categoryOverviewRows = useMemo(() => {
    const byCategory = new Map<number, Transaction[]>();
    const uncategorized: Transaction[] = [];

    for (const transaction of expenseTransactions) {
      const periodAmount = transactionAmountForPeriod(transaction, viewMode, year, monthNumber);
      if (periodAmount <= 0) continue;
      if (transaction.category_id == null) {
        uncategorized.push(transaction);
        continue;
      }
      const existing = byCategory.get(transaction.category_id) ?? [];
      existing.push(transaction);
      byCategory.set(transaction.category_id, existing);
    }

    const rows = categories.map((category) => {
      const items = byCategory.get(category.id) ?? [];
      const total = items.reduce(
        (sum, tx) => sum + transactionAmountForPeriod(tx, viewMode, year, monthNumber),
        0,
      );
      return {
        key: `cat-${category.id}`,
        label: category.name,
        items,
        total,
      };
    });

    if (uncategorized.length > 0) {
      rows.push({
        key: "uncategorized",
        label: "Uncategorized",
        items: uncategorized,
        total: uncategorized.reduce(
          (sum, tx) => sum + transactionAmountForPeriod(tx, viewMode, year, monthNumber),
          0,
        ),
      });
    }

    return rows;
  }, [categories, expenseTransactions, monthNumber, viewMode, year]);

  const sortedCategoryOverviewRows = useMemo(() => {
    const rows = [...categoryOverviewRows];
    if (categorySort === "highest") rows.sort((a, b) => b.total - a.total);
    if (categorySort === "lowest") rows.sort((a, b) => a.total - b.total);
    if (categorySort === "a-z") rows.sort((a, b) => a.label.localeCompare(b.label));
    if (categorySort === "z-a") rows.sort((a, b) => b.label.localeCompare(a.label));
    return rows;
  }, [categoryOverviewRows, categorySort]);

  const overviewIncomes = useMemo(
    () =>
      incomeTransactions
        .map((tx) => ({
          ...tx,
          periodAmount: transactionAmountForPeriod(tx, viewMode, year, monthNumber),
        }))
        .filter((tx) => tx.periodAmount > 0)
        .sort((a, b) => b.periodAmount - a.periodAmount),
    [incomeTransactions, monthNumber, viewMode, year],
  );

  function toggleCategoryRow(key: string) {
    setExpandedCategoryRows((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function loadData() {
    setLoadingData(true);
    setDataError("");
    try {
      const [categoryData, txData, monthly] = await Promise.all([
        categoryApi.list(),
        transactionApi.list(),
        reportApi.monthly(year, monthNumber),
      ]);
      setCategories(categoryData);
      setTransactions(txData);
      setReport(monthly);
    } catch (error) {
      setDataError(error instanceof Error ? error.message : "Failed loading data");
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    authApi
      .me()
      .then(() => setIsAuthenticated(true))
      .catch(() => setIsAuthenticated(false))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      void loadData();
    }
  }, [isAuthenticated, viewMode]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submitAuth(event: FormEvent) {
    event.preventDefault();
    setAuthError("");
    try {
      if (authMode === "register") {
        await authApi.register(email, password);
      }
      await authApi.login(email, password);
      setIsAuthenticated(true);
      setPassword("");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed");
    }
  }

  async function logout() {
    await authApi.logout();
    setIsAuthenticated(false);
  }

  async function submitExpense(event: FormEvent) {
    event.preventDefault();
    setExpenseError("");
    if (!expenseAmount) {
      setExpenseError("Amount is required");
      return;
    }

    try {
      await transactionApi.create({
        category_id: expenseCategoryId ? Number(expenseCategoryId) : null,
        amount: toAmount(expenseAmount),
        type: "expense",
        recurrence: expenseRecurrence,
        description: expenseDescription || null,
      });
      setShowExpenseModal(false);
      setExpenseAmount("");
      setExpenseDescription("");
      setExpenseRecurrence("monthly");
      await loadData();
    } catch (error) {
      setExpenseError(error instanceof Error ? error.message : "Could not add expense");
    }
  }

  async function deleteExpense(transactionId: number) {
    const confirmed = window.confirm("Delete this expense?");
    if (!confirmed) return;

    setExpenseError("");
    setDeletingExpenseId(transactionId);
    try {
      await transactionApi.remove(transactionId);
      await loadData();
    } catch (error) {
      setExpenseError(error instanceof Error ? error.message : "Could not delete expense");
    } finally {
      setDeletingExpenseId(null);
    }
  }

  function startEditExpense(tx: Transaction) {
    setExpenseError("");
    setEditingExpenseId(tx.id);
    setEditingExpenseAmount(String(tx.amount));
    setEditingExpenseDescription(tx.description ?? "");
    setEditingExpenseCategoryId(tx.category_id == null ? "" : String(tx.category_id));
    setEditingExpenseRecurrence(tx.recurrence);
  }

  function cancelEditExpense() {
    setEditingExpenseId(null);
    setEditingExpenseAmount("");
    setEditingExpenseDescription("");
    setEditingExpenseCategoryId("");
    setEditingExpenseRecurrence("monthly");
  }

  async function saveExpenseEdit(tx: Transaction) {
    const amount = Number(editingExpenseAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setExpenseError("Enter a valid positive expense amount");
      return;
    }

    setExpenseError("");
    setSavingExpenseId(tx.id);
    try {
      await transactionApi.update(tx.id, {
        category_id: editingExpenseCategoryId ? Number(editingExpenseCategoryId) : null,
        amount: amount.toFixed(2),
        type: "expense",
        recurrence: editingExpenseRecurrence,
        description: editingExpenseDescription.trim() || null,
        transaction_date: tx.transaction_date,
      });
      cancelEditExpense();
      await loadData();
    } catch (error) {
      setExpenseError(error instanceof Error ? error.message : "Could not update expense");
    } finally {
      setSavingExpenseId(null);
    }
  }

  async function submitCategory(event: FormEvent) {
    event.preventDefault();
    setCategoryError("");
    if (!newCategory.trim()) return;
    try {
      await categoryApi.create({ name: newCategory.trim() });
      setNewCategory("");
      await loadData();
    } catch (error) {
      setCategoryError(error instanceof Error ? error.message : "Could not create category");
    }
  }

  function startEditCategory(category: Category) {
    setCategoryError("");
    setEditingCategoryId(category.id);
    setEditingCategoryName(category.name);
  }

  function cancelEditCategory() {
    setEditingCategoryId(null);
    setEditingCategoryName("");
  }

  async function saveCategoryEdit(category: Category) {
    const name = editingCategoryName.trim();
    if (!name) {
      setCategoryError("Category name cannot be empty");
      return;
    }

    setCategoryError("");
    setSavingCategoryId(category.id);
    try {
      await categoryApi.update(category.id, {
        name,
        color: category.color,
        icon: category.icon,
      });
      cancelEditCategory();
      await loadData();
    } catch (error) {
      setCategoryError(error instanceof Error ? error.message : "Could not update category");
    } finally {
      setSavingCategoryId(null);
    }
  }

  async function deleteCategory(categoryId: number, categoryName: string) {
    const confirmed = window.confirm(`Delete category "${categoryName}"?`);
    if (!confirmed) return;

    setCategoryError("");
    setDeletingCategoryId(categoryId);
    try {
      await categoryApi.remove(categoryId);
      if (expenseCategoryId === String(categoryId)) {
        setExpenseCategoryId("");
      }
      await loadData();
    } catch (error) {
      setCategoryError(error instanceof Error ? error.message : "Could not delete category");
    } finally {
      setDeletingCategoryId(null);
    }
  }

  async function saveMonthlyIncome(event: FormEvent) {
    event.preventDefault();
    setIncomeError("");
    const total = Number(monthlyIncomeAmount);
    if (!Number.isFinite(total) || total <= 0) {
      setIncomeError("Enter a positive monthly income");
      return;
    }

    try {
      await transactionApi.create({
        category_id: null,
        amount: total.toFixed(2),
        type: "income",
        recurrence: incomeRecurrence,
        description: incomeName.trim() || `Income for ${currentMonthKey}`,
      });
      setIncomeName("");
      setMonthlyIncomeAmount("");
      setIncomeRecurrence("monthly");
      await loadData();
    } catch (error) {
      setIncomeError(error instanceof Error ? error.message : "Could not add income");
    }
  }

  async function deleteIncome(transactionId: number) {
    const confirmed = window.confirm("Delete this income entry?");
    if (!confirmed) return;

    setIncomeError("");
    setDeletingIncomeId(transactionId);
    try {
      await transactionApi.remove(transactionId);
      await loadData();
    } catch (error) {
      setIncomeError(error instanceof Error ? error.message : "Could not delete income");
    } finally {
      setDeletingIncomeId(null);
    }
  }

  function startEditIncome(tx: Transaction) {
    setIncomeError("");
    setEditingIncomeId(tx.id);
    setEditingIncomeName(tx.description ?? "");
    setEditingIncomeAmount(String(tx.amount));
    setEditingIncomeRecurrence(tx.recurrence);
  }

  function cancelEditIncome() {
    setEditingIncomeId(null);
    setEditingIncomeName("");
    setEditingIncomeAmount("");
    setEditingIncomeRecurrence("monthly");
  }

  async function saveIncomeEdit(tx: Transaction) {
    const amount = Number(editingIncomeAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setIncomeError("Enter a valid positive income amount");
      return;
    }

    setIncomeError("");
    setSavingIncomeId(tx.id);
    try {
      await transactionApi.update(tx.id, {
        category_id: null,
        amount: amount.toFixed(2),
        type: "income",
        recurrence: editingIncomeRecurrence,
        description: editingIncomeName.trim() || tx.description || `Income for ${currentMonthKey}`,
        transaction_date: tx.transaction_date,
      });
      cancelEditIncome();
      await loadData();
    } catch (error) {
      setIncomeError(error instanceof Error ? error.message : "Could not update income");
    } finally {
      setSavingIncomeId(null);
    }
  }

  if (checking) {
    return <main className="p-10 text-slate-600">Loading...</main>;
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl p-6 md:p-10">
        <div className="rounded-3xl border border-white/60 bg-white/70 p-8 shadow-glass backdrop-blur-xl">
          <h1 className="text-3xl font-medium tracking-tight">Budget</h1>
          <p className="mt-2 text-sm text-slate-500">Simple local login</p>
          <form onSubmit={submitAuth} className="mt-8 grid gap-4">
            <input
              className="rounded-xl border border-slate-200 bg-white/80 px-4 py-3 outline-none ring-black/10 focus:ring"
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              className="rounded-xl border border-slate-200 bg-white/80 px-4 py-3 outline-none ring-black/10 focus:ring"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
            {authError ? <p className="text-sm text-red-600">{authError}</p> : null}
            <div className="flex gap-3">
              <button className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm text-white" type="submit">
                {authMode === "login" ? "Login" : "Register + Login"}
              </button>
              <button
                className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm"
                type="button"
                onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
              >
                Switch to {authMode === "login" ? "Register" : "Login"}
              </button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-8">
      <header className="sticky top-4 z-20 rounded-3xl border border-white/60 bg-white/75 p-4 shadow-glass backdrop-blur-xl md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-medium tracking-tight">Budget</h1>
          <div className="flex items-center gap-3">
            <div className="flex rounded-full border border-slate-300 bg-white p-1">
              <button
                className={`rounded-full px-3 py-1 text-sm ${viewMode === "month" ? "bg-slate-900 text-white" : ""}`}
                onClick={() => setViewMode("month")}
                type="button"
              >
                Month
              </button>
              <button
                className={`rounded-full px-3 py-1 text-sm ${viewMode === "year" ? "bg-slate-900 text-white" : ""}`}
                onClick={() => setViewMode("year")}
                type="button"
              >
                Year
              </button>
            </div>
            <button className="rounded-xl border border-slate-300 px-4 py-2 text-sm" onClick={logout} type="button">
              Logout
            </button>
          </div>
        </div>
        <div className="mt-4 flex w-full rounded-2xl border border-slate-200 bg-white/80 p-1">
          {(["overview", "expenses", "income"] as const).map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`flex-1 rounded-xl px-4 py-2 text-sm capitalize ${
                tab === item ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </header>

      {dataError ? <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{dataError}</p> : null}

      {tab === "overview" && (
        <>
          <section className="mt-6 grid gap-4 md:grid-cols-3">
            <button
              type="button"
              onClick={() => setTab("income")}
              className="rounded-3xl border border-white/60 bg-white/75 p-6 text-left shadow-glass backdrop-blur-xl transition hover:scale-[1.01] hover:border-slate-300"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-slate-500">Total Income</p>
                <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">▲ Up</span>
              </div>
              <p className="mt-3 text-3xl font-medium">
                {currency.format(Number(report?.actual_income ?? 0) * (viewMode === "year" ? 12 : 1))}
              </p>
              <p className="mt-3 text-xs uppercase tracking-wide text-slate-500">Open income</p>
            </button>
            <button
              type="button"
              onClick={() => setTab("expenses")}
              className="rounded-3xl border border-white/60 bg-white/75 p-6 text-left shadow-glass backdrop-blur-xl transition hover:scale-[1.01] hover:border-slate-300"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-slate-500">Total Expenses</p>
                <span className="rounded-full bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700">▼ Down</span>
              </div>
              <p className="mt-3 text-3xl font-medium">
                {currency.format(Number(report?.actual_expenses ?? 0) * (viewMode === "year" ? 12 : 1))}
              </p>
              <p className="mt-3 text-xs uppercase tracking-wide text-slate-500">Open expenses</p>
            </button>
            <div className="relative overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 via-white/65 to-emerald-100/70 p-6 shadow-glass backdrop-blur-xl">
              <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-emerald-300/20 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-emerald-200/25 blur-3xl" />
              <p className="relative text-sm text-emerald-800/80">For Free Use pr. month</p>
              <p className="relative mt-3 text-3xl font-medium text-emerald-900">
                {currency.format(freePerMonth * (viewMode === "year" ? 12 : 1))}
              </p>
            </div>
          </section>

          <section className="mt-6 rounded-3xl border border-white/60 bg-white/75 p-5 shadow-glass backdrop-blur-xl md:p-6">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-medium tracking-tight">Categories</h2>
                <p className="text-sm text-slate-500">
                  Overview {viewMode === "year" ? `for ${year}` : `for ${currentMonthKey}`}
                </p>
              </div>
              <label className="grid gap-1 text-sm text-slate-500">
                Sort by
                <select
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                  value={categorySort}
                  onChange={(e) => setCategorySort(e.target.value as "highest" | "lowest" | "a-z" | "z-a")}
                >
                  <option value="highest">Highest</option>
                  <option value="lowest">Lowest</option>
                  <option value="a-z">A-Z</option>
                  <option value="z-a">Z-A</option>
                </select>
              </label>
            </div>

            <div className="grid gap-3">
              {sortedCategoryOverviewRows.map((row) => {
                const isOpen = !!expandedCategoryRows[row.key];
                return (
                  <div key={row.key} className="rounded-2xl border border-slate-200 bg-white/80">
                    <button
                      type="button"
                      onClick={() => toggleCategoryRow(row.key)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                    >
                      <div>
                        <p className="text-sm font-medium">{row.label}</p>
                        <p className="text-xs text-slate-500">{row.items.length} expense(s)</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{currency.format(row.total)}</p>
                        <p className="text-xs text-slate-500">{isOpen ? "Hide" : "Show"} details</p>
                      </div>
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-200 px-4 py-3">
                        {row.items.length === 0 ? (
                          <p className="text-sm text-slate-500">No expenses in this category.</p>
                        ) : (
                          <div className="grid gap-2">
                            {row.items.map((tx) => (
                              <div
                                key={tx.id}
                                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2"
                              >
                                <div>
                                  <p className="text-sm font-medium">{tx.description ?? "No description"}</p>
                                </div>
                                <p className="text-sm font-medium">
                                  {currency.format(
                                    transactionAmountForPeriod(tx, viewMode, year, monthNumber),
                                  )}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {categories.length === 0 && (
                <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                  No categories yet. Add categories in Expenses.
                </p>
              )}
            </div>
          </section>

          <section className="mt-6 rounded-3xl border border-white/60 bg-white/75 p-5 shadow-glass backdrop-blur-xl md:p-6">
            <h2 className="text-lg font-medium tracking-tight">Incomes</h2>
            <p className="text-sm text-slate-500">
              Active {viewMode === "year" ? `in ${year}` : `for ${currentMonthKey}`}
            </p>
            <div className="mt-3 grid gap-2">
              {overviewIncomes.map((tx) => (
                <div
                  key={`overview-income-${tx.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <p className="text-sm text-slate-700">{tx.description ?? "Unnamed income"}</p>
                  <p className="text-sm font-medium text-slate-900">{currency.format(tx.periodAmount)}</p>
                </div>
              ))}
              {overviewIncomes.length === 0 && (
                <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">
                  No incomes for this period.
                </p>
              )}
            </div>
          </section>

          <section className="mt-6 rounded-3xl border border-white/60 bg-white/75 p-5 shadow-glass backdrop-blur-xl md:p-6">
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white/80 p-4 md:p-5">
              <h3 className="text-base font-medium tracking-tight">Expense Distribution by Category ({year})</h3>
              {pieData.grandTotal > 0 ? (
                <div className="mt-4 grid gap-5 md:grid-cols-[260px_1fr] md:items-center">
                  <div className="flex justify-center">
                    <div className="flex flex-col items-center">
                      <svg viewBox="0 0 220 220" className="h-52 w-52">
                        {pieData.segments.map((segment, idx) => (
                          <path
                            key={segment.label}
                            d={describePieSlice(110, 110, 102, segment.startAngle, segment.endAngle)}
                            fill={segment.color}
                            opacity={activePieIndex == null || activePieIndex === idx ? 1 : 0.45}
                            className="cursor-pointer transition-opacity"
                            onMouseEnter={() => setHoveredPieIndex(idx)}
                            onMouseLeave={() => setHoveredPieIndex(null)}
                            onClick={() => setSelectedPieIndex((current) => (current === idx ? null : idx))}
                          />
                        ))}
                        <circle cx="110" cy="110" r="48" fill="rgba(255,255,255,0.92)" stroke="#e2e8f0" />
                      </svg>
                      <div className="mt-2 min-h-10 rounded-xl border border-slate-200 bg-white px-3 py-2 text-center">
                        {activePieSegment ? (
                          <p className="text-sm text-slate-700">
                            <span className="font-medium">{activePieSegment.label}</span>:{" "}
                            {currency.format(activePieSegment.total)}
                          </p>
                        ) : (
                          <p className="text-sm text-slate-500">Hover or click a category slice</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-2">
                    {pieData.segments.map((segment, idx) => (
                      <button
                        type="button"
                        key={segment.label}
                        className={`flex items-center justify-between gap-3 rounded-xl border bg-white px-3 py-2 text-left ${
                          activePieIndex === idx ? "border-slate-400" : "border-slate-200"
                        }`}
                        onMouseEnter={() => setHoveredPieIndex(idx)}
                        onMouseLeave={() => setHoveredPieIndex(null)}
                        onClick={() => setSelectedPieIndex((current) => (current === idx ? null : idx))}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: segment.color }}
                          />
                          <span className="text-sm text-slate-700">{segment.label}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-slate-900">{currency.format(segment.total)}</p>
                          <p className="text-xs text-slate-500">{segment.percentage.toFixed(1)}%</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500">No expense data available for this year.</p>
              )}
            </div>

            <div className="mb-4">
              <h2 className="text-lg font-medium tracking-tight">Year Recap Table</h2>
              <p className="text-sm text-slate-500">Expense totals by category for {year}</p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white/80">
              <table className="min-w-[980px] w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                    <th className="px-4 py-3 text-left font-medium">Category</th>
                    {monthHeaders.map((monthName) => (
                      <th key={monthName} className="px-3 py-3 text-right font-medium">
                        {monthName}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right font-medium">Year Total</th>
                  </tr>
                </thead>
                <tbody>
                  {yearRecapRows.map((row) => (
                    <tr key={row.key} className="border-b border-slate-100 last:border-b-0">
                      <td className="px-4 py-3 font-medium text-slate-700">{row.label}</td>
                      {row.totals.map((value, idx) => (
                        <td key={`${row.key}-${idx}`} className="px-3 py-3 text-right text-slate-700">
                          {value > 0 ? currency.format(value) : "—"}
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {currency.format(row.totals.reduce((sum, value) => sum + value, 0))}
                      </td>
                    </tr>
                  ))}
                  {yearRecapRows.length === 0 && (
                    <tr>
                      <td colSpan={14} className="px-4 py-6 text-center text-slate-500">
                        No category expense data for this year.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {tab === "expenses" && (
        <section className="mt-6">
          <div className="mb-4 grid gap-4 md:grid-cols-[1.6fr_1fr]">
            <div className="rounded-2xl border border-white/60 bg-white/75 p-4 shadow-glass backdrop-blur-xl">
              <form onSubmit={submitCategory} className="flex flex-wrap items-center gap-2">
                <input
                  className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="Add category"
                />
                <button type="submit" className="rounded-xl bg-slate-900 px-3 py-2 text-sm text-white">
                  Save Category
                </button>
              </form>
              <div className="mt-3 flex flex-wrap gap-2">
                {categories.map((category) => (
                  <div
                    key={category.id}
                    className="flex items-center gap-2 rounded-full border border-slate-300 bg-white/80 px-3 py-1 text-xs text-slate-700"
                  >
                    {editingCategoryId === category.id ? (
                      <>
                        <input
                          className="w-28 rounded-md border border-slate-300 px-2 py-1 text-xs"
                          value={editingCategoryName}
                          onChange={(e) => setEditingCategoryName(e.target.value)}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-100"
                          onClick={() => void saveCategoryEdit(category)}
                          disabled={savingCategoryId === category.id}
                        >
                          {savingCategoryId === category.id ? "..." : "Save"}
                        </button>
                        <button
                          type="button"
                          className="rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-100"
                          onClick={cancelEditCategory}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <span>{category.name}</span>
                        <button
                          type="button"
                          className="rounded-full px-1 text-slate-400 hover:text-slate-700"
                          onClick={() => startEditCategory(category)}
                          title={`Edit ${category.name}`}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="rounded-full px-1 text-slate-400 hover:text-red-600"
                          onClick={() => void deleteCategory(category.id, category.name)}
                          disabled={deletingCategoryId === category.id}
                          title={`Delete ${category.name}`}
                        >
                          {deletingCategoryId === category.id ? "..." : "×"}
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
              {categoryError ? <p className="mt-2 text-sm text-red-600">{categoryError}</p> : null}
            </div>
            <div className="flex justify-end md:items-start">
              <button
                type="button"
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm text-white"
                onClick={() => setShowExpenseModal(true)}
              >
                Add Expense
              </button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {transactions
              .filter((tx) => tx.type === "expense")
              .map((tx) => (
                <article
                  key={tx.id}
                  className="rounded-2xl border border-white/60 bg-white/75 p-4 shadow-glass backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-slate-500">Expense</p>
                    <div className="flex items-center gap-2">
                      {editingExpenseId === tx.id ? (
                        <>
                          <button
                            type="button"
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                            onClick={() => void saveExpenseEdit(tx)}
                            disabled={savingExpenseId === tx.id}
                          >
                            {savingExpenseId === tx.id ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                            onClick={cancelEditExpense}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                            onClick={() => startEditExpense(tx)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:text-red-600"
                            onClick={() => void deleteExpense(tx.id)}
                            disabled={deletingExpenseId === tx.id}
                          >
                            {deletingExpenseId === tx.id ? "Deleting..." : "Delete"}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {editingExpenseId === tx.id ? (
                    <div className="mt-2 grid gap-2">
                      <input
                        className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={editingExpenseAmount}
                        onChange={(e) => setEditingExpenseAmount(e.target.value)}
                      />
                      <input
                        className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                        value={editingExpenseDescription}
                        onChange={(e) => setEditingExpenseDescription(e.target.value)}
                        placeholder="Description"
                      />
                      <select
                        className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                        value={editingExpenseCategoryId}
                        onChange={(e) => setEditingExpenseCategoryId(e.target.value)}
                      >
                        <option value="">No category</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                      <select
                        className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                        value={editingExpenseRecurrence}
                        onChange={(e) =>
                          setEditingExpenseRecurrence(
                            e.target.value as "monthly" | "quarterly" | "semi_annual" | "yearly" | "none",
                          )
                        }
                      >
                        <option value="none">One-time</option>
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="semi_annual">Semi-Annual</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>
                  ) : (
                    <>
                      <p className="mt-1 text-xl font-medium">{currency.format(Number(tx.amount))}</p>
                      <p className="mt-1 text-sm text-slate-600">{tx.description ?? "No description"}</p>
                      <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">{tx.recurrence}</p>
                    </>
                  )}
                </article>
              ))}
          </div>
        </section>
      )}

      {tab === "income" && (
        <section className="mt-6 grid gap-4">
          <div className="relative overflow-hidden rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/80 via-white/65 to-emerald-100/70 p-6 shadow-glass backdrop-blur-xl">
            <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-emerald-300/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-emerald-200/25 blur-3xl" />
            <p className="relative text-sm text-emerald-800/80">Total Monthly Income (Normalized)</p>
            <p className="relative mt-3 text-3xl font-medium text-emerald-900">
              {currency.format(Number(report?.normalized_income ?? 0))}
            </p>
            <p className="relative mt-2 text-sm text-emerald-900/80">Based on current month: {currentMonthKey}</p>
          </div>
          <form
            onSubmit={saveMonthlyIncome}
            className="rounded-3xl border border-white/60 bg-white/75 p-6 shadow-glass backdrop-blur-xl"
          >
            <h2 className="text-lg font-medium">Add New Income</h2>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <input
                className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                value={incomeName}
                onChange={(e) => setIncomeName(e.target.value)}
                placeholder="Name (Salary, Side job)"
                required
              />
              <input
                className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                value={monthlyIncomeAmount}
                onChange={(e) => setMonthlyIncomeAmount(e.target.value)}
                type="number"
                step="0.01"
                min="0"
                placeholder="Amount"
                required
              />
              <select
                className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                value={incomeRecurrence}
                onChange={(e) =>
                  setIncomeRecurrence(e.target.value as "monthly" | "quarterly" | "semi_annual" | "yearly")
                }
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="semi_annual">Semi-Annual</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div className="mt-4">
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm text-white">
                Save Income
              </button>
            </div>
            {incomeError ? <p className="mt-3 text-sm text-red-600">{incomeError}</p> : null}
          </form>
          <div className="grid gap-4 md:grid-cols-2">
            {incomeTransactions.map((tx) => (
              <article
                key={tx.id}
                className="rounded-2xl border border-white/60 bg-white/75 p-4 shadow-glass backdrop-blur-xl"
              >
                <div className="flex items-start justify-between gap-3">
                  {editingIncomeId === tx.id ? (
                    <input
                      className="w-full rounded-lg border border-slate-200 px-2 py-1 text-sm"
                      value={editingIncomeName}
                      onChange={(e) => setEditingIncomeName(e.target.value)}
                      placeholder="Income name"
                    />
                  ) : (
                    <p className="text-sm text-slate-600">{tx.description ?? "Unnamed income"}</p>
                  )}
                  <div className="flex items-center gap-2">
                    {editingIncomeId === tx.id ? (
                      <>
                        <button
                          type="button"
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                          onClick={() => void saveIncomeEdit(tx)}
                          disabled={savingIncomeId === tx.id}
                        >
                          {savingIncomeId === tx.id ? "Saving..." : "Save"}
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                          onClick={cancelEditIncome}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                          onClick={() => startEditIncome(tx)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-500 hover:text-red-600"
                          onClick={() => void deleteIncome(tx.id)}
                          disabled={deletingIncomeId === tx.id}
                        >
                          {deletingIncomeId === tx.id ? "Deleting..." : "Delete"}
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {editingIncomeId === tx.id ? (
                  <div className="mt-2 grid gap-2">
                    <input
                      className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={editingIncomeAmount}
                      onChange={(e) => setEditingIncomeAmount(e.target.value)}
                    />
                    <select
                      className="rounded-lg border border-slate-200 px-2 py-1 text-sm"
                      value={editingIncomeRecurrence}
                      onChange={(e) =>
                        setEditingIncomeRecurrence(
                          e.target.value as "monthly" | "quarterly" | "semi_annual" | "yearly" | "none",
                        )
                      }
                    >
                      <option value="none">One-time</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="semi_annual">Semi-Annual</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                ) : (
                  <>
                    <p className="mt-1 text-xl font-medium">{currency.format(Number(tx.amount))}</p>
                    <p className="mt-2 text-xs uppercase tracking-wide text-slate-500">{tx.recurrence}</p>
                  </>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {loadingData ? <p className="mt-5 text-sm text-slate-500">Updating data...</p> : null}

      {showExpenseModal && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/30 p-4">
          <form onSubmit={submitExpense} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-medium">Add Expense</h2>
            <div className="mt-4 grid gap-3">
              <input
                className="rounded-xl border border-slate-200 px-3 py-2"
                placeholder="Amount"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                type="number"
                step="0.01"
                min="0.01"
                required
              />
              <input
                className="rounded-xl border border-slate-200 px-3 py-2"
                placeholder="Description"
                value={expenseDescription}
                onChange={(e) => setExpenseDescription(e.target.value)}
              />
              <select
                className="rounded-xl border border-slate-200 px-3 py-2"
                value={expenseCategoryId}
                onChange={(e) => setExpenseCategoryId(e.target.value)}
              >
                <option value="">No category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <select
                className="rounded-xl border border-slate-200 px-3 py-2"
                value={expenseRecurrence}
                onChange={(e) =>
                  setExpenseRecurrence(e.target.value as "monthly" | "quarterly" | "semi_annual" | "yearly")
                }
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="semi_annual">Semi-Annual</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            {expenseError ? <p className="mt-3 text-sm text-red-600">{expenseError}</p> : null}
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
                onClick={() => setShowExpenseModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm text-white">
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
