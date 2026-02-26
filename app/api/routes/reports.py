from calendar import monthrange
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models import Transaction, User
from app.schemas.report import MonthlySummaryResponse
from app.services.budgeting import calculate_monthly_summary

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/monthly", response_model=MonthlySummaryResponse)
def monthly_summary(
    year: int = Query(ge=2000, le=2100),
    month: int = Query(ge=1, le=12),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MonthlySummaryResponse:
    try:
        month_end = date(year, month, monthrange(year, month)[1])
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid year/month") from exc

    stmt = select(Transaction).where(
        Transaction.user_id == user.id,
        Transaction.transaction_date <= month_end,
    )
    transactions = list(db.scalars(stmt).all())
    summary = calculate_monthly_summary(transactions, year, month)
    return MonthlySummaryResponse(**summary.__dict__)
