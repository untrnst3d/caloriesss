import os
import base64
import sys
import tempfile
from pathlib import Path
from fastapi.testclient import TestClient

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'backend'))


def exercise(app):
    headers = {'Origin':'https://demo.example', 'X-NutriDay':'1'}
    def client():
        return TestClient(app,base_url='https://demo.example',headers=headers)
    first, other, second_device = client(), client(), client()
    cred = {'username':'recipe_owner','password':'sample-passphrase-for-tests'}
    assert first.post('/api/auth/register',json={**cred,'password':'tooShort'}).status_code==422
    assert first.post('/api/auth/register',json=cred).status_code==201
    assert second_device.post('/api/auth/login',json=cred).status_code==200
    assert other.get('/api/recipes').status_code==401
    assert other.post('/api/auth/register',json={**cred,'username':'another_user'}).status_code==201
    products = first.get('/api/products').json()
    assert len(products)>=2600
    apple = next(p for p in products if p['name']=='Яблоко')
    recipe = dict(title='Дольки', minutes=10, servings=2, steps='Нарезать',
        ingredients=[dict(product_id=apple['id'],grams=300)])
    def image(n):
        return base64.b64encode((root/f'frontend/public/food-{n}.webp').read_bytes()).decode()

    assert first.post('/api/recipes',json=dict(recipe,image='invalid')).status_code==422
    recipe['image']=image(0)
    rid = first.post('/api/recipes',json=recipe).raise_for_status().json()['id']
    path = '/api/recipes/'+str(rid)
    recipe.pop('image')
    def photo_url():
        return next(r['photo_url'] for r in first.get('/api/recipes').json() if r['id']==rid)
    original=photo_url()
    assert first.get(original).headers['content-type']=='image/jpeg'
    assert other.get(original).status_code==404
    assert first.put(path,json=dict(recipe,image=image(1))).status_code==200
    updated=photo_url()
    assert original!=updated and first.get(original).status_code==404
    assert first.put(path,json=dict(recipe,image=None)).status_code==200
    assert photo_url() is None and first.get(updated).status_code==404
    assert first.put(path,json=dict(recipe,image=image(0))).status_code==200
    def shared():
        return any(r['id']==rid for r in other.get('/api/recipes').json())
    serving = dict(day='2026-12-25',meal='Ужин',amount=1)
    assert not shared()
    assert other.post(path+'/diary',json=serving).status_code==404
    assert other.put(path,json=recipe).status_code==404
    assert first.put(path,json=dict(recipe,shared=True)).status_code==200
    assert shared()
    assert other.get(original).status_code==200
    assert first.put(path,json=recipe).status_code==200
    assert other.get(original).status_code==404
    assert first.put(path,json=dict(recipe,shared=True)).status_code==200
    assert other.post(path+'/diary',json=dict(serving,meal_time='25:00')).status_code==422
    serving['meal_time']='19:41' 
    assert other.put(path+'/bookmark?saved=true').status_code==200
    assert other.post(path+'/diary',json=serving).status_code==201
    assert other.delete(path).status_code==404
    assert first.delete(path).status_code==200
    assert not shared()
    entry = other.get('/api/diary?day=2026-12-25').json()['entries'][0]
    assert entry['meal_time']=='19:41'
    assert other.get(original).status_code==404
    edit_url=f"/api/diary/{entry['id']}/time"
    assert first.patch(edit_url,json={'meal_time':'12:40'}).status_code==404
    assert other.patch(edit_url,json={'meal_time':'11:60'}).status_code==422
    assert other.patch(edit_url,json={'meal_time':'00:00'}).json()['meal_time']=='00:00'
    assert other.patch(edit_url,json={'meal_time':None}).json()['meal_time'] is None
    assert entry['kcal']==78 and entry['grams']==150
    assert other.delete('/api/diary/'+str(entry['id'])).status_code==200
    food = dict(day='2026-12-25',meal='Завтрак',grams=100,product_id=apple['id'],meal_time='08:30')
    assert first.post('/api/diary',json=food).json()['entries'][0]['meal_time']=='08:30'
    new_password = 'another-long-passphrase'
    assert first.post('/api/auth/password',json=dict(current='incorrect',new=new_password)).status_code==400
    assert first.post('/api/auth/password',json=dict(current=cred['password'],new=new_password)).status_code==200
    assert second_device.get('/api/auth/me').status_code==401
    assert first.post('/api/auth/login',json=cred).status_code==401
    cred['password']=new_password
    for device in [first,second_device]:
        assert device.post('/api/auth/login',json=cred).status_code==200
    assert first.post('/api/auth/logout-all').status_code==200
    assert second_device.get('/api/auth/me').status_code==401
    assert first.get('/api/auth/me').status_code==401
    assert other.get('/api/auth/me').status_code==200
    print('Recipe privacy, bookmarks, diary history, password and session revocation: OK')


if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(DATABASE_URL='', REQUIRE_DATABASE_URL='0', APP_ENV='production',
                          PUBLIC_URL='https://demo.example', COOKIE_SECURE='1', NUTRIDAY_DB=str(Path(tmp)/'test.db'))
        from app import app
        exercise(app)
