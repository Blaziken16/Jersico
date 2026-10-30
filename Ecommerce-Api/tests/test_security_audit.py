import json
import urllib.request
import urllib.parse
import urllib.error

BASE = 'http://127.0.0.1:8000'

# 1. Health & Headers Check
req = urllib.request.Request(f'{BASE}/health')
with urllib.request.urlopen(req) as resp:
    assert resp.status == 200, f'Health failed: {resp.status}'
    assert resp.headers.get('x-content-type-options') == 'nosniff', 'Missing nosniff'
    assert resp.headers.get('x-frame-options') == 'DENY', 'Missing DENY'
    assert resp.headers.get('x-xss-protection') == '1; mode=block', 'Missing XSS protection'
print(' [PASS] Health & Security Headers: Verified')

# 2. Login as admin to get token
login_data = urllib.parse.urlencode({'username': 'admin', 'password': 'admin123'}).encode('utf-8')
req = urllib.request.Request(
    f'{BASE}/auth/login',
    data=login_data,
    headers={'Content-Type': 'application/x-www-form-urlencoded'}
)
with urllib.request.urlopen(req) as resp:
    res = json.loads(resp.read().decode('utf-8'))
    token = res['access_token']
print(' [PASS] Admin Authentication: Verified')

# Helper for multipart form upload
def upload_multipart(filename, content, content_type, endpoint='/products/upload-multiple', field='files'):
    boundary = 'customBoundary987654321'
    body = (
        f'--{boundary}\r\n'
        f'Content-Disposition: form-data; name="{field}"; filename="{filename}"\r\n'
        f'Content-Type: {content_type}\r\n\r\n'
    ).encode('utf-8') + content + f'\r\n--{boundary}--\r\n'.encode('utf-8')
    
    req = urllib.request.Request(
        f'{BASE}{endpoint}',
        data=body,
        headers={
            'Content-Type': f'multipart/form-data; boundary={boundary}',
            'Authorization': f'Bearer {token}'
        }
    )
    return req

# 3. Test File Upload Magic Byte Enforcement
# 3a. Valid 1x1 PNG image with genuine PNG signature on /products/upload (single file)
valid_png = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82'
req = upload_multipart('test_single.png', valid_png, 'image/png', endpoint='/products/upload', field='file')
try:
    with urllib.request.urlopen(req) as resp:
        res = json.loads(resp.read().decode('utf-8'))
        saved_url = res['url']
        assert saved_url.startswith('/static/jerseys/'), f'Unexpected url: {saved_url}'
    print(f' [PASS] Valid Single PNG Upload (/products/upload): Success ({saved_url})')
except urllib.error.HTTPError as err:
    print('Single upload error detail:', err.code, err.read().decode('utf-8'))

# 3b. Valid 1x1 PNG image on /products/upload-multiple
req = upload_multipart('test_multiple.png', valid_png, 'image/png', endpoint='/products/upload-multiple', field='files')
with urllib.request.urlopen(req) as resp:
    res = json.loads(resp.read().decode('utf-8'))
    saved_url = res['url']
    assert saved_url.startswith('/static/jerseys/'), f'Unexpected url: {saved_url}'
print(f' [PASS] Valid Multiple PNG Upload (/products/upload-multiple): Success ({saved_url})')

# 3b. Spoofed file: text content renamed as .png
fake_png = b'<?php echo "malicious"; ?>'
req = upload_multipart('payload.png', fake_png, 'image/png')
try:
    urllib.request.urlopen(req)
    assert False, 'Expected HTTP 400 for fake png'
except urllib.error.HTTPError as err:
    assert err.code == 400, f'Expected 400, got {err.code}'
    print(' [PASS] Spoofed Extension Blocked by Magic Byte Check: Verified (HTTP 400)')

# 3c. Invalid extension
req = upload_multipart('script.exe', b'MZ\x90\x00\x03\x00\x00\x00', 'application/x-msdownload')
try:
    urllib.request.urlopen(req)
    assert False, 'Expected HTTP 400 for exe'
except urllib.error.HTTPError as err:
    assert err.code == 400, f'Expected 400, got {err.code}'
    print(' [PASS] Disallowed File Extension Blocked: Verified (HTTP 400)')

# 4. Duplicate User Creation Check
signup_payload = json.dumps({
    'username': 'admin',
    'email': 'admin2@jersico.me',
    'full_name': 'Admin Two',
    'password': 'password123'
}).encode('utf-8')
req = urllib.request.Request(
    f'{BASE}/auth/signup',
    data=signup_payload,
    headers={'Content-Type': 'application/json'}
)
try:
    urllib.request.urlopen(req)
    assert False, 'Expected HTTP 400 for duplicate user'
except urllib.error.HTTPError as err:
    assert err.code == 400, f'Expected 400, got {err.code}'
    print(' [PASS] Duplicate User Constraint Collision: Gracefully Handled (HTTP 400)')

# 5. Products catalog check
req = urllib.request.Request(f'{BASE}/products/')
with urllib.request.urlopen(req) as resp:
    res = json.loads(resp.read().decode('utf-8'))
    products = res['data']
    print(f' [PASS] Products Catalog: Verified ({len(products)} products active)')
