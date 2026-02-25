export interface Question {
  id: string;
  type: 'multiple-choice' | 'fill-in-the-blank';
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
  difficulty: '初级' | '中级' | '高级';
  category: string;
}

export interface GrammarTopic {
  id: string;
  title: string;
  category: string;
  content: string; // Markdown content
  examples: { english: string; chinese: string }[];
  questions: Question[];
}

export interface GrammarCategory {
  name: string;
  topics: { id: string; title: string }[];
}
