#!/usr/bin/env python3
"""
Database migration script to add missing columns to existing database
"""

import sqlite3
import os

def migrate_database():
    db_path = 'instance/questions.db'
    
    if not os.path.exists(db_path):
        print("Database doesn't exist. Will be created fresh.")
        return
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Check if semester column exists
        cursor.execute("PRAGMA table_info(question)")
        columns = [column[1] for column in cursor.fetchall()]
        
        print(f"Existing columns: {columns}")
        
        # Add missing columns if they don't exist
        missing_columns = []
        
        if 'semester' not in columns:
            missing_columns.append(('semester', 'VARCHAR(10)'))
        if 'subject_code' not in columns:
            missing_columns.append(('subject_code', 'VARCHAR(20)'))
        if 'co' not in columns:
            missing_columns.append(('co', 'INTEGER'))
        if 'kl' not in columns:
            missing_columns.append(('kl', 'INTEGER'))
        if 'complexity' not in columns:
            missing_columns.append(('complexity', 'VARCHAR(20)'))
        if 'difficulty' not in columns:
            missing_columns.append(('difficulty', 'VARCHAR(20)'))
        if 'image_path' not in columns:
            missing_columns.append(('image_path', 'VARCHAR(200)'))
        if 'moderator_status' not in columns:
            missing_columns.append(('moderator_status', 'VARCHAR(20) DEFAULT "pending"'))
        if 'moderator_remarks' not in columns:
            missing_columns.append(('moderator_remarks', 'TEXT'))
        if 'hod_status' not in columns:
            missing_columns.append(('hod_status', 'VARCHAR(20) DEFAULT "pending"'))
        if 'final_status' not in columns:
            missing_columns.append(('final_status', 'VARCHAR(20) DEFAULT "pending"'))
        if 'moderator_id' not in columns:
            missing_columns.append(('moderator_id', 'INTEGER'))
        if 'hod_id' not in columns:
            missing_columns.append(('hod_id', 'INTEGER'))
        if 'updated_at' not in columns:
            missing_columns.append(('updated_at', 'DATETIME'))
        
        # Add missing columns
        for column_name, column_type in missing_columns:
            try:
                cursor.execute(f"ALTER TABLE question ADD COLUMN {column_name} {column_type}")
                print(f"Added column: {column_name}")
            except sqlite3.OperationalError as e:
                print(f"Column {column_name} might already exist: {e}")
        
        conn.commit()
        print("Database migration completed successfully!")
        
    except Exception as e:
        print(f"Migration error: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == '__main__':
    migrate_database()