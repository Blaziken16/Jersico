import urllib.request
import json

BASE = 'http://127.0.0.1:8000'

def sync(email, name):
    payload = json.dumps({
        'id_token': 'test_virtual_signature_google_token_123',
        'email': email,
        'name': name,
        'photo_url': 'https://lh3.googleusercontent.com/test'
    }).encode('utf-8')
    req = urllib.request.Request(
        f'{BASE}/auth/google-sync',
        data=payload,
        headers={'Content-Type': 'application/json'}
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode('utf-8'))

# 1. Test Admin Email Sync (Rishabh)
admin_res = sync('riashbhupadhyay16123@gmail.com', 'Rishabh Upadhyay')
print('Admin Sync Response:', admin_res)
assert admin_res['role'] == 'admin', 'Expected role admin'
assert admin_res['email'] == 'riashbhupadhyay16123@gmail.com'
print(' [PASS] Admin Email Role Verification: Success (role=admin)')

# 2. Test Admin Email Sync (Deeptesh)
deeptesh_res = sync('deeptesh2006@gmail.com', 'Deeptesh')
print('Deeptesh Admin Sync Response:', deeptesh_res)
assert deeptesh_res['role'] == 'admin', 'Expected role admin'
assert deeptesh_res['email'] == 'deeptesh2006@gmail.com'
print(' [PASS] Deeptesh Admin Role Verification: Success (role=admin)')

# 3. Test Regular Customer Email Sync
user_res = sync('customer_visitor_42@gmail.com', 'Regular Fan')
print('Regular User Sync Response:', user_res)
assert user_res['role'] == 'user', 'Expected role user'
assert user_res['email'] == 'customer_visitor_42@gmail.com'
print(' [PASS] Regular User Role Verification: Success (role=user)')
