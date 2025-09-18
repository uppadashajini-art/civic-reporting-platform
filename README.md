# Civic Issue Reporting Platform — Starter (Flask + Single-page frontend)

This is a minimal, fully-contained starter project you can run locally to try a mobile-friendly citizen reporting app + admin dashboard.

## Features
- Citizens: submit photo, GPS location, category and description.
- Admin: view reports on a Live map, filter by category, update status (received → in progress → resolved).
- Backend: Flask + SQLite, stores uploads and reports in `uploads/` and `reports.db`.

## Run locally (Linux / macOS / Windows WSL / Windows PowerShell)
1. Make a Python 3.8+ virtual env:
   ```bash
   python3 -m venv venv
   source venv/bin/activate   # or `venv\Scripts\activate` on Windows
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the server:
   ```bash
   python app.py
   ```
4. Open your browser to `http://127.0.0.1:5000/`

## Notes
- Uploaded images are saved under `uploads/`.
- Database file: `reports.db`.
- This is a starter template — for production you'll want authentication, rate-limiting, HTTPS, and a production-grade DB.

