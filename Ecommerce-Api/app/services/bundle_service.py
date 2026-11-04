from typing import List, Dict, Any


BUNDLE_OFFERS: List[Dict[str, Any]] = [
    {
        "id": "duo",
        "min_jerseys": 2,
        "discount": 100.0,
        "badge": "DUO COMBO",
        "title": "Duo Kit Pack",
        "tagline": "Buy 2 Jerseys → Get ₹100 OFF",
        "description": "Grab any 2 match kits and instantly save ₹100 on your order total.",
        "savings_label": "Save ₹100",
    },
    {
        "id": "trio",
        "min_jerseys": 3,
        "discount": 200.0,
        "badge": "TRIO SQUAD",
        "title": "Trio Squad Pack",
        "tagline": "Buy 3 Jerseys → Get ₹200 OFF",
        "description": "Equip 3 kits for you or your friends and save ₹200 immediately.",
        "savings_label": "Save ₹200",
    },
    {
        "id": "squad",
        "min_jerseys": 4,
        "discount": 300.0,
        "badge": "TEAM PACK",
        "title": "Team Pack (4+ Kits)",
        "tagline": "Buy 4+ Jerseys → Get ₹300 OFF",
        "description": "Order 4 or more jerseys and save ₹300 on the checkout total.",
        "savings_label": "Save ₹300",
    },
]


def calculate_bundle_discount(total_jerseys: int) -> tuple[float, str, str]:
    """
    Authoritative server-side calculation of bundle discounts based on verified jersey quantities.
    Returns: (discount_amount, tier_title, tier_id)
    """
    if total_jerseys >= 4:
        return 300.0, "Team Pack Bundle (4+ Kits) - ₹300 OFF", "squad"
    elif total_jerseys == 3:
        return 200.0, "Trio Squad Bundle (3 Kits) - ₹200 OFF", "trio"
    elif total_jerseys == 2:
        return 100.0, "Duo Kit Bundle (2 Kits) - ₹100 OFF", "duo"
    return 0.0, "", ""


def get_bundle_offers_catalog() -> List[Dict[str, Any]]:
    return BUNDLE_OFFERS
