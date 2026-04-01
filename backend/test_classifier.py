from utils.classifier import QuestionClassifier

def test_classifier():
    """Test the question classifier with sample questions."""
    
    classifier = QuestionClassifier()
    
    test_questions = [
        "Define what is a variable in programming.",
        "Explain how bubble sort algorithm works with an example.",
        "Design a complete database schema for an e-commerce application.",
        "List the basic data types in Python.",
        "Compare the performance of different sorting algorithms.",
        "Create an efficient solution for the traveling salesman problem.",
        "What is the output of the following code snippet?",
        "Analyze the time complexity of the given recursive function.",
        "Evaluate the pros and cons of using microservices architecture."
    ]
    
    print("Testing Question Classifier")
    print("=" * 50)
    
    for question in test_questions:
        difficulty = classifier.classify_question(question)
        explanation = classifier.get_classification_explanation(question)
        
        print(f"\nQuestion: {question}")
        print(f"Classification: {difficulty}")
        print(f"Matched Keywords: {', '.join(explanation['matched_keywords'])}")
        print(f"Word Count: {explanation['word_count']}")
        print("-" * 50)

if __name__ == '__main__':
    test_classifier()