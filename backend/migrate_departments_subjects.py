#!/usr/bin/env python3
"""
Database Migration Script: Add Departments and Subjects Tables
Creates new tables and migrates existing hardcoded data
"""

import sqlite3
import os
from datetime import datetime

def migrate_database():
    """Create departments and subjects tables and migrate existing data"""
    
    # Try multiple paths (Flask uses instance folder by default)
    possible_paths = [
        'questions.db',
        'backend/questions.db',
        'backend/instance/questions.db',
        'instance/questions.db'
    ]
    
    db_path = None
    for path in possible_paths:
        if os.path.exists(path):
            db_path = path
            break
    
    if not db_path:
        print(f"❌ Database file 'questions.db' not found!")
        print("   Tried paths:")
        for path in possible_paths:
            print(f"   - {path}")
        print("\n   Please run the backend server first to create the database.")
        return False
    
    print(f"📁 Using database: {db_path}\n")
    
    print("=" * 70)
    print("DATABASE MIGRATION: Departments & Subjects")
    print("=" * 70)
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Step 1: Create departments table
        print("\n1️⃣  Creating 'departments' table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS departments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR(100) NOT NULL UNIQUE,
                code VARCHAR(10) NOT NULL UNIQUE,
                description TEXT,
                is_active BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        print("   ✅ 'departments' table created")
        
        # Step 2: Create subjects table
        print("\n2️⃣  Creating 'subjects' table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS subjects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                department_id INTEGER NOT NULL,
                semester VARCHAR(10) NOT NULL,
                subject_code VARCHAR(20) NOT NULL UNIQUE,
                subject_name VARCHAR(200) NOT NULL,
                credits INTEGER DEFAULT 4,
                is_active BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
            )
        """)
        print("   ✅ 'subjects' table created")
        
        # Step 3: Create indexes
        print("\n3️⃣  Creating indexes for performance...")
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_subjects_dept_sem 
            ON subjects(department_id, semester)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_subjects_code 
            ON subjects(subject_code)
        """)
        cursor.execute("""
            CREATE INDEX IF NOT EXISTS idx_departments_code 
            ON departments(code)
        """)
        print("   ✅ Indexes created")
        
        # Step 4: Insert default departments
        print("\n4️⃣  Inserting default departments...")
        
        default_departments = [
            ('Computer Science & Engineering', 'CSE', 'Computer Science and Engineering Department'),
            ('Information Science & Engineering', 'ISE', 'Information Science and Engineering Department'),
            ('CSE – Data Science (CSE-DS)', 'CSE-DS', 'Data Science Specialization'),
            ('CSE – Cyber Security (CSE-CY)', 'CSE-CY', 'Cyber Security Specialization'),
            ('CSE – Artificial Intelligence (CSE-AI)', 'CSE-AI', 'Artificial Intelligence Specialization'),
            ('Electronics & Communication Engineering', 'ECE', 'Electronics and Communication Engineering Department'),
            ('Mechanical Engineering', 'ME', 'Mechanical Engineering Department'),
            ('Civil Engineering', 'CE', 'Civil Engineering Department'),
            ('Electrical & Electronics Engineering', 'EEE', 'Electrical and Electronics Engineering Department'),
            ('Master of Business Administration', 'MBA', 'MBA Program'),
            ('Master of Computer Applications', 'MCA', 'MCA Program'),
        ]
        
        dept_count = 0
        for name, code, desc in default_departments:
            try:
                cursor.execute("""
                    INSERT INTO departments (name, code, description)
                    VALUES (?, ?, ?)
                """, (name, code, desc))
                dept_count += 1
                print(f"   ✅ {code}: {name}")
            except sqlite3.IntegrityError:
                print(f"   ⚠️  {code}: Already exists, skipping")
        
        print(f"\n   📊 Inserted {dept_count} new departments")
        
        # Step 5: Insert sample subjects for each department
        print("\n5️⃣  Inserting sample subjects...")
        
        # Get department IDs
        cursor.execute("SELECT id, code FROM departments")
        dept_map = {code: id for id, code in cursor.fetchall()}
        
        sample_subjects = [
            # Computer Science & Engineering
            (dept_map.get('CSE'), 'I', 'CS101', 'Programming in C', 4),
            (dept_map.get('CSE'), 'III', 'CS301', 'Data Structures', 4),
            (dept_map.get('CSE'), 'III', 'CS302', 'Operating Systems', 4),
            (dept_map.get('CSE'), 'III', 'CS303', 'Database Management Systems', 4),
            (dept_map.get('CSE'), 'V', 'CS501', 'Software Engineering', 4),
            (dept_map.get('CSE'), 'V', 'CS502', 'Computer Networks', 4),
            
            # Information Science & Engineering
            (dept_map.get('ISE'), 'III', 'IS301', 'Data Structures', 4),
            (dept_map.get('ISE'), 'III', 'IS302', 'Operating Systems', 4),
            (dept_map.get('ISE'), 'V', 'IS501', 'Software Engineering', 4),
            (dept_map.get('ISE'), 'V', 'IS502', 'Web Technologies', 4),
            
            # ECE
            (dept_map.get('ECE'), 'III', 'EC301', 'Analog Electronics', 4),
            (dept_map.get('ECE'), 'III', 'EC302', 'Digital Electronics', 4),
            (dept_map.get('ECE'), 'V', 'EC501', 'Digital Signal Processing', 4),
            
            # Mechanical
            (dept_map.get('ME'), 'III', 'ME301', 'Machine Design', 4),
            (dept_map.get('ME'), 'III', 'ME302', 'Heat Transfer', 4),
            (dept_map.get('ME'), 'V', 'ME501', 'Automobile Engineering', 4),
            
            # MBA
            (dept_map.get('MBA'), 'I', 'MB101', 'Management Principles', 4),
            (dept_map.get('MBA'), 'II', 'MB201', 'Financial Management', 4),
            
            # MCA
            (dept_map.get('MCA'), 'I', 'MCA101', 'Programming Fundamentals', 4),
            (dept_map.get('MCA'), 'II', 'MCA201', 'Data Structures', 4),
        ]
        
        subject_count = 0
        for dept_id, sem, code, name, credits in sample_subjects:
            if dept_id:  # Only insert if department exists
                try:
                    cursor.execute("""
                        INSERT INTO subjects (department_id, semester, subject_code, subject_name, credits)
                        VALUES (?, ?, ?, ?, ?)
                    """, (dept_id, sem, code, name, credits))
                    subject_count += 1
                    print(f"   ✅ {code}: {name} (Sem {sem})")
                except sqlite3.IntegrityError:
                    print(f"   ⚠️  {code}: Already exists, skipping")
        
        print(f"\n   📊 Inserted {subject_count} sample subjects")
        
        # Commit all changes
        conn.commit()
        
        # Step 6: Verify migration
        print("\n6️⃣  Verifying migration...")
        
        cursor.execute("SELECT COUNT(*) FROM departments")
        dept_total = cursor.fetchone()[0]
        print(f"   ✅ Total departments: {dept_total}")
        
        cursor.execute("SELECT COUNT(*) FROM subjects")
        subj_total = cursor.fetchone()[0]
        print(f"   ✅ Total subjects: {subj_total}")
        
        print("\n" + "=" * 70)
        print("✅ MIGRATION COMPLETED SUCCESSFULLY!")
        print("=" * 70)
        print("\nNext steps:")
        print("1. Restart the backend server")
        print("2. Login as Admin")
        print("3. Go to 'Department & Subject Management' tab")
        print("4. Start managing departments and subjects!")
        print("\n" + "=" * 70)
        
        return True
        
    except Exception as e:
        conn.rollback()
        print(f"\n❌ Migration failed: {str(e)}")
        return False
        
    finally:
        conn.close()

if __name__ == '__main__':
    success = migrate_database()
    exit(0 if success else 1)
