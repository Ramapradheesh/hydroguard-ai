# HydroGuard AI — Flash Flood Monitoring, Prediction & Emergency Response System

> **Smart India Hackathon (SIH) 2026 Submission**  
> An end-to-end, multi-tier AI-driven disaster management platform providing real-time flash flood monitoring, ML inundation depth prediction, emergency shelter management, and broadcast alerts.

---

## 🌊 Executive Summary & Problem Statement Alignment

Urban flash floods triggered by high-intensity convective rainfall present severe threats to lives, infrastructure, and emergency response logistics. Existing flood monitoring relies on sparse manual reporting and delayed satellite observation. 

**HydroGuard AI** bridges this critical gap by fusing:
1. **Machine Learning Microservice (FastAPI + NumPy)**: High-precision inundation depth prediction and risk classification based on catchment topography, rainfall rate, river gauge level, and soil saturation.
2. **Interactive Spatial Map & Risk Polygons (Leaflet + GeoJSON)**: Real-time visual tracking of high-risk Chennai sub-basins (Velachery, Adyar, Madipakkam, Pallikaranai).
3. **Emergency Response & Safe Routing**: Automated shelter capacity tracking, emergency contact routing, and high-priority siren broadcasts.
4. **Multi-Role Portals (Citizen, Authority, Admin)**: Role-Based Access Control (RBAC) ensuring streamlined field reporting for citizens and triage/command capabilities for first responders (NDRF, TNSDMA).

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    subgraph Frontend["Vite + React 18 + TypeScript Frontend (Port 5173)"]
        UI_Citizen["Citizen Portal & Map"]
        UI_Authority["Responder Command Center"]
        UI_Admin["Admin Analytics Dashboard"]
        Socket_Client["WebSockets / HTTP Poller"]
    end

    subgraph Backend["Node.js + Express + TypeScript API (Port 5000)"]
        API_Auth["JWT Auth & RBAC"]
        API_Reports["Flood Reports & Multer Upload"]
        API_Alerts["Emergency Alert Service"]
        API_Shelters["Shelter Directory"]
        API_Weather["Open-Meteo / Telemetry Client"]
        Socket_Server["Socket.IO Server"]
        AI_Client["AI Service Proxy & FFGI Fallback"]
    end

    subgraph AIService["Python 3.12 FastAPI AI Microservice (Port 8000)"]
        Feature_Pipeline["Feature Scaler & Preprocessor"]
        Classifier["Risk Level Softmax Classifier"]
        Regressor["Ridge Inundation Regressor"]
    end

    subgraph DataStore["PostgreSQL Cloud Database / Memory Fallback"]
        Postgres[(Prisma ORM - Neon Cloud DB)]
        InMem[(Resilient Fallback Store)]
    end

    subgraph External["External Services & Physical Sensors"]
        OpenMeteo["Open-Meteo Weather API"]
    end

    UI_Citizen --> API_Auth
    UI_Citizen --> API_Reports
    UI_Authority --> API_Alerts
    UI_Authority --> API_Shelters
    UI_Admin --> API_Reports

    Socket_Client <--> Socket_Server

    API_Reports --> Postgres
    API_Alerts --> Postgres
    API_Shelters --> Postgres
    API_Auth --> Postgres

    API_Weather --> OpenMeteo
    AI_Client --> AIService
    AIService --> Feature_Pipeline
    Feature_Pipeline --> Classifier
    Feature_Pipeline --> Regressor
