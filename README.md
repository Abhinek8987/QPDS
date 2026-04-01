<div align="center">

# 📄 QPDS — Question Paper Distribution System

<p align="center">
  <img src="https://img.shields.io/badge/Flask-2.3.3-000000?style=for-the-badge&logo=flask&logoColor=white" />
  <img src="https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/PostgreSQL-17-336791?style=for-the-badge&logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/JWT-Auth-F2F4F9?style=for-the-badge&logo=jsonwebtokens&logoColor=black" />
  <img src="https://img.shields.io/badge/TipTap-Rich_Editor-6C63FF?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white" />
</p>

A full-stack enterprise-grade Question Paper Distribution System with role-based access control, a multi-stage question approval workflow, rich text editing with LaTeX support, PDF generation, and bulk data management.

</div>

---

## 🏗️ Architecture

### High-Level Architecture

```mermaid
graph TD
A[React Frontend <br/> Vite + React 18] -->|REST API calls| B[Flask Backend <br/> Port 5000]
B --> C[JWT Auth Middleware <br/> Flask-JWT-Extended]
C --> D[Service Layer <br/> Routes & Business Logic]
D --> E[SQLAlchemy ORM <br/> PostgreSQL Database]
D --> F[PDF Generator <br/> ReportLab]
D --> G[Question Classifier <br/> spaCy + scikit-learn]
```

### Approval Workflow

```mermaid
sequenceDiagram
participant Faculty
participant Moderator
participant HOD
participant COE

Faculty->>Moderator: Submit Question
Moderator->>Moderator: Review (Approve/Reject with remarks)
Moderator-->>Faculty: Feedback + Lock question from editing
Moderator->>HOD: Approved questions forwarded
HOD->>HOD: Subject-level bulk approval/rejection
HOD-->>Faculty: Final lock applied
HOD->>COE: Fully approved question bank
COE->>COE: Generate PDF Question Paper
```

---

## ✨ Core Features

### 👑 Admin Portal
- Create, edit, suspend, delete users across all roles
- Bulk upload users via Excel (.xlsx) with validation
- Manage departments and subjects (add/edit/delete)
- Bulk upload departments and subjects via Excel
- Reset any user's password
- View full user profiles with photo

### 🏛️ HOD Dashboard
- Assign Faculty + Moderator to subjects (Subject Mapping)
- View all questions from their department
- Subject-level bulk approve/reject with remarks
- Questions locked after HOD approval — no further edits

### 🔍 Moderator Dashboard
- See only assigned subjects
- Review individual questions — approve or reject with mandatory remarks
- Auto-refresh every 30 seconds for new submissions
- Questions auto-lock from Faculty editing after review

### ✍️ Faculty Dashboard
- Write questions using a full Rich Text Editor (TipTap)
  - Bold, italic, underline, tables, ordered/unordered lists
  - LaTeX math formula support (MathJax)
  - Image upload and embedding
- Each question includes: marks, unit, semester, subject code, CO, KL, complexity
- Auto-classification of difficulty (Easy / Moderate / Hard)
- View moderator feedback and approval status in real time

### 📋 COE (Controller of Examinations)
- Generate final PDF question papers from approved questions
- Filter by semester, subject, department
- Download formatted exam-ready PDFs

### 🔐 Security & UX
- JWT-based stateless authentication (24hr expiry)
- BCrypt password hashing
- First-login forced password change
- Dark mode toggle with persistent preference
- Site lock — blocks right-click, F12, and screenshot attempts
- Soft delete for users (questions remain in system)
- Profile photo upload

---

## 🖼️ Project Structure

