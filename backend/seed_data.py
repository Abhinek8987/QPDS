from app import app, db, Question
from utils.classifier import QuestionClassifier

def seed_sample_questions():
    """Add sample questions for testing."""
    
    classifier = QuestionClassifier()
    
    sample_questions = [
        {
            'question_text': '<p><strong>Define</strong> what is an algorithm and <em>list</em> its characteristics.</p>',
            'marks': 5,
            'unit': 'Introduction to Programming'
        },
        {
            'question_text': '''<p>Explain the difference between <strong>linear search</strong> and <strong>binary search</strong> algorithms with examples.</p>
            <table style="border-collapse: collapse; width: 100%; border: 1px solid #ccc;">
                <tr><th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px;">Algorithm</th><th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px;">Time Complexity</th><th style="border: 1px solid #ccc; background-color: #f5f5f5; padding: 8px;">Space Complexity</th></tr>
                <tr><td style="border: 1px solid #ccc; padding: 8px;">Linear Search</td><td style="border: 1px solid #ccc; padding: 8px;">O(n)</td><td style="border: 1px solid #ccc; padding: 8px;">O(1)</td></tr>
                <tr><td style="border: 1px solid #ccc; padding: 8px;">Binary Search</td><td style="border: 1px solid #ccc; padding: 8px;">O(log n)</td><td style="border: 1px solid #ccc; padding: 8px;">O(1)</td></tr>
            </table>''',
            'marks': 10,
            'unit': 'Searching Algorithms'
        },
        {
            'question_text': 'Design and implement a complete binary search tree with insertion, deletion, and traversal operations.',
            'marks': 15,
            'unit': 'Data Structures'
        },
        {
            'question_text': 'What is the time complexity of bubble sort algorithm?',
            'marks': 3,
            'unit': 'Sorting Algorithms'
        },
        {
            'question_text': '''<h3>Compare and contrast stack and queue data structures</h3>
            <p>Include the following points in your answer:</p>
            <ul>
                <li><strong>LIFO vs FIFO</strong> principles</li>
                <li>Basic operations and their <em>time complexity</em></li>
                <li>Real-world applications</li>
                <li>Implementation differences</li>
            </ul>''',
            'marks': 8,
            'unit': 'Data Structures'
        },
        {
            'question_text': 'Analyze the performance of different sorting algorithms and justify which one to use for large datasets.',
            'marks': 12,
            'unit': 'Sorting Algorithms'
        },
        {
            'question_text': 'List the basic operations that can be performed on an array.',
            'marks': 4,
            'unit': 'Arrays'
        },
        {
            'question_text': 'Describe how hash tables work and explain collision resolution techniques.',
            'marks': 10,
            'unit': 'Hashing'
        },
        {
            'question_text': 'Create an efficient algorithm to find the shortest path between two nodes in a weighted graph.',
            'marks': 20,
            'unit': 'Graph Algorithms'
        },
        {
            'question_text': 'Name the different types of tree traversal methods.',
            'marks': 3,
            'unit': 'Trees'
        },
        {
            'question_text': 'Calculate the height of a binary tree with 15 nodes in the worst case.',
            'marks': 5,
            'unit': 'Trees'
        },
        {
            'question_text': 'Evaluate the trade-offs between using arrays versus linked lists for different scenarios.',
            'marks': 12,
            'unit': 'Data Structures'
        }
    ]
    
    with app.app_context():
        # Clear existing questions
        Question.query.delete()
        
        # Add sample questions
        for q_data in sample_questions:
            difficulty = classifier.classify_question(q_data['question_text'])
            
            question = Question(
                question_text=q_data['question_text'],
                marks=q_data['marks'],
                unit=q_data['unit'],
                difficulty=difficulty
            )
            
            db.session.add(question)
            print(f"Added: {q_data['question_text'][:50]}... -> {difficulty}")
        
        db.session.commit()
        print(f"\nSeeded {len(sample_questions)} sample questions successfully!")

if __name__ == '__main__':
    seed_sample_questions()