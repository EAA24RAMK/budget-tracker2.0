from calendar import monthrange
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, ROUND_HALF_UP

from app.models import RecurrenceType, Transaction, TransactionType

TWOPLACES = Decimal("0.01")


@dataclass
class MonthlySummary:
    year: int
    month: int
    actual_income: Decimal
    actual_expenses: Decimal
    actual_net: Decimal
    normalized_income: Decimal
    normalized_expenses: Decimal
    normalized_net: Decimal


def _round_money(value: Decimal) -> Decimal:
    return value.quantize(TWOPLACES, rounding=ROUND_HALF_UP)


def _is_oneoff_in_month(transaction_date: date, year: int, month: int) -> bool:
    return transaction_date.year == year and transaction_date.month == month


def _is_active_recurrence(transaction_date: date, year: int, month: int) -> bool:
    month_end = date(year, month, monthrange(year, month)[1])
    return transaction_date <= month_end


def _months_since_start(transaction_date: date, year: int, month: int) -> int:
    return (year - transaction_date.year) * 12 + (month - transaction_date.month)


def _is_cycle_hit(transaction_date: date, year: int, month: int, cycle_months: int) -> bool:
    delta = _months_since_start(transaction_date, year, month)
    return delta >= 0 and delta % cycle_months == 0


def _actual_amount_for_month(transaction: Transaction, year: int, month: int) -> Decimal:
    if transaction.recurrence == RecurrenceType.none:
        return transaction.amount if _is_oneoff_in_month(transaction.transaction_date, year, month) else Decimal("0")
    if transaction.recurrence == RecurrenceType.monthly:
        return transaction.amount if _is_active_recurrence(transaction.transaction_date, year, month) else Decimal("0")
    if transaction.recurrence == RecurrenceType.quarterly:
        if _is_active_recurrence(transaction.transaction_date, year, month) and _is_cycle_hit(
            transaction.transaction_date, year, month, 3
        ):
            return transaction.amount
        return Decimal("0")
    if transaction.recurrence == RecurrenceType.semi_annual:
        if _is_active_recurrence(transaction.transaction_date, year, month) and _is_cycle_hit(
            transaction.transaction_date, year, month, 6
        ):
            return transaction.amount
        return Decimal("0")
    if transaction.recurrence == RecurrenceType.yearly:
        if _is_active_recurrence(transaction.transaction_date, year, month) and _is_cycle_hit(
            transaction.transaction_date, year, month, 12
        ):
            return transaction.amount
        return Decimal("0")
    return Decimal("0")


def _normalized_amount_for_month(transaction: Transaction, year: int, month: int) -> Decimal:
    if transaction.recurrence == RecurrenceType.none:
        return _actual_amount_for_month(transaction, year, month)
    if transaction.recurrence == RecurrenceType.monthly:
        return transaction.amount if _is_active_recurrence(transaction.transaction_date, year, month) else Decimal("0")
    if transaction.recurrence == RecurrenceType.quarterly:
        return (
            _round_money(transaction.amount / Decimal("3"))
            if _is_active_recurrence(transaction.transaction_date, year, month)
            else Decimal("0")
        )
    if transaction.recurrence == RecurrenceType.semi_annual:
        return (
            _round_money(transaction.amount / Decimal("6"))
            if _is_active_recurrence(transaction.transaction_date, year, month)
            else Decimal("0")
        )
    if transaction.recurrence == RecurrenceType.yearly:
        return (
            _round_money(transaction.amount / Decimal("12"))
            if _is_active_recurrence(transaction.transaction_date, year, month)
            else Decimal("0")
        )
    return Decimal("0")


def calculate_monthly_summary(
    transactions: list[Transaction], year: int, month: int
) -> MonthlySummary:
    actual_income = Decimal("0")
    actual_expenses = Decimal("0")
    normalized_income = Decimal("0")
    normalized_expenses = Decimal("0")

    for transaction in transactions:
        actual_amount = _actual_amount_for_month(transaction, year, month)
        normalized_amount = _normalized_amount_for_month(transaction, year, month)

        if transaction.type == TransactionType.income:
            actual_income += actual_amount
            normalized_income += normalized_amount
        else:
            actual_expenses += actual_amount
            normalized_expenses += normalized_amount

    actual_income = _round_money(actual_income)
    actual_expenses = _round_money(actual_expenses)
    normalized_income = _round_money(normalized_income)
    normalized_expenses = _round_money(normalized_expenses)

    return MonthlySummary(
        year=year,
        month=month,
        actual_income=actual_income,
        actual_expenses=actual_expenses,
        actual_net=_round_money(actual_income - actual_expenses),
        normalized_income=normalized_income,
        normalized_expenses=normalized_expenses,
        normalized_net=_round_money(normalized_income - normalized_expenses),
    )
