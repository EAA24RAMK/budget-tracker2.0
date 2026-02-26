from decimal import Decimal

from pydantic import BaseModel


class MonthlySummaryResponse(BaseModel):
    year: int
    month: int
    actual_income: Decimal
    actual_expenses: Decimal
    actual_net: Decimal
    normalized_income: Decimal
    normalized_expenses: Decimal
    normalized_net: Decimal
