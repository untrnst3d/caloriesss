import os
import json
import sys
import tempfile
from pathlib import Path
from secrets import token_urlsafe

from fastapi.testclient import TestClient

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(DATABASE_URL="", REQUIRE_DATABASE_URL="0", APP_ENV="development",
                      COOKIE_SECURE="0", NUTRIDAY_DB=str(Path(tmp)/'demo.db'))
    from app import app
    with TestClient(app, headers={"X-NutriDay":"1"}) as client:
        client.post('/api/auth/register',json={'username':'example','password':token_urlsafe(30)}).raise_for_status()
        data = {key: client.get('/api/'+key).raise_for_status().json() for key in ['products','recipes']}
        (root/'frontend'/'example.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf-8')
