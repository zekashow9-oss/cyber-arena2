from pathlib import Path
from datetime import date
import json
import re
from uuid import uuid4
from flask import Flask, jsonify, request, send_from_directory
ROOT = Path(__file__).resolve().parent
TARIFFS = {item['id']:item for item in json.loads((ROOT/'tariffs.json').read_text(encoding='utf-8-sig'))}
app = Flask(__name__)
@app.get('/')
def index():
    return send_from_directory(ROOT,'index.html')
@app.get('/<filename>')
def asset(filename):
    if filename not in {'style.css','script.js','tariffs.json'}:
        return jsonify(error='Ресурс не найден'),404
    return send_from_directory(ROOT,filename)
@app.post('/api/bookings')
def booking():
    data = request.get_json(silent=True)
    if not isinstance(data,dict): return jsonify(error='Ожидается объект JSON'),400
    name,contact,visit,comment,items = (data.get(key) for key in ('name','contact','visit_date','comment','items'))
    if not isinstance(name,str) or not 2 <= len(name.strip()) <= 120: return jsonify(error='Введите имя длиной от 2 до 120 символов'),400
    if not isinstance(contact,str) or not 5 <= len(contact.strip()) <= 160 or not (re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',contact.strip()) or re.fullmatch(r'[+\d\s()\-]{7,25}',contact.strip()) and len(re.sub(r'\D','',contact)) >= 7):
        return jsonify(error='Введите корректный телефон или электронную почту'),400
    try: day=date.fromisoformat(visit) if isinstance(visit,str) else None
    except ValueError: day=None
    if day is None or day < date.today(): return jsonify(error='Укажите сегодняшнюю или будущую дату посещения'),400
    if not isinstance(comment,str) or len(comment)>500: return jsonify(error='Комментарий должен содержать не более 500 символов'),400
    if not isinstance(items,list) or not items or len(items)>len(TARIFFS): return jsonify(error='Добавьте хотя бы один тариф'),400
    seen=set(); selected=[]
    for item in items:
        if not isinstance(item,dict): return jsonify(error='Некорректная позиция'),400
        id,qty=item.get('tariff_id'),item.get('quantity')
        if type(id) is not int or id not in TARIFFS or id in seen or type(qty) is not int or not 1<=qty<=20: return jsonify(error='Проверьте выбранные тарифы и количество'),400
        seen.add(id); selected.append({'tariff_id':id,'quantity':qty,'unit_price':TARIFFS[id]['price'],'hours':TARIFFS[id]['hours']*qty,'subtotal':TARIFFS[id]['price']*qty})
    return jsonify(booking_id=str(uuid4()),total=sum(x['subtotal'] for x in selected),hours=sum(x['hours'] for x in selected),items=selected,status='validated',stored=False),200
if __name__=='__main__': app.run(host='127.0.0.1',port=5001,debug=False)
