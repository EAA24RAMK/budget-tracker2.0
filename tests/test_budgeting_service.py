from datetime import date
from decimal import Decimal

from app.models import RecurrenceType, Transaction, TransactionType
from app.services.budgeting import calculate_monthly_summary


def _tx(
    amount: str,
    transaction_type: TransactionType,
    recurrence: RecurrenceType,
    transaction_date: date,
) -> Transaction:
    return Transaction(
        user_id=1,
        amount=Decimal(amount),
        type=transaction_type,
        recurrence=recurrence,
        transaction_date=transaction_date,
    )


def test_monthly_summary_handles_actual_and_normalized_recurrence() -> None:
    transactions = [
        _tx("100.00", TransactionType.expense, RecurrenceType.none, date(2026, 3, 10)),
        _tx("120.00", TransactionType.expense, RecurrenceType.yearly, date(2025, 1, 5)),
        _tx("2000.00", TransactionType.income, RecurrenceType.monthly, date(2025, 10, 1)),
        _tx("60.00", TransactionType.expense, RecurrenceType.yearly, date(2025, 3, 15)),
    ]

    summary = calculate_monthly_summary(transactions, 2026, 3)

    assert summary.actual_income == Decimal("2000.00")
    assert summary.actual_expenses == Decimal("160.00")
    assert summary.actual_net == Decimal("1840.00")

    assert summary.normalized_income == Decimal("2000.00")
    assert summary.normalized_expenses == Decimal("115.00")
    assert summary.normalized_net == Decimal("1885.00")


def test_monthly_summary_rounds_yearly_normalization_half_up() -> None:
    transactions = [
        _tx("100.00", TransactionType.expense, RecurrenceType.yearly, date(2020, 1, 1)),
        _tx("100.08", TransactionType.expense, RecurrenceType.yearly, date(2020, 1, 1)),
    ]

    summary = calculate_monthly_summary(transactions, 2026, 7)
    assert summary.normalized_expenses == Decimal("16.67")


def test_monthly_summary_handles_quarterly_and_semi_annual_recurrence() -> None:
    transactions = [
        _tx("90.00", TransactionType.expense, RecurrenceType.quarterly, date(2026, 1, 1)),
        _tx("120.00", TransactionType.expense, RecurrenceType.semi_annual, date(2026, 1, 1)),
    ]

    march = calculate_monthly_summary(transactions, 2026, 3)
    april = calculate_monthly_summary(transactions, 2026, 4)
    july = calculate_monthly_summary(transactions, 2026, 7)

    assert march.actual_expenses == Decimal("0.00")
    assert march.normalized_expenses == Decimal("50.00")

    assert april.actual_expenses == Decimal("90.00")
    assert april.normalized_expenses == Decimal("50.00")

    assert july.actual_expenses == Decimal("210.00")
    assert july.normalized_expenses == Decimal("50.00")
