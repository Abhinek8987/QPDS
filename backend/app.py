from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, jwt_required, create_access_token, get_jwt_identity, get_jwt
from flask_bcrypt import Bcrypt
from datetime import datetime, timedelta
import os
import json
from functools import wraps
from utils.classifier import QuestionClassifier
from utils.pdf_generator import PDFGenerator

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'postgresql://postgres:1234@localhost:5432/Collect_Question_Paper_Project'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'static/images'
app.config['JWT_SECRET_KEY'] = 'your-secret-key-change-in-production'
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)

# Ensure upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

db = SQLAlchemy(app)
jwt = JWTManager(app)
bcrypt = Bcrypt(app)
CORS(app, origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:3000"], supports_credentials=True)

# Initialize classifier and PDF generator
classifier = QuestionClassifier()
pdf_generator = PDFGenerator()

# Database Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # Admin, Moderator, HOD, COE, Faculty
    department = db.Column(db.String(100))
    contact_no = db.Column(db.String(20))
    address = db.Column(db.Text)
    profile_photo = db.Column(db.String(200))  # Path to profile photo
    is_first_login = db.Column(db.Boolean, default=True)
    is_suspended = db.Column(db.Boolean, default=False)
    is_deleted = db.Column(db.Boolean, default=False)  # Soft delete flag
    deleted_at = db.Column(db.DateTime)  # Deletion timestamp
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')
    
    def check_password(self, password):
        return bcrypt.check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'username': self.username,
            'role': self.role,
            'department': self.department,
            'contact_no': self.contact_no,
            'address': self.address,
            'profile_photo': self.profile_photo,
            'is_first_login': self.is_first_login,
            'is_suspended': self.is_suspended,
            'is_deleted': self.is_deleted,
            'deleted_at': self.deleted_at.isoformat() if self.deleted_at else None,
            'created_at': self.created_at.isoformat()
        }

# Subject-Faculty-Moderator Mapping Model
class SubjectMapping(db.Model):
    __tablename__ = 'subject_mappings'
    
    id = db.Column(db.Integer, primary_key=True)
    semester = db.Column(db.String(10), nullable=False)
    subject_code = db.Column(db.String(20), nullable=False)
    subject_name = db.Column(db.String(100), nullable=False)
    department = db.Column(db.String(100), nullable=False)
    faculty_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    moderator_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    hod_id = db.Column(db.Integer, db.ForeignKey('user.id'))  # HOD who manages this mapping
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    created_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)  # HOD who created mapping
    
    # Relationships
    faculty = db.relationship('User', foreign_keys=[faculty_id], backref='faculty_mappings')
    moderator = db.relationship('User', foreign_keys=[moderator_id], backref='moderator_mappings')
    hod = db.relationship('User', foreign_keys=[hod_id], backref='hod_mappings')
    creator = db.relationship('User', foreign_keys=[created_by], backref='created_mappings')
    
    def to_dict(self):
        return {
            'id': self.id,
            'semester': self.semester,
            'subject_code': self.subject_code,
            'subject_name': self.subject_name,
            'department': self.department,
            'faculty_id': self.faculty_id,
            'faculty_name': self.faculty.name if self.faculty else None,
            'faculty': {
                'id': self.faculty.id,
                'name': self.faculty.name,
                'department': self.faculty.department
            } if self.faculty else None,
            'moderator_id': self.moderator_id,
            'moderator_name': self.moderator.name if self.moderator else None,
            'moderator': {
                'id': self.moderator.id,
                'name': self.moderator.name,
                'department': self.moderator.department
            } if self.moderator else None,
            'hod_id': self.hod_id,
            'hod_name': self.hod.name if self.hod else None,
            'hod': {
                'id': self.hod.id,
                'name': self.hod.name,
                'department': self.hod.department
            } if self.hod else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'created_by': self.created_by
        }

# Department Model
class Department(db.Model):
    __tablename__ = 'departments'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    code = db.Column(db.String(10), nullable=False, unique=True)
    description = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    subjects = db.relationship('Subject', backref='department', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'code': self.code,
            'description': self.description,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
            'subject_count': len(self.subjects) if self.subjects else 0
        }

# Subject Model
class Subject(db.Model):
    __tablename__ = 'subjects'
    __table_args__ = (
        db.UniqueConstraint('department_id', 'subject_code', name='subjects_dept_code_unique'),
    )
    
    id = db.Column(db.Integer, primary_key=True)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id'), nullable=False)
    semester = db.Column(db.String(10), nullable=False)
    subject_code = db.Column(db.String(20), nullable=False)
    subject_name = db.Column(db.String(200), nullable=False)
    credits = db.Column(db.Integer, default=4)
    description = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'department_id': self.department_id,
            'department_name': self.department.name if self.department else None,
            'department_code': self.department.code if self.department else None,
            'semester': self.semester,
            'subject_code': self.subject_code,
            'subject_name': self.subject_name,
            'credits': self.credits,
            'description': self.description,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class Question(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    question_text = db.Column(db.Text, nullable=False)
    marks = db.Column(db.Integer, nullable=False)
    unit = db.Column(db.String(100))
    semester = db.Column(db.String(10))
    subject_code = db.Column(db.String(20))
    subject_name = db.Column(db.String(200))
    co = db.Column(db.Integer)  # Course Outcome (1-5)
    kl = db.Column(db.Integer)  # Knowledge Level (1-5)
    complexity = db.Column(db.String(20))  # Easy, Moderate, Hard
    difficulty = db.Column(db.String(20))  # Auto-classified
    image_path = db.Column(db.String(200))
    
    # Mapping relationship
    mapped_subject_id = db.Column(db.Integer, db.ForeignKey('subject_mappings.id'))
    
    # Status tracking
    status = db.Column(db.String(20), default='pending')  # pending, approved, rejected, locked
    moderator_status = db.Column(db.String(20), default='pending')  # pending, approved, rejected
    moderator_remarks = db.Column(db.Text)
    hod_status = db.Column(db.String(20), default='pending')
    hod_remarks = db.Column(db.Text)
    final_status = db.Column(db.String(20), default='pending')
    remarks = db.Column(db.Text)  # General remarks
    
    # User relationships
    faculty_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    moderator_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    hod_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    
    # Locking fields
    locked_by_moderator = db.Column(db.Boolean, default=False)
    locked_by_hod = db.Column(db.Boolean, default=False)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    faculty = db.relationship('User', foreign_keys=[faculty_id], backref='questions')
    moderator = db.relationship('User', foreign_keys=[moderator_id])
    hod = db.relationship('User', foreign_keys=[hod_id])
    subject_mapping = db.relationship('SubjectMapping', foreign_keys=[mapped_subject_id], backref='questions')

    def to_dict(self):
        return {
            'id': self.id,
            'question_text': self.question_text,
            'marks': self.marks,
            'unit': self.unit,
            'semester': self.semester,
            'subject_code': self.subject_code,
            'subject_name': self.subject_name,
            'co': self.co,
            'kl': self.kl,
            'complexity': self.complexity,
            'difficulty': self.difficulty,
            'image_path': self.image_path,
            'mapped_subject_id': self.mapped_subject_id,
            'status': self.status,
            'moderator_status': self.moderator_status,
            'moderator_remarks': self.moderator_remarks,
            'hod_status': self.hod_status,
            'hod_remarks': self.hod_remarks,
            'final_status': self.final_status,
            'remarks': self.remarks,
            'faculty_id': self.faculty_id,
            'moderator_id': self.moderator_id,
            'hod_id': self.hod_id,
            'locked_by_moderator': self.locked_by_moderator,
            'locked_by_hod': self.locked_by_hod,
            'faculty_name': f"{self.faculty.name} (Inactive)" if self.faculty and self.faculty.is_deleted else (self.faculty.name if self.faculty else None),
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

# Role-based access decorator
def role_required(allowed_roles):
    def decorator(f):
        @wraps(f)
        @jwt_required()
        def decorated_function(*args, **kwargs):
            try:
                current_user_id = get_jwt_identity()
                user = User.query.get(int(current_user_id))
                
                if not user or user.role not in allowed_roles:
                    return jsonify({'message': 'Access denied'}), 403
                
                return f(*args, **kwargs)
            except Exception as e:
                return jsonify({'message': 'Authentication error', 'error': str(e)}), 422
        return decorated_function
    return decorator

# Authentication Routes
@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'message': 'Username and password required'}), 400
    
    user = User.query.filter_by(username=username).first()
    
    if user and user.check_password(password):
        # Check if user is suspended
        if user.is_suspended:
            return jsonify({'message': 'Account suspended. Please contact administrator.'}), 403
        
        access_token = create_access_token(identity=str(user.id))
        return jsonify({
            'access_token': access_token,
            'user': user.to_dict()
        })
    
    return jsonify({'message': 'Invalid credentials'}), 401

@app.route('/api/auth/profile', methods=['GET'])
@jwt_required()
def get_profile():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    return jsonify(user.to_dict())

@app.route('/api/auth/update-profile', methods=['PUT'])
@jwt_required()
def update_profile():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    data = request.json
    
    if 'name' in data:
        user.name = data['name']
    if 'contact_no' in data:
        user.contact_no = data['contact_no']
    if 'address' in data:
        user.address = data['address']
    if 'is_first_login' in data:
        user.is_first_login = data['is_first_login']
    
    # Admin can update their own username
    if 'username' in data and user.role == 'Admin':
        # Check if username already exists (excluding current user)
        existing_user = User.query.filter(User.username == data['username'], User.id != user.id).first()
        if existing_user:
            return jsonify({'message': 'Username already exists'}), 400
        user.username = data['username']
    
    db.session.commit()
    return jsonify(user.to_dict())

