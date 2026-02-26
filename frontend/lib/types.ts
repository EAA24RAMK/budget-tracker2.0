export type Category = {
  id: number;
  name: string;
  icon: string | null;
  color: string | null;
};

export type TxType = "expense" | "income";
export type Recurrence = "none" | "monthly" | "quarterly" | "semi_annual" | "yearly";

export type Transaction = {
  id: number;
  category_id: number | null;
  amount: string;
  type: TxType;
  recurrence: Recurrence;
  description: string | null;
  transaction_date: string;
};

export type MonthlyReport = {
  year: number;
  month: number;
  actual_income: string;
  actual_expenses: string;
  actual_net: string;
  normalized_income: string;
  normalized_expenses: string;
  normalized_net: string;
};

export type ViewMode = "month" | "year";
export type Tab = "overview" | "expenses" | "income";