```

---

## 🛠️ Technology Stack

| Layer | Technology / Framework | Purpose |
|---|---|---|
| **Frontend UI** | React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons | Responsive multi-role web interface |
| **Interactive Map** | Leaflet, React-Leaflet, GeoJSON | Geospatial visualization of risk zones & shelters |
| **Data Visualization** | Recharts | Dynamic trend charts for rainfall, reports, and risk |
| **Backend API** | Node.js, Express, TypeScript, Zod | Secure RESTful API, authentication & input validation |
| **Database & ORM** | PostgreSQL (AWS Neon Cloud), Prisma ORM v6 | Relational data persistence with migrations & seeding |
| **AI / ML Engine** | Python 3.12, FastAPI, pure NumPy / Scikit-learn | Fast ML microservice for inundation & risk classification |
| **Real-Time Layer** | Socket.IO, WebSockets | Instant event broadcasts (new reports, alert updates) |
| **Security** | OWASP Headers, JWT Tokens, bcryptjs, Rate Limiting | Bank-grade web security and RBAC protection |

---

## 📁 Monorepo Directory Structure

```
flash-flood-system/
├── frontend/                     # React 18 + Vite + TypeScript Frontend
│   ├── src/
│   │   ├── components/          # Map, Alerts, Shelters, Admin, Weather components
│   │   ├── contexts/            # AuthContext, EmergencyContext, SocketContext
│   │   ├── pages/               # Multi-role portals (Citizen, Authority, Admin, Login)
│   │   └── services/            # Axios / Fetch API integrations
│   ├── index.html
│   └── package.json
├── backend/                      # Express + Node.js + TypeScript Backend API
│   ├── src/
│   │   ├── config/              # Environment & security header configuration
│   │   ├── controllers/         # Auth, Reports, Alerts, Shelters, Analytics logic
│   │   ├── middlewares/         # JWT Auth, RBAC, Multer upload, Rate Limiting, Zod
│   │   ├── routes/              # Express API routers
│   │   ├── schemas/             # Zod validation schemas
│   │   └── sockets/             # Socket.IO event handler
│   ├── prisma/
│   │   ├── schema.prisma        # Database entities (User, RiskZone, Alert, Shelter)
│   │   └── seed.ts              # Database seed script with Chennai sub-basins
│   ├── uploads/                 # Static storage for citizen report photos
│   └── package.json
├── ai-service/                   # Python FastAPI AI Microservice
│   ├── app/
│   │   ├── api/                 # FastAPI routes (/predict, /health)
│   │   ├── ml/                  # Feature pipeline, Classifier & Inundation Regressor
│   │   └── main.py              # Application entrypoint
│   ├── requirements.txt
│   └── test_ai_service.py       # Unit test suite for AI pipeline
├── data/                         # GeoJSON spatial polygon data (Chennai zones)
├── test_sih_demo.js              # Comprehensive SIH end-to-end integration test suite
├── test_stage13.js               # Stage 13 security & RBAC verification test suite
└── README.md                     # System documentation & setup guide
```

---

## 🔑 SIH Demonstration Credentials

For instant demonstration during jury evaluation, three pre-seeded role accounts are available:

| Role | Email | Password | Access Rights |
|---|---|---|---|
| **Admin** | `admin@sih.gov.in` | `admin123` | Full system overview, analytics, user management, global alerts |
| **Authority / NDRF** | `responder@ndrf.gov.in` | `password123` | Report verification, alert broadcast, shelter management |
| **Citizen** | `citizen@sih.gov.in` | `password123` | Submit field reports, view map, search nearby shelters |

*Note: The Login screen includes one-click quick-fill buttons for all three accounts.*

---

## 🚀 Quick Setup & Execution Guide

### Prerequisites
- **Node.js**: `v18.x` or `v20.x`
- **Python**: `v3.10` - `v3.12`
- **npm**: `v9.x`+

---

### Step 1: Environment Configuration
Create a `.env` file inside `backend/` (or copy from `.env.example`):
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=sih-2026-hydroguard-super-secret-jwt-key
DATABASE_URL=postgresql://user:password@localhost:5432/flood_monitoring
AI_SERVICE_URL=http://localhost:8000
CORS_ORIGIN=http://localhost:5173
```

---

### Step 2: Start the Python FastAPI AI Microservice
```powershell
cd ai-service
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000 --host 0.0.0.0
```
*Health Check*: Visit `http://localhost:8000/health` (Returns `{"status": "healthy"}`)

---

### Step 3: Start the Express Backend API Server
```powershell
cd backend
npm install
npx prisma generate
npx prisma push
npx prisma seed
npm run dev
```
*Health Check*: Visit `http://localhost:5000/health` (Returns `{"status": "healthy"}`)

