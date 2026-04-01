#!/usr/bin/env python3
"""
Seed data for Role-Based Access Control system.
"""

from app import app, db, User, Question
from utils.classifier import QuestionClassifier

def seed_rbac_data():
    """Add sample users and questions for RBAC testing."""
    
    classifier = QuestionClassifier()
    
    with app.app_context():
        # Clear existing data
        Question.query.delete()
        User.query.delete()
        
        # Create users for each role
        users_data = [
            {
                'name': 'System Administrator',
                'username': 'admin',
                'password': 'admin123',
                'role': 'Admin',
                'department': 'Administration',
                'is_first_login': False
            },
            {
                'name': 'Dr. Rajesh Kumar',
                'username': 'rajesh.kumar',
                'password': 'password123',
                'role': 'COE',
                'department': 'Computer Science',
                'contact_no': '+91-9876543210',
                'address': 'Bengaluru, Karnataka',
                'is_first_login': False
            },
            {
                'name': 'Prof. Priya Sharma',
                'username': 'priya.sharma',
                'password': 'password123',
                'role': 'HOD',
                'department': 'Computer Science',
                'contact_no': '+91-9876543211',
                'address': 'Bengaluru, Karnataka',
                'is_first_login': False
            },
            {
                'name': 'Dr. Amit Patel',
                'username': 'amit.patel',
                'password': 'password123',
                'role': 'Moderator',
                'department': 'Computer Science',
                'contact_no': '+91-9876543212',
                'address': 'Bengaluru, Karnataka',
                'is_first_login': False
            },
            {
                'name': 'Ms. Sneha Reddy',
                'username': 'sneha.reddy',
                'password': 'password123',
                'role': 'Faculty',
                'department': 'Computer Science',
                'contact_no': '+91-9876543213',
                'address': 'Bengaluru, Karnataka',
                'is_first_login': True
            },
            {
                'name': 'Mr. Karthik Nair',
                'username': 'karthik.nair',
                'password': 'password123',
                'role': 'Faculty',
                'department': 'Computer Science',
                'contact_no': '+91-9876543214',
                'address': 'Bengaluru, Karnataka',
                'is_first_login': True
            }
        ]
        
        # Create users
        created_users = {}
        for user_data in users_data:
            user = User(
                name=user_data['name'],
                username=user_data['username'],
                role=user_data['role'],
                department=user_data['department'],
                contact_no=user_data.get('contact_no', ''),
                address=user_data.get('address', ''),
                is_first_login=user_data.get('is_first_login', True)
            )
            user.set_password(user_data['password'])
            db.session.add(user)
            created_users[user_data['role']] = user
            print(f"Created {user_data['role']}: {user_data['username']}")
        
        db.session.commit()
        
        # Get faculty user for questions
        faculty_user = User.query.filter_by(role='Faculty').first()
        
        # Create sample questions
        sample_questions = [
            {
                'question_text': '''<p><strong>Define</strong> what is an algorithm and list its characteristics.</p>
                <p>Include the following points:</p>
                <ul>
                    <li>Input and output specifications</li>
                    <li>Definiteness and effectiveness</li>
                    <li>Finiteness property</li>
                </ul>''',
                'marks': 5,
                'unit': 'Introduction to Programming',
                'semester': 'III',
                'subject_code': 'CS301',
                'co': 1,
                'kl': 1,
                'complexity': 'Easy'
            },
            {
                'question_text': '''<p>Compare the time complexities of different sorting algorithms:</p>
                <table style="border-collapse: collapse; width: 100%; border: 2px solid #333;">
                    <tr>
                        <th style="border: 1px solid #333; background-color: #f5f5f5; padding: 10px; text-align: center;">Algorithm</th>
                        <th style="border: 1px solid #333; background-color: #f5f5f5; padding: 10px; text-align: center;">Best Case</th>
                        <th style="border: 1px solid #333; background-color: #f5f5f5; padding: 10px; text-align: center;">Average Case</th>
                        <th style="border: 1px solid #333; background-color: #f5f5f5; padding: 10px; text-align: center;">Worst Case</th>
                    </tr>
                    <tr>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">Bubble Sort</td>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">O(n)</td>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">O(n<sup>2</sup>)</td>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">O(n<sup>2</sup>)</td>
                    </tr>
                    <tr>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">Quick Sort</td>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">O(n log n)</td>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">O(n log n)</td>
                        <td style="border: 1px solid #333; padding: 10px; text-align: center;">O(n<sup>2</sup>)</td>
                    </tr>
                </table>''',
                'marks': 10,
                'unit': 'Sorting Algorithms',
                'semester': 'III',
                'subject_code': 'CS301',
                'co': 2,
                'kl': 2,
                'complexity': 'Moderate'
            },
            {
                'question_text': '''<p>Solve the quadratic equation using the quadratic formula:</p>
                <p><span data-type="latex" data-latex="ax^2 + bx + c = 0" data-display="true">ax² + bx + c = 0</span></p>
                <p>The solution is given by:</p>
                <p><span data-type="latex" data-latex="x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" data-display="true">x = (-b ± √(b² - 4ac)) / 2a</span></p>
                <p>Given: a = 2, b = -7, c = 3</p>''',
                'marks': 8,
                'unit': 'Quadratic Equations',
                'semester': 'II',
                'subject_code': 'MA201',
                'co': 3,
                'kl': 3,
                'complexity': 'Moderate'
            },
            {
                'question_text': '''<h3>Design and implement a complete binary search tree</h3>
                <p>Your implementation should include:</p>
                <ol>
                    <li><strong>Insertion operation</strong> with proper balancing</li>
                    <li><strong>Deletion operation</strong> handling all three cases:
                        <ul>
                            <li>Node with no children</li>
                            <li>Node with one child</li>
                            <li>Node with two children</li>
                        </ul>
                    </li>
                    <li><strong>Traversal methods</strong> (in-order, pre-order, post-order)</li>
                    <li><strong>Search operation</strong> with time complexity analysis</li>
                </ol>
                <p>Also prove that the average time complexity for search is <span data-type="latex" data-latex="O(\\log n)" data-display="false">O(log n)</span>.</p>''',
                'marks': 20,
                'unit': 'Trees and BST',
                'semester': 'IV',
                'subject_code': 'CS401',
                'co': 4,
                'kl': 4,
                'complexity': 'Hard'
            }
        ]
        
        # Add sample questions
        for q_data in sample_questions:
            difficulty = classifier.classify_question(q_data['question_text'])
            
            question = Question(
                question_text=q_data['question_text'],
                marks=q_data['marks'],
                unit=q_data['unit'],
                semester=q_data['semester'],
                subject_code=q_data['subject_code'],
                co=q_data['co'],
                kl=q_data['kl'],
                complexity=q_data['complexity'],
                difficulty=difficulty,
                faculty_id=faculty_user.id,
                moderator_status='pending'
            )
            
            db.session.add(question)
            print(f"Added question: {q_data['question_text'][:50]}... -> {difficulty}")
        
        db.session.commit()
        
        print(f"\n✅ RBAC system seeded successfully!")
        print(f"👥 Created {len(users_data)} users")
        print(f"📝 Created {len(sample_questions)} sample questions")
        print("\n🔐 Login Credentials:")
        for user_data in users_data:
            print(f"   {user_data['role']}: {user_data['username']} / {user_data['password']}")

if __name__ == '__main__':
    seed_rbac_data()