from sqlalchemy import select
from sqlalchemy.orm import Session

from ..core.config import settings
from ..models import Theme, User

PRESETS = [
    ("Classic Blue", "Karla", dict(background="#FFFFFF", question="#262627", answer="#0445AF", button_bg="#0445AF", button_text="#FFFFFF")),
    ("Midnight", "Karla", dict(background="#14151A", question="#F4F4F5", answer="#8AB4FF", button_bg="#8AB4FF", button_text="#14151A")),
    ("Sand", "Karla", dict(background="#F5EBDD", question="#3B2F23", answer="#9A5B1F", button_bg="#9A5B1F", button_text="#FFFFFF")),
    ("Forest", "Karla", dict(background="#0F2A22", question="#EAF4EE", answer="#7FD1A8", button_bg="#7FD1A8", button_text="#0F2A22")),
    ("Blush", "Karla", dict(background="#FBE9E7", question="#4A2B2B", answer="#C2410C", button_bg="#C2410C", button_text="#FFFFFF")),
]


def ensure_default_user(db: Session) -> User:
    user = db.scalars(select(User).where(User.email == settings.default_user_email)).first()
    if not user:
        user = User(email=settings.default_user_email, name="Alex Creator")
        db.add(user)
        db.commit()
    return user


def ensure_presets(db: Session) -> None:
    have = set(db.scalars(select(Theme.name).where(Theme.is_preset.is_(True))))
    for name, font, colors in PRESETS:
        if name not in have:
            db.add(Theme(name=name, font=font, colors=colors, background={"type": "color", "value": colors["background"]},
                         is_preset=True))
    db.commit()
