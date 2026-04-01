-- =====================================================
-- POSTGRESQL MIGRATION SCRIPT
-- Question Paper Generator - SQLite to PostgreSQL
-- =====================================================
-- Database: Collect_Question_Paper_Project
-- User: postgres / Password: 1234
-- Host: localhost:5432
-- =====================================================
-- EXACT COLUMN-FOR-COLUMN MIGRATION FROM SQLITE
-- All table names, column names, and constraints preserved
-- =====================================================

-- =====================================================
-- STEP 1: CREATE DATABASE FIRST (DO THIS MANUALLY)
-- =====================================================
-- In pgAdmin4:
-- 1. Right-click "Databases" → "Create" → "Database..."
-- 2. Database name: Collect_Question_Paper_Project
-- 3. Owner: postgres
-- 4. Click "Save"
--
-- DO NOT run CREATE DATABASE in Query Tool - it will fail!
-- =====================================================

-- =====================================================
-- STEP 2: RUN THIS SCRIPT
-- =====================================================
-- After creating the database:
-- 1. Right-click "Collect_Question_Paper_Project" database
-- 2. Select "Query Tool"
-- 3. Copy/paste everything BELOW this line
-- 4. Press F5 to execute
-- =====================================================

-- =====================================================
-- TABLE: user
-- Exact columns from SQLite schema
-- =====================================================
CREATE TABLE "user" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(128) NOT NULL,
    role VARCHAR(20) NOT NULL,
    department VARCHAR(100),
    contact_no VARCHAR(20),
    address TEXT,
    profile_photo VARCHAR(200),
    is_first_login BOOLEAN,
    is_suspended BOOLEAN,
    is_deleted BOOLEAN,
    deleted_at TIMESTAMP,
    created_at TIMESTAMP
);

CREATE INDEX idx_user_username ON "user"(username);
CREATE INDEX idx_user_role ON "user"(role);
CREATE INDEX idx_user_department ON "user"(department);

-- =====================================================
-- TABLE: departments
-- Exact columns from SQLite schema
-- =====================================================
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(10) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_departments_code ON departments(code);

-- =====================================================
-- TABLE: subjects
-- Exact columns from SQLite schema
-- =====================================================
CREATE TABLE subjects (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL,
    semester VARCHAR(10) NOT NULL,
    subject_code VARCHAR(20) NOT NULL UNIQUE,
    subject_name VARCHAR(200) NOT NULL,
    credits INTEGER DEFAULT 4,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE ON UPDATE NO ACTION
);

CREATE INDEX idx_subjects_code ON subjects(subject_code);
CREATE INDEX idx_subjects_dept_sem ON subjects(department_id, semester);

