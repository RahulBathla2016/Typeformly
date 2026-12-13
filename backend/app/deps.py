from fastapi import Depends
from sqlalchemy.orm import Session

from .core.db import get_db
from .models import User
from .services.bootstrap import ensure_default_user


def get_current_user(db: Session = Depends(get_db)) -> User:
    """Auth stub: everyone is the default creator. Swap for real auth (JWT/session) later."""
    return ensure_default_user(db)