```
QPDS/
├── backend/                        # Flask application
│   ├── app.py                      # Main app, models, all API routes
│   ├── requirements.txt            # Python dependencies
│   ├── seed_data.py                # Sample questions seeder
│   ├── seed_rbac_data.py           # Users & roles seeder
│   ├── migrate_db.py               # DB migration script
│   ├── migrate_departments_subjects.py
│   ├── generated_papers/           # Generated PDF output
│   ├── static/images/              # Profile photo uploads
│   └── utils/
│       ├── classifier.py           # Auto difficulty classifier
│       └── pdf_generator.py        # PDF generation logic
├── frontend/                       # React + Vite application
│   └── src/
│       ├── components/             # All UI components
│       │   ├── AdminDashboard.jsx
│       │   ├── HODDashboard.jsx
│       │   ├── ModeratorDashboard.jsx
│       │   ├── FacultyDashboard.jsx
│       │   ├── SubjectMapping.jsx
│       │   ├── DepartmentSubjectManagement.jsx
│       │   ├── RichTextEditor.jsx
│       │   ├── BulkUserUploadModal.jsx
│       │   ├── BulkDeptSubjectUploadModal.jsx
│       │   ├── DarkModeToggle.jsx
│       │   └── SiteLockToggle.jsx
│       ├── services/
│       │   └── api.js              # Axios API service layer
│       ├── App.jsx                 # Routes & layout
│       └── darkMode.css            # Dark mode styles
├── POSTGRESQL_MIGRATION.sql        # Database setup SQL
├── Logo.png
├── setup.bat                       # Windows full setup script
├── start-backend.bat               # Start backend only
└── start-frontend.bat              # Start frontend only
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 4, React Router 6, Axios |
| Rich Editor | TipTap 2 (tables, images, formatting, LaTeX) |
| Math Rendering | MathJax 3 |
| Backend | Flask 2.3, Flask-SQLAlchemy, Flask-JWT-Extended |
| Auth | JWT (24hr), BCrypt password hashing |
| Database | PostgreSQL 17 |
| PDF Generation | ReportLab 4 |
| AI Classifier | spaCy 3.7, scikit-learn 1.3 |
| Bulk Upload | pandas 2.1, openpyxl 3.1 |

---

## 🚀 Running Locally — Step by Step

### Prerequisites

Make sure you have these installed:
- [Python 3.10+](https://www.python.org/downloads/)
- [Node.js 18+](https://nodejs.org/)
- [PostgreSQL 17](https://www.postgresql.org/download/)
- Git

---

### Step 1 — Clone the Repository

```bash
git clone https://github.com/Abhinek8987/QPDS.git
cd QPDS
```

---

### Step 2 — Setup PostgreSQL Database

This project uses PostgreSQL. The repo includes `POSTGRESQL_MIGRATION.sql` which creates all tables, indexes, sample departments, subjects, and default login users automatically.

#### Option A — Using pgAdmin (Recommended for beginners)

1. Open **pgAdmin 4**
2. Right-click **Databases** → **Create** → **Database...**
3. Set the name to exactly: `Collect_Question_Paper_Project`
4. Owner: `postgres` → Click **Save**
5. Right-click the new database → **Query Tool**
6. Click the folder icon → open `POSTGRESQL_MIGRATION.sql` from the cloned repo
7. Press **F5** to run — all tables and sample data will be created

#### Option B — Using psql (Command Line)

```bash
# Step 1: Create the database
psql -U postgres -c "CREATE DATABASE \"Collect_Question_Paper_Project\";"

# Step 2: Run the migration SQL (creates all tables + inserts sample data)
psql -U postgres -d Collect_Question_Paper_Project -f POSTGRESQL_MIGRATION.sql
```

> **What the SQL file does:**
> - Creates all 5 tables: `user`, `departments`, `subjects`, `subject_mappings`, `question`
> - Creates all indexes and foreign keys
> - Inserts sample departments (CSE, ISE, ECE, ME, MBA)
> - Inserts sample subjects
> - Inserts 4 default users (Admin, HOD, Faculty, Moderator) — all with password `admin123`
> - Creates a sample subject mapping so Faculty can immediately submit questions

#### Update the DB password if needed

The app connects using: `postgresql://postgres:1234@localhost:5432/Collect_Question_Paper_Project`

If your PostgreSQL password is **not** `1234`, open `backend/app.py` and update line 14:

```python
app.config['SQLALCHEMY_DATABASE_URI'] = 'postgresql://postgres:YOUR_PASSWORD@localhost:5432/Collect_Question_Paper_Project'
```

#### Install the PostgreSQL Python driver

```bash
pip install psycopg2-binary
```

---

### Step 3 — Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

Download the spaCy language model (required for question classifier):

```bash
python -m spacy download en_core_web_sm
```

Start the backend server:

```bash
python app.py
```

> Backend runs at `http://localhost:5000`

---

### Step 4 — Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

> Frontend runs at `http://localhost:5173`

---

### Step 5 — Login

Open your browser and go to `http://localhost:5173`

Use these default credentials:

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| HOD | `hod_cse` | `admin123` |
| Moderator | `mod_cse` | `admin123` |
| Faculty | `faculty_cse` | `admin123` |

> All accounts use password `admin123` after running the SQL migration.
> The Admin can create additional users from the dashboard with any password you choose.

---

## 🗄️ Database Notes

- The app uses **PostgreSQL** — not SQLite.
- The table for users is named `user` (quoted as `"user"` in raw SQL because it's a reserved word in PostgreSQL).
- To inspect data directly via psql:

```bash
psql -U postgres -d Collect_Question_Paper_Project
```

```sql
-- List all tables
\dt

-- View all users
SELECT id, name, username, role, department FROM "user";

-- View departments
SELECT * FROM departments;

-- Exit
\q
```

---

## 👥 Role Guide

| Role | What They Do |
|------|-------------|
| **Admin** | Manages all users, departments, subjects. Bulk upload via Excel. |
| **HOD** | Assigns faculty/moderator to subjects. Approves/rejects at subject level. |
| **Moderator** | Reviews individual questions. Approves or rejects with feedback. |
| **Faculty** | Writes and submits questions using the rich text editor. |
| **COE** | Generates final PDF question papers from approved questions. |

---

## 🔄 Question Lifecycle

```
Faculty submits question
        ↓
Moderator reviews → Approve / Reject (with remarks)
        ↓ (if approved)
HOD reviews subject → Bulk Approve / Reject
        ↓ (if approved)
Question locked — no further edits
        ↓
COE generates PDF question paper
```

---

*Built with a focus on structured academic workflows, clean role separation, and enterprise-grade security.*
