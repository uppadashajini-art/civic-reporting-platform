from flask import Flask, request, jsonify, send_from_directory, render_template, abort
from werkzeug.utils import secure_filename
import sqlite3, os, datetime

BASE_DIR = os.path.dirname(__file__)
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
DB_PATH = os.path.join(BASE_DIR, 'reports.db')

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''
    CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        category TEXT,
        description TEXT,
        latitude REAL,
        longitude REAL,
        image_filename TEXT,
        status TEXT,
        created_at TEXT
    )
    ''')
    conn.commit()
    conn.close()

init_db()

app = Flask(__name__, static_folder='static', static_url_path='/static')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 10 * 1024 * 1024  # 10 MB

@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/api/report', methods=['POST'])
def submit_report():
    category = request.form.get('category')
    description = request.form.get('description')
    lat = request.form.get('latitude')
    lon = request.form.get('longitude')
    if not category or not lat or not lon:
        return jsonify({'error': 'category, latitude and longitude required'}), 400
    image_filename = None
    if 'image' in request.files:
        f = request.files['image']
        if f and f.filename:
            fn = secure_filename(f.filename)
            timestamp = datetime.datetime.utcnow().strftime('%Y%m%d%H%M%S%f')
            image_filename = f"{timestamp}_{fn}"
            f.save(os.path.join(app.config['UPLOAD_FOLDER'], image_filename))
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('INSERT INTO reports (category, description, latitude, longitude, image_filename, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
              (category, description, float(lat), float(lon), image_filename, 'received', datetime.datetime.utcnow().isoformat()))
    conn.commit()
    rid = c.lastrowid
    conn.close()
    return jsonify({'success': True, 'id': rid})

@app.route('/api/reports', methods=['GET'])
def get_reports():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('SELECT id, category, description, latitude, longitude, image_filename, status, created_at FROM reports ORDER BY created_at DESC')
    rows = c.fetchall()
    conn.close()
    keys = ['id','category','description','latitude','longitude','image_filename','status','created_at']
    data = [dict(zip(keys, r)) for r in rows]
    return jsonify(data)

@app.route('/api/update_status', methods=['POST'])
def update_status():
    rid = request.json.get('id')
    status = request.json.get('status')
    if not rid or not status:
        return jsonify({'error':'id and status required'}),400
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('UPDATE reports SET status=? WHERE id=?', (status, int(rid)))
    conn.commit()
    conn.close()
    return jsonify({'success':True})

@app.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