-- =====================================================
-- TABLE: subject_mappings
-- Exact columns from SQLite schema including hod_id
-- =====================================================
CREATE TABLE subject_mappings (
    id SERIAL PRIMARY KEY,
    semester VARCHAR(10) NOT NULL,
    subject_code VARCHAR(20) NOT NULL,
    subject_name VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    faculty_id INTEGER NOT NULL,
    moderator_id INTEGER NOT NULL,
    hod_id INTEGER,
    created_at TIMESTAMP,
    created_by INTEGER NOT NULL,
    FOREIGN KEY (faculty_id) REFERENCES "user"(id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    FOREIGN KEY (moderator_id) REFERENCES "user"(id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    FOREIGN KEY (hod_id) REFERENCES "user"(id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    FOREIGN KEY (created_by) REFERENCES "user"(id) ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE INDEX idx_subject_mappings_faculty ON subject_mappings(faculty_id);
CREATE INDEX idx_subject_mappings_moderator ON subject_mappings(moderator_id);
CREATE INDEX idx_subject_mappings_hod ON subject_mappings(hod_id);

-- =====================================================
-- TABLE: question
-- Exact columns from SQLite schema - ALL 26 columns
-- =====================================================
CREATE TABLE question (
    id SERIAL PRIMARY KEY,
    question_text TEXT NOT NULL,
    marks INTEGER NOT NULL,
    unit VARCHAR(100),
    semester VARCHAR(10),
    subject_code VARCHAR(20),
    subject_name VARCHAR(200),
    co INTEGER,
    kl INTEGER,
    complexity VARCHAR(20),
    difficulty VARCHAR(20),
    image_path VARCHAR(200),
    mapped_subject_id INTEGER,
    status VARCHAR(20),
    moderator_status VARCHAR(20),
    moderator_remarks TEXT,
    hod_status VARCHAR(20),
    hod_remarks TEXT,
    final_status VARCHAR(20),
    remarks TEXT,
    faculty_id INTEGER NOT NULL,
    moderator_id INTEGER,
    hod_id INTEGER,
    locked_by_moderator BOOLEAN,
    locked_by_hod BOOLEAN,
    created_at TIMESTAMP,
    updated_at TIMESTAMP,
    FOREIGN KEY (faculty_id) REFERENCES "user"(id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    FOREIGN KEY (moderator_id) REFERENCES "user"(id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    FOREIGN KEY (hod_id) REFERENCES "user"(id) ON DELETE NO ACTION ON UPDATE NO ACTION,
    FOREIGN KEY (mapped_subject_id) REFERENCES subject_mappings(id) ON DELETE NO ACTION ON UPDATE NO ACTION
);

CREATE INDEX idx_question_faculty ON question(faculty_id);
CREATE INDEX idx_question_moderator ON question(moderator_id);
CREATE INDEX idx_question_hod ON question(hod_id);
CREATE INDEX idx_question_status ON question(status);
CREATE INDEX idx_question_mapped_subject ON question(mapped_subject_id);

-- =====================================================
-- SAMPLE DATA - Test Users
-- =====================================================
-- Password for all test users: admin123
-- Hashing algorithm: bcrypt with 12 rounds
-- Hash: $2b$12$Q6/OeGHNB8DM6Tei6RLgNuGEvWF4hUqPS4fbWmMMwC2VoAYilvyde

INSERT INTO "user" (name, username, password_hash, role, department, is_first_login, is_suspended, is_deleted, created_at) VALUES
('System Administrator', 'admin', '$2b$12$Q6/OeGHNB8DM6Tei6RLgNuGEvWF4hUqPS4fbWmMMwC2VoAYilvyde', 'Admin', 'Administration', FALSE, FALSE, FALSE, CURRENT_TIMESTAMP),
('Dr. Rajesh Kumar', 'hod_cse', '$2b$12$Q6/OeGHNB8DM6Tei6RLgNuGEvWF4hUqPS4fbWmMMwC2VoAYilvyde', 'HOD', 'Computer Science & Engineering', FALSE, FALSE, FALSE, CURRENT_TIMESTAMP),
('Prof. Anita Sharma', 'faculty_cse', '$2b$12$Q6/OeGHNB8DM6Tei6RLgNuGEvWF4hUqPS4fbWmMMwC2VoAYilvyde', 'Faculty', 'Computer Science & Engineering', FALSE, FALSE, FALSE, CURRENT_TIMESTAMP),
('Dr. Suresh Patel', 'mod_cse', '$2b$12$Q6/OeGHNB8DM6Tei6RLgNuGEvWF4hUqPS4fbWmMMwC2VoAYilvyde', 'Moderator', 'Computer Science & Engineering', FALSE, FALSE, FALSE, CURRENT_TIMESTAMP);

-- =====================================================
-- SAMPLE DATA - Departments
-- =====================================================
INSERT INTO departments (name, code, description, is_active) VALUES
('Computer Science & Engineering', 'CSE', 'Computer Science and Engineering Department', TRUE),
('Information Science & Engineering', 'ISE', 'Information Science and Engineering Department', TRUE),
('Electronics & Communication Engineering', 'ECE', 'Electronics and Communication Engineering Department', TRUE),
('Mechanical Engineering', 'ME', 'Mechanical Engineering Department', TRUE),
('Master of Business Administration', 'MBA', 'Business Administration Department', TRUE);

-- =====================================================
-- SAMPLE DATA - Subjects
-- =====================================================
INSERT INTO subjects (department_id, semester, subject_code, subject_name, credits, is_active) VALUES
(1, 'I', 'CS101', 'Programming in C', 4, TRUE),
(1, 'I', 'CS102', 'Digital Logic Design', 4, TRUE),
(1, 'II', 'CS201', 'Data Structures', 4, TRUE),
(2, 'I', 'IS101', 'Introduction to Computing', 4, TRUE),
(3, 'I', 'EC101', 'Basic Electronics', 4, TRUE),
(4, 'I', 'ME101', 'Engineering Mechanics', 4, TRUE);

-- =====================================================
-- SAMPLE DATA - Subject Mappings
-- =====================================================
-- Maps: CS101 → Faculty: faculty_cse (id=3), Moderator: mod_cse (id=4), HOD: hod_cse (id=2), Created by: hod_cse (id=2)
INSERT INTO subject_mappings (semester, subject_code, subject_name, department, faculty_id, moderator_id, hod_id, created_at, created_by) VALUES
('I', 'CS101', 'Programming in C', 'Computer Science & Engineering', 3, 4, 2, CURRENT_TIMESTAMP, 2);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Run these queries to verify migration success:

-- 1. Check all tables exist
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;

-- 2. Verify user count and admin login
-- SELECT COUNT(*) FROM "user";
-- SELECT * FROM "user" WHERE username='admin';

-- 3. Check departments
-- SELECT COUNT(*) FROM departments;
-- SELECT name, code FROM departments ORDER BY name;

-- 4. Check subjects
-- SELECT COUNT(*) FROM subjects;
-- SELECT s.subject_code, s.subject_name, d.code as dept_code FROM subjects s JOIN departments d ON s.department_id = d.id ORDER BY s.subject_code;

-- 5. Check subject mappings with HOD
-- SELECT COUNT(*) FROM subject_mappings;
-- SELECT sm.*, u1.name as faculty_name, u2.name as moderator_name, u3.name as hod_name 
-- FROM subject_mappings sm 
-- LEFT JOIN "user" u1 ON sm.faculty_id = u1.id 
-- LEFT JOIN "user" u2 ON sm.moderator_id = u2.id 
-- LEFT JOIN "user" u3 ON sm.hod_id = u3.id;

-- 6. Check question table structure (all 26 columns)
-- SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_name = 'question' ORDER BY ordinal_position;

-- 7. Verify foreign keys
-- SELECT tc.table_name, kcu.column_name, ccu.table_name AS foreign_table_name, ccu.column_name AS foreign_column_name 
-- FROM information_schema.table_constraints AS tc 
-- JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name 
-- JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name 
-- WHERE tc.constraint_type = 'FOREIGN KEY' ORDER BY tc.table_name;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
-- Next steps:
-- 1. Install PostgreSQL driver: pip install psycopg2-binary
-- 2. Update Flask connection string in backend/app.py:
--    SQLALCHEMY_DATABASE_URI = 'postgresql://postgres:1234@localhost:5432/Collect_Question_Paper_Project'
-- 3. Restart Flask backend: python backend/app.py
-- 4. Test login with: username=admin, password=admin123
-- =====================================================
