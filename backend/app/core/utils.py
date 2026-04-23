import random
import string
from datetime import datetime


def generate_account_number() -> str:
    """Generate a unique 12-digit account number."""
    return "".join([str(random.randint(0, 9)) for _ in range(12)])


def generate_ifsc_code() -> str:
    """Generate a mock IFSC code."""
    return "FGBD" + "".join([str(random.randint(0, 9)) for _ in range(7)])


def mask_card_number(card_number: str) -> str:
    """Return last 4 digits for display."""
    return "**** **** **** " + card_number[-4:]