@app.route('/api/auth/change-password', methods=['PUT'])
@jwt_required()
def change_password():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    data = request.json
    
    old_password = data.get('old_password')
    new_password = data.get('new_password')
    
    if not user.check_password(old_password):
        return jsonify({'message': 'Invalid old password'}), 400
    
    user.set_password(new_password)
    user.is_first_login = False
    db.session.commit()
    
    return jsonify({'message': 'Password changed successfully'})

# Admin Routes
@app.route('/api/admin/users', methods=['GET'])
@role_required(['Admin'])
def get_users():
    try:
        # Only show non-deleted users
        users = User.query.filter_by(is_deleted=False).all()
        return jsonify([user.to_dict() for user in users])
    except Exception as e:
        return jsonify({'message': 'Error fetching users', 'error': str(e)}), 500

@app.route('/api/admin/users', methods=['POST'])
@role_required(['Admin'])
def create_user():
    try:
        data = request.json
        
        # Check if username already exists
        if User.query.filter_by(username=data['username']).first():
            return jsonify({'message': 'Username already exists'}), 400
        
        user = User(
            name=data['name'],
            username=data['username'],
            role=data['role'],
            department=data.get('department', ''),
            contact_no=data.get('contact_no', ''),
            address=data.get('address', '')
        )
        user.set_password(data.get('password', 'password123'))  # Default password
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify(user.to_dict()), 201
    except Exception as e:
        return jsonify({'message': 'Error creating user', 'error': str(e)}), 500

@app.route('/api/admin/users/<int:user_id>', methods=['PUT'])
@role_required(['Admin'])
def update_user(user_id):
    try:
        user = User.query.get_or_404(user_id)
        data = request.json
        
        # Update basic fields
        user.name = data.get('name', user.name)
        user.role = data.get('role', user.role)
        user.department = data.get('department', user.department)
        user.contact_no = data.get('contact_no', user.contact_no)
        user.address = data.get('address', user.address)
        
        # Handle username update (admin can change any user's username)
        if 'username' in data and data['username'] != user.username:
            # Check if username already exists (excluding current user)
            existing_user = User.query.filter(User.username == data['username'], User.id != user.id).first()
            if existing_user:
                return jsonify({'message': 'Username already exists'}), 400
            user.username = data['username']
        
        # Handle suspension status
        if 'is_suspended' in data:
            user.is_suspended = data['is_suspended']
        
        db.session.commit()
        return jsonify(user.to_dict())
    except Exception as e:
        return jsonify({'message': 'Error updating user', 'error': str(e)}), 500

