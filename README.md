# ⚽ Football Academy Management System

A full-stack web application to manage a football academy — students, coaches, fees, attendance (face recognition), time slots, and reports.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js 18 + Tailwind CSS + Recharts |
| Backend | Python 3.10+ / Django 4.2 / DRF |
| Database | PostgreSQL |
| Auth | JWT (djangorestframework-simplejwt) |
| Face Recognition | face_recognition + dlib |
| Payments | Stripe API + Cash |
| PDF Export | ReportLab |
| Excel Export | openpyxl |

---

## 📁 Project Structure

```
Football bproject/
├── backend/               # Django project
│   ├── config/            # Settings, URLs, WSGI
│   ├── apps/
│   │   ├── accounts/      # Users, roles, JWT
│   │   ├── students/      # Student registration & ID cards
│   │   ├── coaches/       # Coach catalog & salary
│   │   ├── fees/          # Fee management & Stripe
│   │   ├── slots/         # Time slots & allotment
│   │   ├── attendance/    # Face scan + manual attendance
│   │   └── reports/       # Dashboard & PDF/Excel exports
│   ├── media/             # Uploaded files
│   ├── requirements.txt
│   └── .env
├── frontend/              # React app
│   ├── src/
│   │   ├── pages/         # All page components
│   │   ├── components/    # Shared UI components
│   │   ├── services/api.js # Axios API client
│   │   └── context/       # Auth context
│   └── package.json
├── setup.bat              # One-click backend setup
├── start_backend.bat
└── start_frontend.bat
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 14+
- `cmake` (required for dlib/face_recognition on Windows)

### 1. Database Setup
```sql
CREATE DATABASE football_academy;
CREATE USER postgres WITH PASSWORD 'postgres';
GRANT ALL PRIVILEGES ON DATABASE football_academy TO postgres;
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start
```

Open **http://localhost:3000** in your browser.

---

## ⚙️ Environment Variables (backend/.env)

```env
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=football_academy
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432

STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...

CORS_ALLOWED_ORIGINS=http://localhost:3000
```

---

## 👥 User Roles

| Role | Access |
|---|---|
| `super_admin` | Full access including user management |
| `admin` | Students, coaches, fees, slots, attendance, reports |
| `coach` | Attendance only (view + mark) |

---

## 📡 API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login/` | Login → JWT tokens |
| POST | `/api/auth/refresh/` | Refresh access token |
| POST | `/api/auth/logout/` | Blacklist refresh token |
| GET | `/api/auth/me/` | Current user info |

### Students
| Method | Endpoint | Description |
|---|---|---|
| GET/POST | `/api/students/` | List / Register |
| GET/PUT/DELETE | `/api/students/{id}/` | Detail / Update / Delete |
| GET | `/api/students/{id}/idcard/` | Download ID card PDF |

### Coaches
| Method | Endpoint | Description |
|---|---|---|
| GET/POST | `/api/coaches/` | List / Add |
| GET/PUT/DELETE | `/api/coaches/{id}/` | Detail / Update / Delete |
| GET/POST | `/api/coaches/{id}/salary/` | Salary history / Create record |
| POST | `/api/coaches/{id}/salary/pay/` | Mark salary paid |
| GET | `/api/coaches/{id}/salary/{month}/slip/` | Download salary slip PDF |

### Fees
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/fees/pay/cash/` | Record cash payment |
| POST | `/api/fees/pay/card/` | Stripe card payment |
| GET | `/api/fees/payments/` | All payments |
| GET | `/api/fees/payments/{id}/receipt/` | Receipt PDF |
| GET | `/api/fees/pending/` | Pending fee list |
| GET | `/api/fees/summary/` | Monthly summary |

### Time Slots
| Method | Endpoint | Description |
|---|---|---|
| GET/POST | `/api/slots/` | List / Create |
| GET/PUT/DELETE | `/api/slots/{id}/` | Detail / Update / Delete |
| POST | `/api/slots/{id}/assign-coach/` | Assign coach |
| POST | `/api/slots/{id}/assign-student/` | Assign student |
| GET | `/api/slots/schedule/` | Full schedule view |

### Attendance
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/attendance/face-scan/` | Face image → auto-mark |
| POST | `/api/attendance/manual/` | Manual mark |
| GET | `/api/attendance/students/today/` | Today's student attendance |
| GET | `/api/attendance/coaches/today/` | Today's coach attendance |
| GET | `/api/attendance/report/?month=2024-06` | Monthly report |
| POST | `/api/attendance/register-face/` | Register face encoding |

### Dashboard & Reports
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/dashboard/summary/` | Stats overview |
| GET | `/api/reports/attendance/pdf/` | PDF report |
| GET | `/api/reports/fees/pdf/` | Fee PDF report |
| GET | `/api/reports/salary/pdf/` | Salary PDF report |
| GET | `/api/reports/attendance/excel/` | Excel export |

---

## 🔍 Face Recognition Notes

- **Register**: Go to Attendance → Register Face, select person, take photo
- **Scan**: In Attendance → Face Scan, start camera, click Scan
- Face encodings are stored as binary in the database
- Tolerance is 0.5 (adjustable in `attendance/views.py`)
- Requires `cmake` and Visual C++ Build Tools on Windows for `dlib`

### Installing dlib on Windows:
```bash
pip install cmake
pip install dlib
pip install face_recognition
```

---

## 💳 Stripe Integration

1. Set your Stripe test keys in `.env`
2. Use `POST /api/fees/pay/card/` with `stripe_payment_method_id`
3. Frontend would use `@stripe/react-stripe-js` for collecting card info

---

## 📊 Features Summary

- ✅ Student registration with photo, documents, face encoding
- ✅ Auto-generated Student IDs (FA-2024-001 format)
- ✅ PDF ID Card generation
- ✅ Coach catalog with specialisation filtering
- ✅ Monthly salary management with PDF slips
- ✅ Cash & Stripe card payments
- ✅ PDF payment receipts
- ✅ Time slot scheduling with coach/student assignment
- ✅ Face recognition attendance (via webcam)
- ✅ Manual attendance override
- ✅ Dashboard with live stats and charts
- ✅ PDF & Excel report exports
- ✅ JWT authentication with role-based access
- ✅ Token refresh and blacklisting on logout
