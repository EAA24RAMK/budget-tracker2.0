from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models import RecurrenceType, TransactionType


class TransactionBase(BaseModel):
    category_id: int | None = None
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    type: TransactionType
    recurrence: RecurrenceType = RecurrenceType.none
    description: str | None = Field(default=None, max_length=255)
    transaction_date: date | None = None


class TransactionCreate(TransactionBase):
    pass


class TransactionUpdate(TransactionBase):
    pass


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    category_id: int | None
    amount: Decimal
    type: TransactionType
    recurrence: RecurrenceType
    description: str | None
    transaction_date: date