@app.route('/api/admin/users/<int:user_id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_user(user_id):
    user = User.query.get_or_404(user_id)
    
    # Soft delete - mark as deleted but keep in database
    user.is_deleted = True
    user.deleted_at = datetime.utcnow()
    user.is_suspended = True  # Also suspend the account
    
    db.session.commit()
    return jsonify({'message': f'User {user.name} marked as deleted. Their questions remain in the system.'})

@app.route('/api/admin/reset-password/<int:user_id>', methods=['PUT'])
@role_required(['Admin'])
def reset_password(user_id):
    user = User.query.get_or_404(user_id)
    user.set_password('password123')  # Reset to default
    user.is_first_login = True
    db.session.commit()
    return jsonify({'message': 'Password reset successfully'})

@app.route('/api/admin/users/<int:user_id>/suspend', methods=['PUT'])
@role_required(['Admin'])
def toggle_user_suspension(user_id):
    try:
        user = User.query.get_or_404(user_id)
        data = request.json
        
        # Prevent admin from suspending themselves
        current_user_id = get_jwt_identity()
        if int(current_user_id) == user_id:
            return jsonify({'message': 'Cannot suspend your own account'}), 400
        
        user.is_suspended = data.get('is_suspended', not user.is_suspended)
        db.session.commit()
        
        action = 'suspended' if user.is_suspended else 'activated'
        return jsonify({
            'message': f'User {action} successfully',
            'user': user.to_dict()
        })
    except Exception as e:
        return jsonify({'message': 'Error updating suspension status', 'error': str(e)}), 500

# ============================================================================
# BULK USER UPLOAD ROUTES (Admin Only)
# ============================================================================

@app.route('/api/admin/download-user-template', methods=['GET'])
@role_required(['Admin'])
def download_user_template():
    """Download Excel template for bulk user upload"""
    try:
        import pandas as pd
        from io import BytesIO
        
        # Create template DataFrame with column headers and sample data
        template_data = {
            'name': ['John Doe', 'Jane Smith'],
            'username': ['john.doe', 'jane.smith'],
            'password': ['password123', 'password123'],
            'role': ['Faculty', 'Moderator'],
            'department': ['CSE', 'ISE'],
            'contact_no': ['1234567890', '0987654321'],
            'address': ['123 Main St', '456 Oak Ave']
        }
        
        df = pd.DataFrame(template_data)
        
        # Create Excel file in memory
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Users')
            
            # Get the worksheet to add formatting
            worksheet = writer.sheets['Users']
            
            # Set column widths
            worksheet.column_dimensions['A'].width = 20  # name
            worksheet.column_dimensions['B'].width = 15  # username
            worksheet.column_dimensions['C'].width = 15  # password
            worksheet.column_dimensions['D'].width = 12  # role
            worksheet.column_dimensions['E'].width = 15  # department
            worksheet.column_dimensions['F'].width = 15  # contact_no
            worksheet.column_dimensions['G'].width = 30  # address
        
        output.seek(0)
        
        return send_file(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name='user_upload_template.xlsx'
        )
    except Exception as e:
        return jsonify({'message': 'Error generating template', 'error': str(e)}), 500

@app.route('/api/admin/bulk-upload-users', methods=['POST'])
@role_required(['Admin'])
def bulk_upload_users():
    """Bulk upload users from Excel file"""
    try:
        import pandas as pd
        
        # Check if file is present
        if 'file' not in request.files:
            return jsonify({'message': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'message': 'No file selected'}), 400
        
        # Check file extension
        if not file.filename.endswith(('.xlsx', '.xls', '.csv')):
            return jsonify({'message': 'Invalid file format. Please upload .xlsx, .xls, or .csv file'}), 400
        
        # Read the file
        try:
            if file.filename.endswith('.csv'):
                df = pd.read_csv(file)
            else:
                df = pd.read_excel(file)
        except Exception as e:
            return jsonify({'message': f'Error reading file: {str(e)}'}), 400
        
        # Validate required columns
        required_columns = ['name', 'username', 'password', 'role', 'department']
        missing_columns = [col for col in required_columns if col not in df.columns]
        
        if missing_columns:
            return jsonify({
                'message': f'Missing required columns: {", ".join(missing_columns)}',
                'required_columns': required_columns
            }), 400
        
        # Get all existing departments for validation
        existing_departments = {dept.name.lower(): dept.name for dept in Department.query.all()}
        valid_roles = ['Admin', 'HOD', 'Faculty', 'Moderator', 'COE']
        
        # Process each row
        results = {
            'total': len(df),
            'success': 0,
            'failed': 0,
            'errors': []
        }
        
        successful_users = []
        
        for index, row in df.iterrows():
            row_num = index + 2  # +2 because Excel rows start at 1 and we have header
            error_messages = []
            
            try:
                # Convert row to dict and handle NaN values
                row_data = row.to_dict()
                for key in row_data:
                    if pd.isna(row_data[key]):
                        row_data[key] = ''
                
                # Validate required fields
                if not row_data.get('name') or str(row_data['name']).strip() == '':
                    error_messages.append('Name is required')
                
                if not row_data.get('username') or str(row_data['username']).strip() == '':
                    error_messages.append('Username is required')
                
                if not row_data.get('password') or str(row_data['password']).strip() == '':
                    error_messages.append('Password is required')
                
                if not row_data.get('role') or str(row_data['role']).strip() == '':
                    error_messages.append('Role is required')
                
                if not row_data.get('department') or str(row_data['department']).strip() == '':
                    error_messages.append('Department is required')
                
                # Validate role
                role = str(row_data.get('role', '')).strip()
                if role and role not in valid_roles:
                    error_messages.append(f'Invalid role "{role}". Must be one of: {", ".join(valid_roles)}')
                
                # Validate department exists
                department = str(row_data.get('department', '')).strip()
                if department and department.lower() not in existing_departments:
                    error_messages.append(f'Department "{department}" does not exist in database')
                else:
                    # Use the exact department name from database
                    department = existing_departments.get(department.lower(), department)
                
                # Check for duplicate username
                username = str(row_data.get('username', '')).strip()
                if username and User.query.filter_by(username=username).first():
                    error_messages.append(f'Username "{username}" already exists')
                
                # If there are validation errors, skip this row
                if error_messages:
                    results['failed'] += 1
                    results['errors'].append({
                        'row': row_num,
                        'data': {
                            'name': row_data.get('name', ''),
                            'username': row_data.get('username', '')
                        },
                        'errors': error_messages
                    })
                    continue
                
                # Create new user
                new_user = User(
                    name=str(row_data['name']).strip(),
                    username=username,
                    role=role,
                    department=department,
                    contact_no=str(row_data.get('contact_no', '')).strip(),
                    address=str(row_data.get('address', '')).strip()
                )
                
                # Hash password
                new_user.set_password(str(row_data['password']).strip())
                
                db.session.add(new_user)
                successful_users.append({
                    'row': row_num,
                    'name': new_user.name,
                    'username': new_user.username,
                    'role': new_user.role,
                    'department': new_user.department
                })
                results['success'] += 1
                
            except Exception as e:
                results['failed'] += 1
                results['errors'].append({
                    'row': row_num,
                    'data': {
                        'name': row_data.get('name', 'N/A'),
                        'username': row_data.get('username', 'N/A')
                    },
                    'errors': [f'Unexpected error: {str(e)}']
                })
        
        # Commit all successful users at once
        if results['success'] > 0:
            try:
                db.session.commit()
            except Exception as e:
                db.session.rollback()
                return jsonify({
                    'message': 'Database error while saving users',
                    'error': str(e)
                }), 500
        
        return jsonify({
            'message': f'Bulk upload completed. {results["success"]} users added, {results["failed"]} failed.',
            'results': results,
            'successful_users': successful_users
        }), 200 if results['success'] > 0 else 400
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Error processing bulk upload', 'error': str(e)}), 500

# ============================================================================
# DEPARTMENT MANAGEMENT ROUTES (Admin Only)
# ============================================================================

@app.route('/api/admin/departments', methods=['GET'])
@role_required(['Admin'])
def get_all_departments_admin():
    """Get all departments (Admin view with full details)"""
    try:
        departments = Department.query.order_by(Department.name).all()
        return jsonify([dept.to_dict() for dept in departments])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/departments', methods=['POST'])
@role_required(['Admin'])
def create_department():
    """Create new department"""
    try:
        data = request.get_json()
        
        # Validation
        if not data.get('name') or not data.get('code'):
            return jsonify({'error': 'Department name and code are required'}), 400
        
        # Check for duplicates
        existing = Department.query.filter(
            (Department.name == data['name']) | (Department.code == data['code'])
        ).first()
        
        if existing:
            if existing.name == data['name']:
                return jsonify({'error': 'Department name already exists'}), 400
            if existing.code == data['code']:
                return jsonify({'error': 'Department code already exists'}), 400
        
        # Create department
        department = Department(
            name=data['name'],
            code=data['code'].upper(),
            description=data.get('description', '')
        )
        
        db.session.add(department)
        db.session.commit()
        
        return jsonify({
            'message': 'Department created successfully',
            'department': department.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/departments/<int:dept_id>', methods=['PUT'])
@role_required(['Admin'])
def update_department(dept_id):
    """Update department"""
    try:
        department = Department.query.get(dept_id)
        if not department:
            return jsonify({'error': 'Department not found'}), 404
        
        data = request.get_json()
        
        # Update fields
        if 'name' in data:
            existing = Department.query.filter(
                Department.name == data['name'],
                Department.id != dept_id
            ).first()
            if existing:
                return jsonify({'error': 'Department name already exists'}), 400
            department.name = data['name']
        
        if 'code' in data:
            existing = Department.query.filter(
                Department.code == data['code'],
                Department.id != dept_id
            ).first()
            if existing:
                return jsonify({'error': 'Department code already exists'}), 400
            department.code = data['code'].upper()
        
        if 'description' in data:
            department.description = data['description']
        
        if 'is_active' in data:
            department.is_active = data['is_active']
        
        department.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Department updated successfully',
            'department': department.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/departments/<int:dept_id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_department(dept_id):
    """Delete department"""
    try:
        department = Department.query.get(dept_id)
        if not department:
            return jsonify({'error': 'Department not found'}), 404
        
        # Check if department has subjects
        subject_count = Subject.query.filter_by(department_id=dept_id).count()
        if subject_count > 0:
            return jsonify({
                'error': f'Cannot delete department. It has {subject_count} subjects. Delete subjects first.'
            }), 400
        
        # Check if users are assigned to this department
        user_count = User.query.filter_by(department=department.name).count()
        if user_count > 0:
            return jsonify({
                'error': f'Cannot delete department. {user_count} users are assigned to it.'
            }), 400
        
        db.session.delete(department)
        db.session.commit()
        
        return jsonify({'message': 'Department deleted successfully'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# ============================================================================
# BULK DEPARTMENT & SUBJECT UPLOAD ROUTES (Admin Only)
# ============================================================================

@app.route('/api/admin/download-dept-subject-template', methods=['GET'])
@role_required(['Admin'])
def download_dept_subject_template():
    """Download Excel template for bulk department & subject upload"""
    try:
        import pandas as pd
        from io import BytesIO
        
        # Create template DataFrame with column headers and sample data
        template_data = {
            'department_name': [
                'Computer Science & Engineering',
                'Computer Science & Engineering',
                'Computer Science & Engineering',
                'Information Science & Engineering',
                'Electronics & Communication Engineering',
                'Mechanical Engineering',
                'Master of Business Administration'
            ],
            'department_code': ['CSE', 'CSE', 'CSE', 'ISE', 'ECE', 'ME', 'MBA'],
            'semester': ['I', 'I', 'II', 'I', 'I', 'I', 'I'],
            'subject_code': ['CS101', 'CS102', 'CS201', 'IS101', 'EC101', 'ME101', 'MB101'],
            'subject_name': [
                'Programming in C',
                'Digital Logic Design',
                'Data Structures',
                'Introduction to Computing',
                'Basic Electronics',
                'Engineering Mechanics',
                'Management Principles'
            ],
            'credits': [4, 4, 4, 4, 4, 4, 4],
            'description': [
                'Core subject for first year',
                'Basic logic design',
                'Core subject second semester',
                'Foundational subject',
                'First-year electronics core',
                'Fundamental mechanics',
                'MBA first semester subject'
            ]
        }
        
        df = pd.DataFrame(template_data)
        
        # Create Excel file in memory
        output = BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Departments_Subjects')
            
            # Get the worksheet to add formatting
            worksheet = writer.sheets['Departments_Subjects']
            
            # Set column widths
            worksheet.column_dimensions['A'].width = 35  # department_name
            worksheet.column_dimensions['B'].width = 18  # department_code
            worksheet.column_dimensions['C'].width = 10  # semester
            worksheet.column_dimensions['D'].width = 15  # subject_code
            worksheet.column_dimensions['E'].width = 30  # subject_name
            worksheet.column_dimensions['F'].width = 10  # credits
            worksheet.column_dimensions['G'].width = 40  # description
        
        output.seek(0)
        
        return send_file(
            output,
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            as_attachment=True,
            download_name='department_subject_bulk_template.xlsx'
        )
    except Exception as e:
        return jsonify({'message': 'Error generating template', 'error': str(e)}), 500

@app.route('/api/admin/bulk-upload-dept-subjects', methods=['POST'])
@role_required(['Admin'])
def bulk_upload_dept_subjects():
    """Bulk upload departments and subjects from Excel file"""
    try:
        import pandas as pd
        
        # Check if file is present
        if 'file' not in request.files:
            return jsonify({'message': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'message': 'No file selected'}), 400
        
        # Check file extension
        if not file.filename.endswith(('.xlsx', '.xls', '.csv')):
            return jsonify({'message': 'Invalid file format. Please upload .xlsx, .xls, or .csv file'}), 400
        
        # Read the file
        try:
            if file.filename.endswith('.csv'):
                df = pd.read_csv(file)
            else:
                df = pd.read_excel(file)
        except Exception as e:
            return jsonify({'message': f'Error reading file: {str(e)}'}), 400
        
        # Validate required columns (only department columns are mandatory)
        required_columns = ['department_name', 'department_code']
        optional_columns = ['semester', 'subject_code', 'subject_name', 'credits', 'description']
        missing_columns = [col for col in required_columns if col not in df.columns]
        
        if missing_columns:
            return jsonify({
                'message': f'Missing required columns: {", ".join(missing_columns)}',
                'required_columns': required_columns,
                'optional_columns': optional_columns,
                'note': 'You can create departments only, or departments with subjects'
            }), 400
        
        # Valid semester values
        valid_semesters = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
        
        # Track results
        results = {
            'total_rows': len(df),
            'departments_created': 0,
            'departments_skipped': 0,
            'subjects_created': 0,
            'subjects_skipped': 0,
            'failed': 0,
            'errors': []
        }
        
        # Track departments and subjects we've processed
        processed_departments = {}  # {code: department_obj}
        processed_subjects = set()  # {(dept_code, subject_code)}
        
        # Get existing departments and subjects
        existing_departments = {dept.code.upper(): dept for dept in Department.query.all()}
        existing_subjects = {(subj.department.code.upper(), subj.subject_code.upper()): subj 
                           for subj in Subject.query.all()}
        
        for index, row in df.iterrows():
            row_num = index + 2  # +2 because Excel rows start at 1 and we have header
            error_messages = []
            
            try:
                # Convert row to dict and handle NaN values
                row_data = row.to_dict()
                for key in row_data:
                    if pd.isna(row_data[key]):
                        row_data[key] = ''
                
                # Validate required fields (department is always required)
                if not row_data.get('department_name') or str(row_data['department_name']).strip() == '':
                    error_messages.append('Department name is required')
                
                if not row_data.get('department_code') or str(row_data['department_code']).strip() == '':
                    error_messages.append('Department code is required')
                
                # Extract and clean data
                dept_name = str(row_data.get('department_name', '')).strip()
                dept_code = str(row_data.get('department_code', '')).strip().upper()
                semester = str(row_data.get('semester', '')).strip().upper()
                subject_code = str(row_data.get('subject_code', '')).strip().upper()
                subject_name = str(row_data.get('subject_name', '')).strip()
                credits = row_data.get('credits', 4)
                description = str(row_data.get('description', '')).strip()
                
                # Check if this row has subject data
                has_subject_data = bool(semester or subject_code or subject_name)
                
                # If any subject field is provided, all subject fields are required
                if has_subject_data:
                    if not semester:
                        error_messages.append('Semester is required when creating a subject')
                    
                    if not subject_code:
                        error_messages.append('Subject code is required when creating a subject')
                    
                    if not subject_name:
                        error_messages.append('Subject name is required when creating a subject')
                    
                    # Validate semester
                    if semester and semester not in valid_semesters:
                        error_messages.append(f'Invalid semester "{semester}". Must be one of: {", ".join(valid_semesters)}')
                    
                    # Validate credits
                    try:
                        credits = int(credits) if credits else 4
                        if credits < 1 or credits > 10:
                            error_messages.append('Credits must be between 1 and 10')
                    except (ValueError, TypeError):
                        error_messages.append(f'Invalid credits value: {credits}')
                        credits = 4
                
                # If there are validation errors, skip this row
                if error_messages:
                    results['failed'] += 1
                    results['errors'].append({
                        'row': row_num,
                        'data': {
                            'department': dept_name,
                            'subject': subject_name
                        },
                        'errors': error_messages
                    })
                    continue
                
                # Process Department
                department = None
                if dept_code in processed_departments:
                    # Already processed in this upload
                    department = processed_departments[dept_code]
                    results['departments_skipped'] += 1
                elif dept_code in existing_departments:
                    # Already exists in database
                    department = existing_departments[dept_code]
                    processed_departments[dept_code] = department
                    results['departments_skipped'] += 1
                else:
                    # Create new department
                    department = Department(
                        name=dept_name,
                        code=dept_code,
                        description=f'Department of {dept_name}'
                    )
                    db.session.add(department)
                    db.session.flush()  # Get the ID without committing
                    processed_departments[dept_code] = department
                    existing_departments[dept_code] = department
                    results['departments_created'] += 1
                
                # Process Subject (only if subject data is provided)
                if has_subject_data and not error_messages:
                    subject_key = (dept_code, subject_code)
                    if subject_key in processed_subjects:
                        # Already processed in this upload
                        results['subjects_skipped'] += 1
                    elif subject_key in existing_subjects:
                        # Already exists in database
                        processed_subjects.add(subject_key)
                        results['subjects_skipped'] += 1
                    else:
                        # Create new subject
                        subject = Subject(
                            department_id=department.id,
                            semester=semester,
                            subject_code=subject_code,
                            subject_name=subject_name,
                            credits=credits,
                            description=description
                        )
                        db.session.add(subject)
                        processed_subjects.add(subject_key)
                        existing_subjects[subject_key] = subject
                        results['subjects_created'] += 1
                
            except Exception as e:
                results['failed'] += 1
                results['errors'].append({
                    'row': row_num,
                    'data': {
                        'department': row_data.get('department_name', 'N/A'),
                        'subject': row_data.get('subject_name', 'N/A')
                    },
                    'errors': [f'Unexpected error: {str(e)}']
                })
        
        # Commit all changes at once
        if results['departments_created'] > 0 or results['subjects_created'] > 0:
            try:
                db.session.commit()
            except Exception as e:
                db.session.rollback()
                return jsonify({
                    'message': 'Database error while saving data',
                    'error': str(e)
                }), 500
        
        # Prepare success message
        message_parts = []
        if results['departments_created'] > 0:
            message_parts.append(f"{results['departments_created']} departments created")
        if results['subjects_created'] > 0:
            message_parts.append(f"{results['subjects_created']} subjects created")
        if results['failed'] > 0:
            message_parts.append(f"{results['failed']} rows failed")
        
        message = 'Bulk upload completed. ' + ', '.join(message_parts) + '.'
        
        return jsonify({
            'message': message,
            'results': results
        }), 200 if (results['departments_created'] > 0 or results['subjects_created'] > 0) else 400
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Error processing bulk upload', 'error': str(e)}), 500

# ============================================================================
# SUBJECT MANAGEMENT ROUTES (Admin Only)
# ============================================================================

@app.route('/api/admin/subjects', methods=['GET'])
@role_required(['Admin'])
def get_all_subjects_admin():
    """Get all subjects with filters (Admin view)"""
    try:
        department_id = request.args.get('department_id', type=int)
        semester = request.args.get('semester')
        search = request.args.get('search', '')
        
        query = Subject.query
        
        if department_id:
            query = query.filter_by(department_id=department_id)
        
        if semester:
            query = query.filter_by(semester=semester)
        
        if search:
            query = query.filter(
                (Subject.subject_code.ilike(f'%{search}%')) |
                (Subject.subject_name.ilike(f'%{search}%'))
            )
        
        subjects = query.order_by(Subject.semester, Subject.subject_code).all()
        return jsonify([subj.to_dict() for subj in subjects])
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/subjects', methods=['POST'])
@role_required(['Admin'])
def create_subject():
    """Create new subject"""
    try:
        data = request.get_json()
        
        # Validation
        required_fields = ['department_id', 'semester', 'subject_code', 'subject_name']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Validate department exists
        department = Department.query.get(data['department_id'])
        if not department:
            return jsonify({'error': 'Department not found'}), 404
        
        # Validate semester
        valid_semesters = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
        if data['semester'] not in valid_semesters:
            return jsonify({'error': 'Invalid semester. Must be I-VIII'}), 400
        
        # Check for duplicate subject code
        existing = Subject.query.filter_by(subject_code=data['subject_code']).first()
        if existing:
            return jsonify({'error': 'Subject code already exists'}), 400
        
        # Create subject
        subject = Subject(
            department_id=data['department_id'],
            semester=data['semester'],
            subject_code=data['subject_code'].upper(),
            subject_name=data['subject_name'],
            credits=data.get('credits', 4)
        )
        
        db.session.add(subject)
        db.session.commit()
        
        return jsonify({
            'message': 'Subject created successfully',
            'subject': subject.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/subjects/<int:subject_id>', methods=['PUT'])
@role_required(['Admin'])
def update_subject(subject_id):
    """Update subject"""
    try:
        subject = Subject.query.get(subject_id)
        if not subject:
            return jsonify({'error': 'Subject not found'}), 404
        
        data = request.get_json()
        
        # Update fields
        if 'subject_code' in data:
            existing = Subject.query.filter(
                Subject.subject_code == data['subject_code'],
                Subject.id != subject_id
            ).first()
            if existing:
                return jsonify({'error': 'Subject code already exists'}), 400
            subject.subject_code = data['subject_code'].upper()
        
        if 'subject_name' in data:
            subject.subject_name = data['subject_name']
        
        if 'semester' in data:
            valid_semesters = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
            if data['semester'] not in valid_semesters:
                return jsonify({'error': 'Invalid semester'}), 400
            subject.semester = data['semester']
        
        if 'credits' in data:
            subject.credits = data['credits']
        
        if 'is_active' in data:
            subject.is_active = data['is_active']
        
        subject.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Subject updated successfully',
            'subject': subject.to_dict()
        })
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/subjects/<int:subject_id>', methods=['DELETE'])
@role_required(['Admin'])
def delete_subject(subject_id):
    """Delete subject"""
    try:
        subject = Subject.query.get(subject_id)
        if not subject:
            return jsonify({'error': 'Subject not found'}), 404
        
        # Check if subject is used in mappings
        mapping_count = SubjectMapping.query.filter_by(subject_code=subject.subject_code).count()
        if mapping_count > 0:
            return jsonify({
                'error': f'Cannot delete subject. It is used in {mapping_count} subject mappings.'
            }), 400
        
        db.session.delete(subject)
        db.session.commit()
        
        return jsonify({'message': 'Subject deleted successfully'})
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Faculty Routes
@app.route('/api/faculty/questions', methods=['GET'])
@role_required(['Faculty', 'Admin'])
def get_faculty_questions():
    current_user_id = get_jwt_identity()
    semester = request.args.get('semester')
    subject_code = request.args.get('subject_code')
    department = request.args.get('department')
    status = request.args.get('status')  # all, pending, approved, rejected
    
    query = Question.query.filter_by(faculty_id=int(current_user_id))
    
    if semester:
        query = query.filter_by(semester=semester)
    if subject_code:
        query = query.filter_by(subject_code=subject_code)
    if department:
        # Filter by department using SubjectMapping
        query = query.join(SubjectMapping, Question.mapped_subject_id == SubjectMapping.id).filter(
            SubjectMapping.department == department
        )
    if status and status != 'all':
        if status == 'pending':
            query = query.filter_by(moderator_status='pending')
        elif status == 'approved':
            query = query.filter_by(moderator_status='approved')
        elif status == 'rejected':
            query = query.filter_by(moderator_status='rejected')
    
    questions = query.order_by(Question.updated_at.desc()).all()
    return jsonify([q.to_dict() for q in questions])

@app.route('/api/faculty/mapped-subjects', methods=['GET'])
@role_required(['Faculty'])
def get_faculty_mapped_subjects():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    semester = request.args.get('semester')
    department = request.args.get('department')
    
    query = SubjectMapping.query.filter_by(faculty_id=current_user_id)
    
    if semester:
        query = query.filter_by(semester=semester)
    if department:
        query = query.filter_by(department=department)
    
    mappings = query.all()
    
    # Return subjects in the format expected by frontend
    subjects = []
    for mapping in mappings:
        subjects.append({
            'code': mapping.subject_code,
            'name': mapping.subject_name,
            'mapping_id': mapping.id,
            'department': mapping.department,
            'semester': mapping.semester,
            'moderator_name': mapping.moderator.name if mapping.moderator else None,
            'hod_name': mapping.hod.name if mapping.hod else None
        })
    
    return jsonify(subjects)

@app.route('/api/faculty/questions', methods=['POST'])
@role_required(['Faculty', 'Admin'])
def add_faculty_question():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(int(current_user_id))
        data = request.json
        
        # Validate that faculty is mapped to this subject
        mapping = SubjectMapping.query.filter_by(
            faculty_id=current_user_id,
            semester=data['semester'],
            subject_code=data['subject_code']
        ).first()
        
        if not mapping and user.role == 'Faculty':
            return jsonify({
                'message': 'You are not authorized to add questions for this subject. Please contact HOD for subject mapping.'
            }), 403
        
        # Classify the question automatically
        difficulty = classifier.classify_question(data['question_text'])
        
        question = Question(
            question_text=data['question_text'],
            marks=data['marks'],
            unit=data.get('unit', ''),
            semester=data['semester'],
            subject_code=data['subject_code'],
            subject_name=data.get('subject_name', mapping.subject_name if mapping else ''),
            co=data.get('co'),
            kl=data.get('kl'),
            complexity=data['complexity'],
            difficulty=difficulty,
            image_path=data.get('image_path', ''),
            faculty_id=int(current_user_id),
            mapped_subject_id=mapping.id if mapping else None,
            moderator_id=mapping.moderator_id if mapping else None,
            status='pending'
        )
        
        db.session.add(question)
        db.session.commit()
        
        return jsonify(question.to_dict()), 201
    except Exception as e:
        return jsonify({'message': 'Error adding question', 'error': str(e)}), 500

# Moderator Routes
@app.route('/api/moderator/questions', methods=['GET'])
@role_required(['Moderator'])
def get_moderator_questions():
    current_user_id = get_jwt_identity()
    moderator = User.query.get(int(current_user_id))
    
    semester = request.args.get('semester')
    subject_code = request.args.get('subject_code')
    department = request.args.get('department')
    status = request.args.get('status', 'pending')  # pending, approved, rejected, all
    
    # Moderator sees questions based on subject mappings where they are assigned
    # Get all subject mappings where this user is the moderator
    moderator_mappings = SubjectMapping.query.filter_by(moderator_id=int(current_user_id)).all()
    
    if not moderator_mappings:
        # If no mappings, also check questions directly assigned to moderator
        query = Question.query.filter(Question.moderator_id == current_user_id)
    else:
        # Get all faculty IDs from these mappings
        faculty_ids = [mapping.faculty_id for mapping in moderator_mappings]
        
        # Get questions from faculty who are mapped to this moderator
        # OR questions directly assigned to this moderator
        query = Question.query.filter(
            db.or_(
                Question.faculty_id.in_(faculty_ids),
                Question.moderator_id == current_user_id
            )
        )
    
    # Filter by status
    if status != 'all':
        query = query.filter(Question.moderator_status == status)
    
    # Filter by semester
    if semester:
        query = query.filter(Question.semester == semester)
    
    # Filter by subject
    if subject_code:
        query = query.filter(Question.subject_code == subject_code)
    
    # Filter by department
    if department:
        query = query.join(User, Question.faculty_id == User.id).filter(
            User.department == department
        )
    
    questions = query.order_by(Question.updated_at.desc()).all()
    return jsonify([q.to_dict() for q in questions])

@app.route('/api/moderator/mapped-subjects', methods=['GET'])
@role_required(['Moderator'])
def get_moderator_mapped_subjects():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    semester = request.args.get('semester')
    department = request.args.get('department')
    
    query = SubjectMapping.query.filter_by(moderator_id=current_user_id)
    
    if semester:
        query = query.filter_by(semester=semester)
    if department:
        query = query.filter_by(department=department)
    
    mappings = query.all()
    
    # Return subjects in the format expected by frontend
    subjects = []
    for mapping in mappings:
        # Count questions for this subject
        question_count = Question.query.filter_by(
            subject_code=mapping.subject_code,
            semester=mapping.semester,
            moderator_id=current_user_id
        ).count()
        
        pending_count = Question.query.filter_by(
            subject_code=mapping.subject_code,
            semester=mapping.semester,
            moderator_id=current_user_id,
            moderator_status='pending'
        ).count()
        
        subjects.append({
            'code': mapping.subject_code,
            'name': mapping.subject_name,
            'mapping_id': mapping.id,
            'department': mapping.department,
            'semester': mapping.semester,
            'faculty_name': mapping.faculty.name if mapping.faculty else None,
            'hod_name': mapping.hod.name if mapping.hod else None,
            'question_count': question_count,
            'pending_count': pending_count
        })
    
    return jsonify(subjects)

@app.route('/api/moderator/questions/<int:question_id>/review', methods=['PUT'])
@role_required(['Moderator'])
def review_question(question_id):
    current_user_id = get_jwt_identity()
    question = Question.query.get_or_404(question_id)
    data = request.json
    
    action = data.get('action')  # 'approve' or 'reject' or 'unlock'
    remarks = data.get('remarks', '')
    
    if action == 'approve':
        question.moderator_status = 'approved'
        question.status = 'approved'
        # Auto-lock question after approval
        question.locked_by_moderator = True
    elif action == 'reject':
        if not remarks or remarks.strip() == '':
            return jsonify({'message': 'Remarks are mandatory when rejecting a question'}), 400
        question.moderator_status = 'rejected'
        question.status = 'rejected'
        question.moderator_remarks = remarks
        # Unlock question so faculty can edit
        question.locked_by_moderator = False
    elif action == 'unlock':
        # Moderator can unlock rejected questions for faculty to edit
        question.locked_by_moderator = False
        question.status = 'pending'
        question.moderator_status = 'pending'
        question.moderator_remarks = remarks
    
    question.moderator_id = int(current_user_id)
    question.updated_at = datetime.utcnow()
    
    db.session.commit()
    return jsonify(question.to_dict())

# HOD Routes
@app.route('/api/hod/subjects', methods=['GET'])
@role_required(['HOD'])
def get_hod_subjects():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    department = request.args.get('department', user.department)
    semester = request.args.get('semester')
    
    query = Question.query.filter_by(moderator_status='approved')
    
    if department:
        # Filter by department through faculty relationship
        query = query.join(User, Question.faculty_id == User.id).filter(User.department == department)
    if semester:
        query = query.filter_by(semester=semester)
    
    questions = query.all()
    
    # Group by subject_code
    subjects = {}
    for q in questions:
        if q.subject_code not in subjects:
            subjects[q.subject_code] = []
        subjects[q.subject_code].append(q.to_dict())
    
    return jsonify(subjects)

@app.route('/api/hod/questions', methods=['GET'])
@role_required(['HOD'])
def get_hod_questions():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(int(current_user_id))
        
        # Get filter parameters
        semester = request.args.get('semester')
        subject_code = request.args.get('subject_code')
        
        # HOD sees questions based on subject mappings where they are assigned as HOD
        # Get all subject mappings where this user is the HOD
        hod_mappings = SubjectMapping.query.filter_by(hod_id=int(current_user_id)).all()
        
        if not hod_mappings:
            # If no mappings, return empty list
            return jsonify([])
        
        # Get all faculty IDs from these mappings
        faculty_ids = [mapping.faculty_id for mapping in hod_mappings]
        
        # Build query - get questions from faculty who are mapped to this HOD
        query = Question.query.filter(Question.faculty_id.in_(faculty_ids))
        
        # Apply filters
        if semester:
            query = query.filter(Question.semester == semester)
        if subject_code:
            query = query.filter(Question.subject_code == subject_code)
        
        questions = query.order_by(Question.created_at.desc()).all()
        
        return jsonify([q.to_dict() for q in questions])
    except Exception as e:
        return jsonify({'message': 'Error fetching questions', 'error': str(e)}), 500

@app.route('/api/hod/approve-subject', methods=['PUT'])
@role_required(['HOD'])
def approve_subject():
    current_user_id = get_jwt_identity()
    data = request.json
    
    subject_code = data.get('subject_code')
    semester = data.get('semester')
    action = data.get('action')  # 'approve' or 'reject'
    remarks = data.get('remarks', '')
    
    questions = Question.query.filter_by(
        subject_code=subject_code,
        semester=semester,
        moderator_status='approved'
    ).all()
    
    for question in questions:
        if action == 'approve':
            question.hod_status = 'approved'
            question.final_status = 'approved'
            # When HOD gives final approval, lock the question from all editing
            question.locked_by_hod = True
        elif action == 'reject':
            question.hod_status = 'rejected'
            question.final_status = 'rejected'
        
        question.hod_remarks = remarks
        question.hod_id = int(current_user_id)
        question.updated_at = datetime.utcnow()
    
    db.session.commit()
    return jsonify({'message': f'Subject {action}d successfully'})

# HOD Subject Mapping APIs
@app.route('/api/hod/subject-mappings', methods=['GET'])
@role_required(['HOD'])
def get_subject_mappings():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    # HOD can see all mappings or filter by department
    department = request.args.get('department')
    
    query = SubjectMapping.query
    if department:
        query = query.filter_by(department=department)
    
    mappings = query.order_by(SubjectMapping.created_at.desc()).all()
    return jsonify([mapping.to_dict() for mapping in mappings])

@app.route('/api/hod/subject-mappings', methods=['POST'])
@role_required(['HOD'])
def create_subject_mapping():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    data = request.json
    semester = data.get('semester')
    subject_code = data.get('subject_code')
    subject_name = data.get('subject_name')
    department = data.get('department')
    faculty_id = data.get('faculty_id')
    moderator_id = data.get('moderator_id')
    
    if not all([semester, subject_code, subject_name, department, faculty_id, moderator_id]):
        return jsonify({'message': 'All fields are required'}), 400
    
    # Check if faculty and moderator exist and are active
    faculty = User.query.filter_by(id=faculty_id, role='Faculty', is_deleted=False).first()
    moderator = User.query.filter_by(id=moderator_id, role='Moderator', is_deleted=False).first()
    
    if not faculty:
        return jsonify({'message': 'Invalid faculty selected'}), 400
    if not moderator:
        return jsonify({'message': 'Invalid moderator selected'}), 400
    
    # Check if mapping already exists for this combination
    existing_mapping = SubjectMapping.query.filter_by(
        semester=semester,
        subject_code=subject_code,
        department=department,
        faculty_id=faculty_id
    ).first()
    
    if existing_mapping:
        return jsonify({'message': 'Mapping already exists for this faculty-subject combination'}), 400
    
    # Create new mapping
    mapping = SubjectMapping(
        semester=semester,
        subject_code=subject_code,
        subject_name=subject_name,
        department=department,
        faculty_id=faculty_id,
        moderator_id=moderator_id,
        hod_id=current_user_id,  # Set the HOD who created this mapping
        created_by=current_user_id
    )
    
    try:
        db.session.add(mapping)
        db.session.commit()
        return jsonify({
            'message': 'Subject mapping created successfully',
            'mapping': mapping.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error creating mapping: {str(e)}'}), 500

@app.route('/api/hod/subject-mappings/<int:mapping_id>', methods=['PUT'])
@role_required(['HOD'])
def update_subject_mapping(mapping_id):
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    mapping = SubjectMapping.query.get_or_404(mapping_id)
    data = request.json
    
    # Update mapping fields
    if 'subject_name' in data:
        mapping.subject_name = data['subject_name']
    if 'faculty_id' in data:
        faculty = User.query.filter_by(id=data['faculty_id'], role='Faculty', is_deleted=False).first()
        if not faculty:
            return jsonify({'message': 'Invalid faculty selected'}), 400
        mapping.faculty_id = data['faculty_id']
    if 'moderator_id' in data:
        moderator = User.query.filter_by(id=data['moderator_id'], role='Moderator', is_deleted=False).first()
        if not moderator:
            return jsonify({'message': 'Invalid moderator selected'}), 400
        mapping.moderator_id = data['moderator_id']
    
    try:
        db.session.commit()
        return jsonify({
            'message': 'Mapping updated successfully',
            'mapping': mapping.to_dict()
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error updating mapping: {str(e)}'}), 500

@app.route('/api/hod/subject-mappings/<int:mapping_id>', methods=['DELETE'])
@role_required(['HOD'])
def delete_subject_mapping(mapping_id):
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    mapping = SubjectMapping.query.get_or_404(mapping_id)
    
    try:
        db.session.delete(mapping)
        db.session.commit()
        return jsonify({'message': 'Mapping deleted successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Error deleting mapping: {str(e)}'}), 500

@app.route('/api/hod/faculty-by-department', methods=['GET'])
@role_required(['HOD'])
def get_faculty_by_department():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    department = request.args.get('department')
    include_other_departments = request.args.get('include_other_departments', 'false').lower() == 'true'
    
    if not department:
        return jsonify({'message': 'Department parameter is required'}), 400
    
    if include_other_departments:
        # Get all active faculty grouped by department
        all_faculty = User.query.filter_by(
            role='Faculty',
            is_deleted=False,
            is_suspended=False
        ).order_by(User.department, User.name).all()
        
        # Group faculty by department
        grouped_faculty = {}
        for faculty in all_faculty:
            dept = faculty.department or 'No Department'
            if dept not in grouped_faculty:
                grouped_faculty[dept] = []
            grouped_faculty[dept].append({
                'id': faculty.id,
                'name': faculty.name,
                'username': faculty.username,
                'department': faculty.department
            })
        
        # Ensure selected department is first
        result = {}
        if department in grouped_faculty:
            result[department] = grouped_faculty[department]
        
        # Add other departments
        for dept, faculty_list in grouped_faculty.items():
            if dept != department:
                result[dept] = faculty_list
        
        return jsonify(result)
    else:
        # Default behavior - only same department
        faculty = User.query.filter_by(
            role='Faculty',
            department=department,
            is_deleted=False,
            is_suspended=False
        ).all()
        
        return jsonify([{
            'id': f.id,
            'name': f.name,
            'username': f.username,
            'department': f.department
        } for f in faculty])

@app.route('/api/hod/moderators-by-department', methods=['GET'])
@role_required(['HOD'])
def get_moderators_by_department():
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    
    department = request.args.get('department')
    include_other_departments = request.args.get('include_other_departments', 'false').lower() == 'true'
    
    if not department:
        return jsonify({'message': 'Department parameter is required'}), 400
    
    if include_other_departments:
        # Get all active moderators grouped by department
        all_moderators = User.query.filter_by(
            role='Moderator',
            is_deleted=False,
            is_suspended=False
        ).order_by(User.department, User.name).all()
        
        # Group moderators by department
        grouped_moderators = {}
        for moderator in all_moderators:
            dept = moderator.department or 'No Department'
            if dept not in grouped_moderators:
                grouped_moderators[dept] = []
            grouped_moderators[dept].append({
                'id': moderator.id,
                'name': moderator.name,
                'username': moderator.username,
                'department': moderator.department
            })
        
        # Ensure selected department is first
        result = {}
        if department in grouped_moderators:
            result[department] = grouped_moderators[department]
        
        # Add other departments
        for dept, moderator_list in grouped_moderators.items():
            if dept != department:
                result[dept] = moderator_list
        
        return jsonify(result)
    else:
        # Default behavior - only same department
        moderators = User.query.filter_by(
            role='Moderator',
            department=department,
            is_deleted=False,
            is_suspended=False
        ).all()
        
        return jsonify([{
            'id': m.id,
            'name': m.name,
            'username': m.username,
            'department': m.department
        } for m in moderators])

# COE Routes
@app.route('/api/coe/overview', methods=['GET'])
@role_required(['COE'])
def get_coe_overview():
    questions = Question.query.all()
    
    overview = {
        'total_questions': len(questions),
        'pending': len([q for q in questions if q.final_status == 'pending']),
        'approved': len([q for q in questions if q.final_status == 'approved']),
        'rejected': len([q for q in questions if q.final_status == 'rejected']),
        'by_department': {},
        'by_semester': {}
    }
    
    # Group by department and semester
    for q in questions:
        dept = q.faculty.department if q.faculty else 'Unknown'
        if dept not in overview['by_department']:
            overview['by_department'][dept] = {'total': 0, 'approved': 0}
        overview['by_department'][dept]['total'] += 1
        if q.final_status == 'approved':
            overview['by_department'][dept]['approved'] += 1
        
        sem = q.semester or 'Unknown'
        if sem not in overview['by_semester']:
            overview['by_semester'][sem] = {'total': 0, 'approved': 0}
        overview['by_semester'][sem]['total'] += 1
        if q.final_status == 'approved':
            overview['by_semester'][sem]['approved'] += 1
    
    return jsonify(overview)

@app.route('/api/coe/questions', methods=['GET'])
@role_required(['COE'])
def get_all_questions():
    department = request.args.get('department')
    semester = request.args.get('semester')
    status = request.args.get('status')
    
    query = Question.query
    
    if department:
        query = query.join(User, Question.faculty_id == User.id).filter(User.department == department)
    if semester:
        query = query.filter_by(semester=semester)
    if status:
        query = query.filter_by(final_status=status)
    
    questions = query.all()
    return jsonify([q.to_dict() for q in questions])

# Legacy Routes (updated for compatibility)
@app.route('/api/questions', methods=['GET'])
@jwt_required()
def get_questions():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(int(current_user_id))
        
        # Different logic based on user role
        if user.role == 'Faculty':
            # Faculty sees their own questions
            questions = Question.query.filter_by(faculty_id=int(current_user_id)).all()
        elif user.role == 'Admin':
            # Admin sees all questions
            questions = Question.query.all()
        else:
            # Others see approved questions
            questions = Question.query.filter_by(final_status='approved').all()
        
        return jsonify([q.to_dict() for q in questions])
    except Exception as e:
        return jsonify({'message': 'Error fetching questions', 'error': str(e)}), 500

@app.route('/api/questions/<int:question_id>', methods=['PUT'])
@jwt_required()
def update_question(question_id):
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(int(current_user_id))
        question = Question.query.get_or_404(question_id)
        data = request.json
        
        # Check if user can edit this question
        can_edit, reason = can_user_edit_question(user, question)
        if not can_edit:
            return jsonify({'message': reason}), 403
        
        # Update question fields
        if 'question_text' in data:
            question.question_text = data['question_text']
        if 'marks' in data:
            question.marks = data['marks']
        if 'unit' in data:
            question.unit = data['unit']
        if 'semester' in data:
            question.semester = data['semester']
        if 'subject_code' in data:
            question.subject_code = data['subject_code']
        if 'subject_name' in data:
            question.subject_name = data['subject_name']
        if 'co' in data:
            question.co = data['co']
        if 'kl' in data:
            question.kl = data['kl']
        if 'complexity' in data:
            question.complexity = data['complexity']
            # Re-classify difficulty when complexity changes
            from utils.classifier import QuestionClassifier
            classifier = QuestionClassifier()
            question.difficulty = classifier.classify_question(question.question_text)
        
        # Handle locking (only Moderator and HOD can lock)
        if user.role == 'Moderator' and 'locked_by_moderator' in data:
            question.locked_by_moderator = data['locked_by_moderator']
        elif user.role == 'HOD' and 'locked_by_hod' in data:
            question.locked_by_hod = data['locked_by_hod']
        
        question.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify(question.to_dict())
    except Exception as e:
        return jsonify({'message': 'Error updating question', 'error': str(e)}), 500

def can_user_edit_question(user, question):
    """
    Determine if a user can edit a question based on hierarchy and locking rules
    """
    # Rule 1: After HOD final approval, NO ONE can edit
    if question.final_status == 'approved':
        return False, 'Question is finally approved and cannot be edited'
    
    # Rule 2: Admin can always edit (except finally approved)
    if user.role == 'Admin':
        return True, ''
    
    # Rule 3: Faculty can edit their own questions (with restrictions)
    if user.role == 'Faculty':
        if question.faculty_id != user.id:
            return False, 'You can only edit your own questions'
        if question.locked_by_moderator:
            return False, 'Question is locked by Moderator'
        if question.locked_by_hod:
            return False, 'Question is locked by HOD'
        return True, ''
    
    # Rule 4: Moderator can edit questions assigned to them (via subject mapping)
    if user.role == 'Moderator':
        # Check if moderator is assigned to this question via subject mapping
        if question.moderator_id != user.id:
            return False, 'You can only edit questions assigned to you'
        if question.locked_by_hod:
            return False, 'Question is locked by HOD'
        return True, ''
    
    # Rule 5: HOD can edit questions from their mapped subjects (cross-department allowed)
    if user.role == 'HOD':
        # Check if HOD has a subject mapping for this question's subject
        mapping = SubjectMapping.query.filter_by(
            semester=question.semester,
            subject_code=question.subject_code
        ).first()
        
        if mapping:
            # HOD can edit if they created the mapping (they're the HOD for this subject)
            # For now, allow all HODs to edit (can be restricted later if needed)
            return True, ''
        else:
            # Fallback to department check for questions without mapping
            faculty = User.query.get(question.faculty_id)
            if faculty and faculty.department != user.department:
                return False, 'You can only edit questions from your department or mapped subjects'
        return True, ''
    
    return False, 'Access denied'

@app.route('/api/questions/<int:question_id>/lock', methods=['PUT'])
@jwt_required()
def toggle_question_lock(question_id):
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(int(current_user_id))
        question = Question.query.get_or_404(question_id)
        data = request.json
        
        if user.role == 'Moderator':
            question.locked_by_moderator = data.get('locked', not question.locked_by_moderator)
            action = 'locked' if question.locked_by_moderator else 'unlocked'
            message = f'Question {action} for Faculty editing'
        elif user.role == 'HOD':
            question.locked_by_hod = data.get('locked', not question.locked_by_hod)
            action = 'locked' if question.locked_by_hod else 'unlocked'
            message = f'Question {action} for Faculty/Moderator editing'
        else:
            return jsonify({'message': 'Only Moderator and HOD can lock questions'}), 403
        
        question.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': message,
            'question': question.to_dict()
        })
    except Exception as e:
        return jsonify({'message': 'Error updating lock status', 'error': str(e)}), 500

@app.route('/api/questions/<int:question_id>', methods=['DELETE'])
@jwt_required()
def delete_question(question_id):
    current_user_id = get_jwt_identity()
    user = User.query.get(int(current_user_id))
    question = Question.query.get_or_404(question_id)
    
    # Only faculty can delete their own questions, or admin/COE can delete any
    if user.role not in ['Admin', 'COE'] and question.faculty_id != int(current_user_id):
        return jsonify({'message': 'Access denied'}), 403
    
    # Check if question can be deleted (same rules as editing)
    can_edit, reason = can_user_edit_question(user, question)
    if not can_edit:
        return jsonify({'message': f'Cannot delete: {reason}'}), 403
    
    db.session.delete(question)
    db.session.commit()
    return '', 204



@app.route('/api/generate-paper', methods=['POST'])
@role_required(['Faculty', 'Moderator', 'HOD', 'COE'])
def generate_paper():
    data = request.json
    
    subject_name = data.get('subject_name', 'Sample Subject')
    total_marks = data.get('total_marks', 100)
    num_questions = data.get('num_questions', 10)
    semester = data.get('semester')
    subject_code = data.get('subject_code')
    difficulty_ratio = data.get('difficulty_ratio', {
        'Easy': 40,
        'Moderate': 40,
        'Hard': 20
    })
    
    # Get approved questions for the subject
    query = Question.query.filter_by(final_status='approved')
    if semester:
        query = query.filter_by(semester=semester)
    if subject_code:
        query = query.filter_by(subject_code=subject_code)
    
    questions = query.all()
    
    # Generate paper
    selected_questions = pdf_generator.select_questions(
        questions, total_marks, num_questions, difficulty_ratio
    )
    
    # Generate PDF
    pdf_path = pdf_generator.generate_pdf(
        selected_questions, subject_name, total_marks
    )
    
    return send_file(pdf_path, as_attachment=True, 
                    download_name=f'{subject_name}_question_paper.pdf')

@app.route('/api/upload-image', methods=['POST'])
@jwt_required()
def upload_image():
    if 'image' not in request.files:
        return jsonify({'error': 'No image file'}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    filename = f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{file.filename}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)
    
    return jsonify({'image_path': filepath})

@app.route('/api/upload-profile-photo', methods=['POST'])
@jwt_required()
def upload_profile_photo():
    try:
        current_user_id = get_jwt_identity()
        user = User.query.get(int(current_user_id))
        
        if 'photo' not in request.files:
            return jsonify({'error': 'No photo file'}), 400
        
        file = request.files['photo']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Check file type
        allowed_extensions = {'png', 'jpg', 'jpeg', 'gif'}
        if not ('.' in file.filename and file.filename.rsplit('.', 1)[1].lower() in allowed_extensions):
            return jsonify({'error': 'Invalid file type. Only PNG, JPG, JPEG, and GIF are allowed'}), 400
        
        # Create profile photos directory if it doesn't exist
        profile_photos_dir = os.path.join(app.config['UPLOAD_FOLDER'], 'profile_photos')
        os.makedirs(profile_photos_dir, exist_ok=True)
        
        # Generate unique filename
        filename = f"profile_{user.id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.{file.filename.rsplit('.', 1)[1].lower()}"
        filepath = os.path.join(profile_photos_dir, filename)
        
        # Delete old profile photo if exists
        if user.profile_photo and os.path.exists(user.profile_photo):
            try:
                os.remove(user.profile_photo)
            except:
                pass  # Ignore if file doesn't exist or can't be deleted
        
        # Save new photo
        file.save(filepath)
        
        # Update user profile photo path (store relative path with forward slashes)
        relative_path = f"profile_photos/{filename}"
        user.profile_photo = relative_path
        db.session.commit()
        
        return jsonify({
            'message': 'Profile photo uploaded successfully',
            'profile_photo': relative_path,
            'user': user.to_dict()
        })
        
    except Exception as e:
        return jsonify({'error': 'Failed to upload profile photo', 'details': str(e)}), 500



@app.route('/api/profile-photo/<filename>')
def serve_profile_photo(filename):
    """Serve profile photos"""
    try:
        profile_photos_dir = os.path.join(app.config['UPLOAD_FOLDER'], 'profile_photos')
        return send_from_directory(profile_photos_dir, filename)
    except Exception as e:
        return jsonify({'error': 'Photo not found'}), 404

# Utility Routes
@app.route('/api/departments', methods=['GET'])
@jwt_required()
def get_departments():
    """Get all active departments (from departments table)"""
    try:
        departments = Department.query.filter_by(is_active=True).order_by(Department.name).all()
        return jsonify([{
            'id': dept.id,
            'name': dept.name,
            'code': dept.code
        } for dept in departments])
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/semesters', methods=['GET'])
@jwt_required()
def get_semesters():
    """Get all available semesters"""
    semesters = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
    return jsonify(semesters)

@app.route('/api/branches', methods=['GET'])
@jwt_required()
def get_branches():
    """Get all available branches/departments"""
    branches = [
        'Computer Science & Engineering',
        'CSE – Data Science (CSE-DS)',
        'CSE – Cyber Security (CSE-CY)', 
        'CSE – Artificial Intelligence (CSE-AI)',
        'ECE', 
        'Mechanical',
        'Civil Engineering',
        'Information Science & Engineering',
        'EEE',
        'MBA',
        'MCA'
    ]
    return jsonify(branches)

@app.route('/api/subjects', methods=['GET'])
@jwt_required()
def get_subjects():
    """Get subjects by department and semester (from database)"""
    try:
        semester = request.args.get('semester')
        branch = request.args.get('branch')
        department = request.args.get('department')
        department_id = request.args.get('department_id', type=int)
        
        # Use department if provided, otherwise use branch for backward compatibility
        dept_key = department if department else branch
    
        # Query from database
        query = Subject.query.filter_by(is_active=True)
        
        # Handle department_id
        if department_id:
            query = query.filter_by(department_id=department_id)
        # Handle department name
        elif dept_key:
            dept = Department.query.filter_by(name=dept_key).first()
            if dept:
                query = query.filter_by(department_id=dept.id)
        
        # Handle semester
        if semester:
            query = query.filter_by(semester=semester)
        
        subjects = query.order_by(Subject.subject_code).all()
        return jsonify([{
            'id': subj.id,
            'code': subj.subject_code,
            'name': subj.subject_name,
            'credits': subj.credits
        } for subj in subjects])
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Keep old hardcoded mapping as fallback (will be removed later)
def get_subjects_old_fallback():
    subject_mapping_old = {
        'I': {
            'Computer Science & Engineering': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Programming in C', 'code': 'CS101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'CSE – Data Science (CSE-DS)': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Programming in C', 'code': 'CS101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'CSE – Cyber Security (CSE-CY)': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Programming in C', 'code': 'CS101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'CSE – Artificial Intelligence (CSE-AI)': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Programming in C', 'code': 'CS101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'ECE': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Basic Electronics', 'code': 'EC101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'Mechanical': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Engineering Drawing', 'code': 'ME101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'Civil Engineering': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Engineering Drawing', 'code': 'CE101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'Information Science & Engineering': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Programming Fundamentals', 'code': 'IT101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ],
            'EEE': [
                {'name': 'Mathematics I', 'code': 'MA101'},
                {'name': 'Physics', 'code': 'PH101'},
                {'name': 'Chemistry', 'code': 'CH101'},
                {'name': 'Basic Electrical Engineering', 'code': 'EE101'},
                {'name': 'English Communication', 'code': 'EN101'}
            ]
        },
        'II': {
            'Computer Science & Engineering': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Data Structures', 'code': 'CS201'},
                {'name': 'Digital Logic Design', 'code': 'CS202'},
                {'name': 'Object Oriented Programming', 'code': 'CS203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'CSE – Data Science (CSE-DS)': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Data Structures', 'code': 'CS201'},
                {'name': 'Digital Logic Design', 'code': 'CS202'},
                {'name': 'Object Oriented Programming', 'code': 'CS203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'CSE – Cyber Security (CSE-CY)': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Data Structures', 'code': 'CS201'},
                {'name': 'Digital Logic Design', 'code': 'CS202'},
                {'name': 'Object Oriented Programming', 'code': 'CS203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'CSE – Artificial Intelligence (CSE-AI)': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Data Structures', 'code': 'CS201'},
                {'name': 'Digital Logic Design', 'code': 'CS202'},
                {'name': 'Object Oriented Programming', 'code': 'CS203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'ECE': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Circuit Analysis', 'code': 'EC201'},
                {'name': 'Electronic Devices', 'code': 'EC202'},
                {'name': 'Signals and Systems', 'code': 'EC203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'Mechanical': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Thermodynamics', 'code': 'ME201'},
                {'name': 'Strength of Materials', 'code': 'ME202'},
                {'name': 'Manufacturing Processes', 'code': 'ME203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'Civil Engineering': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Surveying', 'code': 'CE201'},
                {'name': 'Building Materials', 'code': 'CE202'},
                {'name': 'Fluid Mechanics', 'code': 'CE203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'Information Science & Engineering': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Data Structures', 'code': 'IT201'},
                {'name': 'Computer Networks', 'code': 'IT202'},
                {'name': 'Database Systems', 'code': 'IT203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ],
            'EEE': [
                {'name': 'Mathematics II', 'code': 'MA201'},
                {'name': 'Circuit Analysis', 'code': 'EE201'},
                {'name': 'Electrical Machines', 'code': 'EE202'},
                {'name': 'Power Systems', 'code': 'EE203'},
                {'name': 'Environmental Science', 'code': 'ES201'}
            ]
        },
        'III': {
            'Computer Science & Engineering': [
                {'name': 'Computer Organization', 'code': 'CS301'},
                {'name': 'Operating Systems', 'code': 'CS302'},
                {'name': 'Database Management Systems', 'code': 'CS303'},
                {'name': 'Software Engineering', 'code': 'CS304'},
                {'name': 'Computer Networks', 'code': 'CS305'}
            ],
            'CSE – Data Science (CSE-DS)': [
                {'name': 'Statistics for Data Science', 'code': 'DS301'},
                {'name': 'Python Programming', 'code': 'DS302'},
                {'name': 'Database Systems', 'code': 'DS303'},
                {'name': 'Data Structures & Algorithms', 'code': 'DS304'},
                {'name': 'Linear Algebra', 'code': 'DS305'}
            ],
            'ECE': [
                {'name': 'Analog Electronics', 'code': 'EC301'},
                {'name': 'Digital Electronics', 'code': 'EC302'},
                {'name': 'Microprocessors', 'code': 'EC303'},
                {'name': 'Communication Systems', 'code': 'EC304'},
                {'name': 'Control Systems', 'code': 'EC305'}
            ],
            'Mechanical': [
                {'name': 'Machine Design', 'code': 'ME301'},
                {'name': 'Heat Transfer', 'code': 'ME302'},
                {'name': 'Fluid Mechanics', 'code': 'ME303'},
                {'name': 'Manufacturing Technology', 'code': 'ME304'},
                {'name': 'Engineering Materials', 'code': 'ME305'}
            ],
            'Civil Engineering': [
                {'name': 'Structural Analysis', 'code': 'CE301'},
                {'name': 'Concrete Technology', 'code': 'CE302'},
                {'name': 'Soil Mechanics', 'code': 'CE303'},
                {'name': 'Transportation Engineering', 'code': 'CE304'},
                {'name': 'Water Resources Engineering', 'code': 'CE305'}
            ],
            'Information Science & Engineering': [
                {'name': 'Computer Organization', 'code': 'IS301'},
                {'name': 'Operating Systems', 'code': 'IS302'},
                {'name': 'Database Management Systems', 'code': 'IS303'},
                {'name': 'Software Engineering', 'code': 'IS304'},
                {'name': 'Web Technologies', 'code': 'IS305'}
            ],
            'EEE': [
                {'name': 'Power Electronics', 'code': 'EE301'},
                {'name': 'Electrical Machines II', 'code': 'EE302'},
                {'name': 'Control Systems', 'code': 'EE303'},
                {'name': 'Power Systems I', 'code': 'EE304'},
                {'name': 'Measurements & Instrumentation', 'code': 'EE305'}
            ]
        },
        'V': {
            'Computer Science & Engineering': [
                {'name': 'Software Engineering', 'code': 'CS501'},
                {'name': 'Computer Networks', 'code': 'CS502'},
                {'name': 'Web Technologies', 'code': 'CS503'},
                {'name': 'Mobile Computing', 'code': 'CS504'},
                {'name': 'Artificial Intelligence', 'code': 'CS505'}
            ],
            'CSE – Data Science (CSE-DS)': [
                {'name': 'Machine Learning', 'code': 'DS501'},
                {'name': 'Data Analytics', 'code': 'DS502'},
                {'name': 'Big Data Technologies', 'code': 'DS503'},
                {'name': 'Statistical Methods', 'code': 'DS504'},
                {'name': 'Data Visualization', 'code': 'DS505'}
            ],
            'CSE – Cyber Security (CSE-CY)': [
                {'name': 'Network Security', 'code': 'CY501'},
                {'name': 'Cryptography', 'code': 'CY502'},
                {'name': 'Ethical Hacking', 'code': 'CY503'},
                {'name': 'Digital Forensics', 'code': 'CY504'},
                {'name': 'Security Audit', 'code': 'CY505'}
            ],
            'CSE – Artificial Intelligence (CSE-AI)': [
                {'name': 'Artificial Intelligence', 'code': 'AI501'},
                {'name': 'Machine Learning', 'code': 'AI502'},
                {'name': 'Deep Learning', 'code': 'AI503'},
                {'name': 'Natural Language Processing', 'code': 'AI504'},
                {'name': 'Computer Vision', 'code': 'AI505'}
            ],
            'MBA': [
                {'name': 'Strategic Management', 'code': 'MB501'},
                {'name': 'Financial Management', 'code': 'MB502'},
                {'name': 'Marketing Management', 'code': 'MB503'},
                {'name': 'Human Resource Management', 'code': 'MB504'},
                {'name': 'Operations Management', 'code': 'MB505'}
            ],
            'MCA': [
                {'name': 'Advanced Java Programming', 'code': 'MCA501'},
                {'name': 'Software Project Management', 'code': 'MCA502'},
                {'name': 'Data Mining', 'code': 'MCA503'},
                {'name': 'Network Security', 'code': 'MCA504'},
                {'name': 'Mobile Application Development', 'code': 'MCA505'}
            ],
            'Information Science & Engineering': [
                {'name': 'Software Engineering', 'code': 'IS501'},
                {'name': 'Computer Networks', 'code': 'IS502'},
                {'name': 'Web Technologies', 'code': 'IS503'},
                {'name': 'Information Security', 'code': 'IS504'},
                {'name': 'Cloud Computing', 'code': 'IS505'}
            ],
            'ECE': [
                {'name': 'Digital Signal Processing', 'code': 'EC501'},
                {'name': 'VLSI Design', 'code': 'EC502'},
                {'name': 'Wireless Communication', 'code': 'EC503'},
                {'name': 'Embedded Systems', 'code': 'EC504'},
                {'name': 'Optical Communication', 'code': 'EC505'}
            ],
            'Mechanical': [
                {'name': 'Automobile Engineering', 'code': 'ME501'},
                {'name': 'Finite Element Analysis', 'code': 'ME502'},
                {'name': 'Industrial Engineering', 'code': 'ME503'},
                {'name': 'Refrigeration & Air Conditioning', 'code': 'ME504'},
                {'name': 'CAD/CAM', 'code': 'ME505'}
            ],
            'Civil Engineering': [
                {'name': 'Design of Structures', 'code': 'CE501'},
                {'name': 'Geotechnical Engineering', 'code': 'CE502'},
                {'name': 'Environmental Engineering', 'code': 'CE503'},
                {'name': 'Highway Engineering', 'code': 'CE504'},
                {'name': 'Construction Management', 'code': 'CE505'}
            ],
            'EEE': [
                {'name': 'Power System Analysis', 'code': 'EE501'},
                {'name': 'Power Electronics', 'code': 'EE502'},
                {'name': 'Control Systems', 'code': 'EE503'},
                {'name': 'Electrical Machine Design', 'code': 'EE504'},
                {'name': 'High Voltage Engineering', 'code': 'EE505'}
            ]
        }
    }
    
    if semester and dept_key:
        subjects = subject_mapping.get(semester, {}).get(dept_key, [])
        if subjects:
            return jsonify(subjects)
        else:
            # Return empty array for unmapped combinations
            return jsonify([])
    
    # If no semester or department specified, return empty array
    if not semester or not dept_key:
        return jsonify([])
    
    # Old fallback code (kept for reference, not used)
    pass

def create_admin_user():
    """Create default admin user if none exists."""
    admin = User.query.filter_by(role='Admin').first()
    if not admin:
        admin = User(
            name='System Administrator',
            username='admin',
            role='Admin',
            department='Administration'
        )
        admin.set_password('admin123')
        admin.is_first_login = False
        db.session.add(admin)
        db.session.commit()
        print("Default admin user created: username='admin', password='admin123'")

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        create_admin_user()
    app.run(debug=True, port=5000)