from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models import Category, Transaction, User
from app.schemas.auth import MessageResponse
from app.schemas.transaction import TransactionCreate, TransactionResponse, TransactionUpdate

router = APIRouter(prefix="/transactions", tags=["transactions"])


def _validate_category_ownership(
    db: Session, user: User, category_id: int | None
) -> int | None:
    if category_id is None:
        return None

    category = db.get(Category, category_id)
    if not category or category.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid category")
    return category_id


def _default_transaction_date() -> date:
    # Date is treated as system metadata for local storage only.
    # Recurrence drives the budget behavior.
    return date(2000, 1, 1)


@router.get("", response_model=list[TransactionResponse])
def list_transactions(
    month: str | None = Query(default=None, description="YYYY-MM"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[Transaction]:
    stmt = select(Transaction).where(Transaction.user_id == user.id)

    if month:
        try:
            year, month_value = month.split("-")
            start_date = date(int(year), int(month_value), 1)
            if int(month_value) == 12:
                end_date = date(int(year) + 1, 1, 1)
            else:
                end_date = date(int(year), int(month_value) + 1, 1)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid month format") from exc

        stmt = stmt.where(
            Transaction.transaction_date >= start_date,
            Transaction.transaction_date < end_date,
        )

    stmt = stmt.order_by(Transaction.transaction_date.desc(), Transaction.id.desc())
    return list(db.scalars(stmt).all())


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Transaction:
    category_id = _validate_category_ownership(db, user, payload.category_id)
    transaction = Transaction(
        user_id=user.id,
        category_id=category_id,
        amount=payload.amount,
        type=payload.type,
        recurrence=payload.recurrence,
        description=payload.description,
        transaction_date=payload.transaction_date or _default_transaction_date(),
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Transaction:
    transaction = db.get(Transaction, transaction_id)
    if not transaction or transaction.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")
    return transaction


@router.put("/{transaction_id}", response_model=TransactionResponse)
def update_transaction(
    transaction_id: int,
    payload: TransactionUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Transaction:
    transaction = db.get(Transaction, transaction_id)
    if not transaction or transaction.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    transaction.category_id = _validate_category_ownership(db, user, payload.category_id)
    transaction.amount = payload.amount
    transaction.type = payload.type
    transaction.recurrence = payload.recurrence
    transaction.description = payload.description
    transaction.transaction_date = payload.transaction_date or transaction.transaction_date
    db.commit()
    db.refresh(transaction)
    return transaction


@router.delete("/{transaction_id}", response_model=MessageResponse)
def delete_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MessageResponse:
    transaction = db.get(Transaction, transaction_id)
    if not transaction or transaction.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")

    db.delete(transaction)
    db.commit()
    return MessageResponse(message="Transaction deleted")
