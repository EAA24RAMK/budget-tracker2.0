import type { Category, MonthlyReport, Transaction } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const authApi = {
  register: (email: string, password: string) =>
    api("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    api<{ message: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => api<{ message: string }>("/auth/logout", { method: "POST" }),
  me: () => api<{ id: number; email: string }>("/auth/me"),
};

export const categoryApi = {
  list: () => api<Category[]>("/categories"),
  create: (payload: { name: string; color?: string | null; icon?: string | null }) =>
    api<Category>("/categories", { method: "POST", body: JSON.stringify(payload) }),
  update: (
    categoryId: number,
    payload: { name: string; color?: string | null; icon?: string | null },
  ) => api<Category>(`/categories/${categoryId}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (categoryId: number) => api<{ message: string }>(`/categories/${categoryId}`, { method: "DELETE" }),
};

export const transactionApi = {
  list: () => api<Transaction[]>("/transactions"),
  listForMonth: (month: string) => api<Transaction[]>(`/transactions?month=${month}`),
  create: (payload: {
    category_id: number | null;
    amount: string;
    type: "expense" | "income";
    recurrence: "none" | "monthly" | "quarterly" | "semi_annual" | "yearly";
    description: string | null;
    transaction_date?: string;
  }) => api<Transaction>("/transactions", { method: "POST", body: JSON.stringify(payload) }),
  update: (
    transactionId: number,
    payload: {
      category_id: number | null;
      amount: string;
      type: "expense" | "income";
      recurrence: "none" | "monthly" | "quarterly" | "semi_annual" | "yearly";
      description: string | null;
      transaction_date?: string;
    },
  ) => api<Transaction>(`/transactions/${transactionId}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (transactionId: number) =>
    api<{ message: string }>(`/transactions/${transactionId}`, { method: "DELETE" }),
};

export const reportApi = {
  monthly: (year: number, month: number) =>
    api<MonthlyReport>(`/reports/monthly?year=${year}&month=${month}`),
};