---

### Step 4: Start the React Frontend Application
```powershell
cd frontend
npm install
npm run dev
```
*Application Access*: Open your browser to **`http://localhost:5173`**

---

## 🧪 Automated Testing & Verification Suites

Execute the comprehensive test suites to verify end-to-end functionality:

```powershell
# 1. AI Service Unit Tests
python ai-service/test_ai_service.py

# 2. Security, RBAC & API Hardening Audit
node test_stage13.js

# 3. Final SIH Demonstration Verification Suite
node test_sih_demo.js
```

Expected Output:
```
===============================================================
 HYDROGUARD AI - FINAL SIH DEMONSTRATION VERIFICATION SUITE 
===============================================================
[1/10] Microservices Health Status...              [PASS]
[2/10] Demo Credentials Matrix...                 [PASS]
[3/10] Weather & Telemetry Feed...                [PASS]
[4/10] Citizen Flood Report Submission...         [PASS]
[5/10] AI Model Prediction Pipeline...            [PASS]
[6/10] Spatial Risk-Zones & Polygons...           [PASS]
[7/10] Emergency Alert Lifecycle...               [PASS]
[8/10] Emergency Shelter Directory...             [PASS]
[9/10] Authority Report Triage Workflow...        [PASS]
[10/10] Admin Dashboard & Analytics APIs...       [PASS]

FINAL RESULT: 10/10 PASSED (100%)
🏆 SYSTEM IS 100% READY FOR SMART INDIA HACKATHON DEMONSTRATION 🏆
```

---

## 📡 Core API Summary Table

| Method | Endpoint | Access Level | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT token |
| `POST` | `/api/auth/register` | Public | Register new Citizen account |
| `GET` | `/api/weather` | Public | Fetch real-time weather & rainfall intensity |
| `POST` | `/api/flood-reports` | Authenticated | Submit new flood report with photo upload |
| `GET` | `/api/flood-reports` | Public | List active flood reports |
| `PATCH` | `/api/flood-reports/:id/status` | Authority / Admin | Verify, reject, or resolve report |
| `POST` | `/api/predict` | Public | ML prediction for inundation depth & risk level |
| `GET` | `/api/risk-zones` | Public | Fetch spatial risk zones & GeoJSON polygons |
| `GET` | `/api/alerts/active` | Public | Fetch active emergency broadcast warnings |
| `POST` | `/api/alerts` | Authority / Admin | Issue emergency siren warning/alert |
| `GET` | `/api/shelters` | Public | List emergency relief centers & capacity |
| `PATCH` | `/api/shelters/:id` | Authority / Admin | Update shelter occupancy & status |
| `GET` | `/api/admin/overview` | Admin | Get system top-level metrics summary |
| `GET` | `/api/admin/analytics` | Admin | Get historical trends & analytics datasets |

---

## 🛡️ Resilience & Fail-Safe Features

1. **Database Fallback**: If PostgreSQL cloud connectivity drops, the system seamlessly transitions to an in-memory data store with full seed data without throwing unhandled HTTP errors.
2. **AI Service Fallback**: If the FastAPI ML service is unreachable, the Node.js backend calculates flood risks using the Hydrologic Flash Flood Guidance Index (FFGI) heuristic formula (`source: "HEURISTIC_FFGI_FALLBACK"`).
3. **Weather Fallback**: Open-Meteo API requests fall back to realistic seeded meteorological data if rate limits are encountered.
4. **WebSocket Polling Fallback**: If WebSocket connections fail, the frontend automatically falls back to 15-second HTTP polling to keep map markers and alerts up to date.

---

## 📌 Disclaimer & Scientific Scope

*This system is constructed as a demonstration prototype for Smart India Hackathon 2026. Inundation prediction calculations are derived from combined hydraulic heuristics and synthetic machine learning models calibrated on regional Chennai elevation data. Official emergency directives must be corroborated with state disaster control rooms.*
