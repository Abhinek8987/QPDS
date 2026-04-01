import re
from typing import Dict, List

class QuestionClassifier:
    def __init__(self):
        # Bloom's taxonomy keywords for classification
        self.difficulty_keywords = {
            'Easy': {
                'verbs': ['define', 'list', 'identify', 'name', 'state', 'recall', 'recognize', 
                         'select', 'match', 'choose', 'find', 'show', 'spell', 'tell', 'what is'],
                'patterns': [r'\bwhat is\b', r'\bdefine\b', r'\blist\b', r'\bidentify\b', 
                           r'\bname\b', r'\bstate\b']
            },
            'Moderate': {
                'verbs': ['explain', 'describe', 'compare', 'contrast', 'demonstrate', 'interpret',
                         'summarize', 'classify', 'discuss', 'predict', 'associate', 'distinguish',
                         'estimate', 'differentiate', 'extend', 'illustrate', 'infer', 'outline',
                         'relate', 'rephrase', 'translate', 'apply', 'calculate', 'complete',
                         'examine', 'modify', 'operate', 'prepare', 'produce', 'show', 'solve',
                         'use', 'how', 'why'],
                'patterns': [r'\bexplain\b', r'\bdescribe\b', r'\bcompare\b', r'\bcontrast\b',
                           r'\bhow\b', r'\bwhy\b', r'\bapply\b', r'\bcalculate\b', r'\bsolve\b']
            },
            'Hard': {
                'verbs': ['analyze', 'break down', 'categorize', 'compare', 'contrast', 'diagram',
                         'deconstruct', 'differentiate', 'discriminate', 'distinguish', 'examine',
                         'experiment', 'identify', 'illustrate', 'infer', 'outline', 'relate',
                         'select', 'separate', 'evaluate', 'appraise', 'argue', 'assess', 'attach',
                         'choose', 'compare', 'defend', 'estimate', 'judge', 'predict', 'rate',
                         'core', 'select', 'support', 'value', 'critique', 'create', 'adapt',
                         'build', 'change', 'choose', 'combine', 'compile', 'compose', 'construct',
                         'design', 'develop', 'discuss', 'elaborate', 'estimate', 'formulate',
                         'happen', 'imagine', 'improve', 'invent', 'make up', 'maximize', 'minimize',
                         'modify', 'original', 'originate', 'plan', 'predict', 'propose', 'solution',
                         'solve', 'suppose', 'test', 'theory'],
                'patterns': [r'\banalyze\b', r'\bevaluate\b', r'\bcreate\b', r'\bdesign\b',
                           r'\bdevelop\b', r'\bformulate\b', r'\bcritique\b', r'\bassess\b']
            }
        }
    
    def classify_question(self, question_text: str) -> str:
        """
        Classify a question based on Bloom's taxonomy keywords and patterns.
        Returns: 'Easy', 'Moderate', or 'Hard'
        """
        question_lower = question_text.lower()
        
        # Score for each difficulty level
        scores = {'Easy': 0, 'Moderate': 0, 'Hard': 0}
        
        # Check for patterns and verbs
        for difficulty, keywords in self.difficulty_keywords.items():
            # Check verb matches
            for verb in keywords['verbs']:
                if verb in question_lower:
                    scores[difficulty] += 2
            
            # Check pattern matches (regex)
            for pattern in keywords['patterns']:
                if re.search(pattern, question_lower):
                    scores[difficulty] += 3
        
        # Additional heuristics
        # Questions with mathematical symbols or formulas tend to be harder
        if re.search(r'[∑∫∂√π∞≤≥≠±×÷]|\\[a-zA-Z]+', question_text):
            scores['Hard'] += 2
            scores['Moderate'] += 1
        
        # Questions with "how many", "calculate" are usually moderate
        if re.search(r'\bhow many\b|\bcalculate\b|\bcompute\b', question_lower):
            scores['Moderate'] += 2
        
        # Questions asking for definitions are usually easy
        if re.search(r'\bdefine\b|\bwhat is\b|\bwhat are\b', question_lower):
            scores['Easy'] += 3
        
        # Questions with "design", "create", "develop" are usually hard
        if re.search(r'\bdesign\b|\bcreate\b|\bdevelop\b|\bpropose\b', question_lower):
            scores['Hard'] += 3
        
        # Find the difficulty with highest score
        max_score = max(scores.values())
        
        # If no clear winner or tie, default based on question length and complexity
        if max_score == 0 or list(scores.values()).count(max_score) > 1:
            return self._classify_by_complexity(question_text)
        
        # Return the difficulty with highest score
        for difficulty, score in scores.items():
            if score == max_score:
                return difficulty
        
        return 'Moderate'  # Default fallback
    
    def _classify_by_complexity(self, question_text: str) -> str:
        """
        Fallback classification based on question complexity.
        """
        word_count = len(question_text.split())
        
        # Simple heuristic based on length and complexity indicators
        if word_count <= 8:
            return 'Easy'
        elif word_count <= 15:
            return 'Moderate'
        else:
            return 'Hard'
    
    def get_classification_explanation(self, question_text: str) -> Dict:
        """
        Get detailed explanation of why a question was classified a certain way.
        """
        difficulty = self.classify_question(question_text)
        question_lower = question_text.lower()
        
        matched_keywords = []
        for diff, keywords in self.difficulty_keywords.items():
            for verb in keywords['verbs']:
                if verb in question_lower:
                    matched_keywords.append(f"{verb} ({diff})")
        
        return {
            'difficulty': difficulty,
            'matched_keywords': matched_keywords,
            'word_count': len(question_text.split()),
            'has_math_symbols': bool(re.search(r'[∑∫∂√π∞≤≥≠±×÷]|\\[a-zA-Z]+', question_text))
        }