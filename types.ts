
export interface UserProfile {
  name: string;
  grade: number; // 2 to 6
  accuracyHistory: { date: string; accuracy: number }[];
  weakPoints: string[];
}

export interface LearningNode {
  id: string;
  title: string;
  description: string;
  category: 'Algebra' | 'Geometry' | 'Probability' | 'NumberTheory' | 'Arithmetic' | 'Calculus' | 'Logic';
  status: 'locked' | 'active' | 'completed';
  level: string; // e.g., "Year 1", "Week 2"
  planType: 'year' | 'quarter' | 'month' | 'week' | 'day';
  children?: LearningNode[];
  tags?: string[]; // e.g., ["Mapping: High School Functions", "Mapping: Middle School Geometry"]
}

export interface VisualInfo {
  type: 'geometry' | 'clock' | 'fraction' | 'balance' | 'number_line' | 'grid';
  params: any; // Flexible params depending on type
}

export interface Question {
  id: string;
  text: string;
  type: 'calculation' | 'word' | 'choice';
  options?: string[]; // For multiple choice
  visualInfo?: VisualInfo; // For rendering images/graphics
  difficulty?: 'basic' | 'advanced' | 'deep'; // Added difficulty field
}

export interface Worksheet {
  id: string;
  topic: string;
  theme: string;
  date: string;
  questions: Question[];
  status: 'generated' | 'completed' | 'graded';
  accuracy?: number;
}

export interface Mistake {
  id: string;
  date: string;
  questionText: string;
  studentAnswer: string;
  correctAnswer: string;
  reason: string; // e.g., "Calculation Error", "Concept Misunderstanding"
  topic: string;
  sourceImageUrl?: string; // Link to the original upload
}

export interface GradingResult {
  accuracy: number;
  mistakes: Mistake[];
  feedback: string;
  suggestion: 'accelerate' | 'sustain' | 'remedial';
}

export interface GradedSubmission {
  id: string;
  date: string;
  imageUrl: string; // Base64 or URL
  result: GradingResult;
  topic: string;
}

// --- New Config Types ---
export type LLMProvider = 'gemini' | 'openai' | 'deepseek' | 'custom';

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  baseUrl?: string; // For OpenAI compatible endpoints
  modelName: string;
}

export interface AppContextType {
  profile: UserProfile;
  path: LearningNode[];
  mistakes: Mistake[];
  worksheets: Worksheet[];
  gradedSubmissions: GradedSubmission[];
  llmConfig: LLMConfig;
  addWorksheet: (ws: Worksheet) => void;
  deleteWorksheet: (id: string) => void;
  addMistakes: (newMistakes: Mistake[]) => void;
  addGradedSubmission: (submission: GradedSubmission) => void;
  updateAccuracy: (acc: number) => void;
  updateProfile: (name: string, grade: number) => void;
  updatePath: (newPath: LearningNode[]) => void;
  updateLLMConfig: (config: LLMConfig) => void;
}
