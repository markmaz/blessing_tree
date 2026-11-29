from types import SimpleNamespace


def test_staff_sponsor_gifts_include_demographics_without_expanding_public_payload(app):
    from app.features.sponsors.serializers import serialize_sponsorship_item, serialize_public_sponsorship_item
    recipient = SimpleNamespace(id='r', display_label='Child', program_recipient_id='BT-01', age=8, age_unit='YEARS', gender='F')
    gift = SimpleNamespace(wishlist=SimpleNamespace(recipient=recipient), description='Coat', category=None, item_type='GIFT', size=None, qty_requested=1, status='COMMITTED')
    item = SimpleNamespace(id='item', sponsorship_id='s', wishlist_item_id='gift', qty_committed=1, committed_at=None, notes=None, wishlist_item=gift)
    assert serialize_sponsorship_item(item)['recipient'] == {'id': 'r', 'display_label': 'Child', 'program_recipient_id': 'BT-01', 'age': 8, 'age_unit': 'YEARS', 'gender': 'F'}
    recipient.privacy_level = 'ANONYMOUS'
    public = serialize_public_sponsorship_item(item)['recipient']
    assert not {'age', 'age_unit', 'gender'} & public.keys()
    recipient.age = recipient.age_unit = recipient.gender = None
    assert serialize_sponsorship_item(item)['recipient']['age'] is None
    gift.wishlist.recipient = None
    assert serialize_sponsorship_item(item)['recipient'] is None
