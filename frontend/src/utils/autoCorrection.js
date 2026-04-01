// Auto-Correction System for Rich Text Editor
// Safe Mode: Only corrects basic spelling mistakes without changing meaning

class AutoCorrection {
  constructor() {
    this.isEnabled = true
    this.isDisabledTemporarily = false
    this.disableTimeout = null
    
    // Safe spelling corrections - only basic mistakes
    this.spellingCorrections = {
      // Common typos
      'teh': 'the',
      'adn': 'and', 
      'waht': 'what',
      'hwo': 'how',
      'whihc': 'which',
      'recieve': 'receive',
      'seperate': 'separate',
      'definately': 'definitely',
      'occured': 'occurred',
      'begining': 'beginning',
      
      // Technical terms - common misspellings
      'algrithm': 'algorithm',
      'defnition': 'definition',
      'fucntion': 'function',
      'varialbe': 'variable',
      'lenght': 'length',
      'widht': 'width',
      'heigth': 'height',
      'databse': 'database',
      'netwrok': 'network',
      'compuer': 'computer',
      'programing': 'programming',
      'sofware': 'software',
      'hardwar': 'hardware',
      'systme': 'system',
      'proces': 'process',
      'memroy': 'memory',
      'storge': 'storage'
    }
    
    // Protected terms that should NEVER be auto-corrected
    this.protectedTerms = [
      'TCP', 'UDP', 'HTTP', 'HTTPS', 'FTP', 'SSH', 'API', 'URL', 'URI',
      'HTML', 'CSS', 'JavaScript', 'Python', 'Java', 'C++', 'SQL',
      'JSON', 'XML', 'AJAX', 'REST', 'SOAP', 'OAuth', 'JWT',
      'QuickSort', 'MergeSort', 'BubbleSort', 'HeapSort',
      'Polymorphism', 'Encapsulation', 'Inheritance', 'Abstraction',
      'ArrayList', 'HashMap', 'LinkedList', 'TreeMap',
      'MongoDB', 'MySQL', 'PostgreSQL', 'SQLite', 'Redis',
      'React', 'Angular', 'Vue', 'Node.js', 'Express',
      'GitHub', 'GitLab', 'Docker', 'Kubernetes', 'AWS'
    ]
  }  /
/ Check if auto-correction is currently enabled
  isActive() {
    return this.isEnabled && !this.isDisabledTemporarily
  }

  // Enable auto-correction
  enable() {
    this.isEnabled = true
  }

  // Disable auto-correction
  disable() {
    this.isEnabled = false
  }

  // Temporarily disable auto-correction for 10 seconds
  disableTemporarily() {
    this.isDisabledTemporarily = true
    if (this.disableTimeout) {
      clearTimeout(this.disableTimeout)
    }
    this.disableTimeout = setTimeout(() => {
      this.isDisabledTemporarily = false
    }, 10000) // 10 seconds
  }

  // Check if text contains protected content that shouldn't be auto-corrected
  containsProtectedContent(text) {
    // Check for LaTeX equations
    if (text.includes('\\(') || text.includes('\\[') || text.includes('$$')) {
      return true
    }
    
    // Check for code blocks or inline code
    if (text.includes('```') || text.includes('`')) {
      return true
    }
    
    // Check for HTML tags (tables, images, etc.)
    if (text.includes('<table') || text.includes('<img') || text.includes('<div')) {
      return true
    }
    
    // Check for protected technical terms
    for (const term of this.protectedTerms) {
      if (text.toLowerCase().includes(term.toLowerCase())) {
        return true
      }
    }
    
    return false
  }  /
/ Get spelling suggestions for a word
  getSpellingSuggestions(word) {
    if (!this.isActive()) return []
    
    const lowerWord = word.toLowerCase()
    const suggestions = []
    
    // Check direct spelling corrections
    if (this.spellingCorrections[lowerWord]) {
      suggestions.push({
        original: word,
        corrected: this.spellingCorrections[lowerWord],
        confidence: 95,
        type: 'spelling'
      })
    }
    
    return suggestions
  }

  // Analyze text and return suggestions (safe mode)
  analyzeText(text) {
    if (!this.isActive() || !text || text.trim().length === 0) {
      return { suggestions: [], hasProtectedContent: false }
    }

    // Check for protected content
    if (this.containsProtectedContent(text)) {
      return { suggestions: [], hasProtectedContent: true }
    }

    const suggestions = []
    
    // Split text into words, preserving punctuation context
    const words = text.match(/\b\w+\b/g) || []
    
    for (const word of words) {
      const wordSuggestions = this.getSpellingSuggestions(word)
      suggestions.push(...wordSuggestions)
    }
    
    // Filter suggestions by confidence (only high confidence corrections)
    const highConfidenceSuggestions = suggestions.filter(s => s.confidence >= 90)
    
    return {
      suggestions: highConfidenceSuggestions,
      hasProtectedContent: false
    }
  }  //
 Apply corrections to text (safe mode)
  applyCorrections(text, suggestions) {
    if (!this.isActive() || !suggestions || suggestions.length === 0) {
      return text
    }

    let correctedText = text
    
    // Apply corrections in reverse order to maintain positions
    const sortedSuggestions = suggestions.sort((a, b) => 
      correctedText.lastIndexOf(b.original) - correctedText.lastIndexOf(a.original)
    )
    
    for (const suggestion of sortedSuggestions) {
      // Use word boundaries to ensure we don't replace parts of other words
      const regex = new RegExp(`\\b${suggestion.original}\\b`, 'gi')
      correctedText = correctedText.replace(regex, suggestion.corrected)
    }
    
    return correctedText
  }

  // Light auto-correction (TAB key) - only spelling
  performLightCorrection(text) {
    const analysis = this.analyzeText(text)
    
    if (analysis.hasProtectedContent) {
      return {
        correctedText: text,
        corrections: [],
        message: 'Auto-correction skipped: Protected content detected'
      }
    }
    
    const spellingCorrections = analysis.suggestions.filter(s => s.type === 'spelling')
    
    if (spellingCorrections.length === 0) {
      return {
        correctedText: text,
        corrections: [],
        message: 'No spelling corrections needed'
      }
    }
    
    const correctedText = this.applyCorrections(text, spellingCorrections)
    
    return {
      correctedText,
      corrections: spellingCorrections,
      message: `Applied ${spellingCorrections.length} spelling correction${spellingCorrections.length > 1 ? 's' : ''}`
    }
  } 
 // Medium correction (CTRL + SPACE) - spelling + basic grammar
  performMediumCorrection(text) {
    const analysis = this.analyzeText(text)
    
    if (analysis.hasProtectedContent) {
      return {
        correctedText: text,
        corrections: [],
        message: 'Auto-correction skipped: Protected content detected'
      }
    }
    
    // For now, medium correction is same as light (can be enhanced later)
    return this.performLightCorrection(text)
  }

  // Get suggestions with blue underline format
  getSuggestionsForUnderline(text) {
    const analysis = this.analyzeText(text)
    
    if (analysis.hasProtectedContent || analysis.suggestions.length === 0) {
      return []
    }
    
    return analysis.suggestions.map(suggestion => ({
      ...suggestion,
      startIndex: text.toLowerCase().indexOf(suggestion.original.toLowerCase()),
      endIndex: text.toLowerCase().indexOf(suggestion.original.toLowerCase()) + suggestion.original.length
    }))
  }
}

// Export singleton instance
export default new AutoCorrection()