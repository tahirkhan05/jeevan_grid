import sys, asyncio, os, json
sys.path.insert(0, '.')
sys.path.insert(0, 'jeevan-offline-services')
os.environ['SQLITE_PATH'] = './data/test_jeevan.db'

async def test_db():
    from database import init_db, get_db, close_db
    await init_db()
    db = await get_db()

    await db.execute(
        'INSERT OR REPLACE INTO patients (id, name, age, gender, village, language, created_at) VALUES (?,?,?,?,?,?,?)',
        ('p-001', 'Sunita Devi', 32, 'F', 'Nellore', 'te', '2026-06-13T10:00:00')
    )
    await db.execute(
        'INSERT OR REPLACE INTO cases (id, patient_id, module, status, emergency_level, vitals_json, symptoms_json, flags_json, referral_needed, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        ('c-001','p-001','pregnancy','referred','CRITICAL',
         json.dumps({'systolic_bp':165,'diastolic_bp':108}),
         json.dumps(['heavy_bleeding','severe_headache']),
         json.dumps([{'code':'PREG_SEVERE_HTN','label':'Severe HTN','is_red_flag':True}]),
         1,'2026-06-13T10:01:00','2026-06-13T10:01:00')
    )
    await db.commit()

    async with db.execute('SELECT * FROM patients') as cur:
        patients = await cur.fetchall()
    async with db.execute('SELECT * FROM cases') as cur:
        cases = await cur.fetchall()

    p = dict(patients[0])
    c = dict(cases[0])
    print(f'Patient saved: {p["name"]}, {p["age"]}y, {p["village"]}')
    print(f'Case saved:    module={c["module"]}, level={c["emergency_level"]}, referral={bool(c["referral_needed"])}')
    await close_db()
    print('SQLite DB test PASSED')

asyncio.run(test_db())
