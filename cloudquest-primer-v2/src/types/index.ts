export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type LearningGoal = 
  | 'Cloud Computing' 
  | 'Backend Engineering' 
  | 'System Design';

export type LearningStyle = 
  | 'Scenario-Based Learning' 
  | 'Guided Questions' 
  | 'Short Explanations';

export type DailyTimeBudget = '10 mins' | '20 mins' | '30 mins' | '45+ mins';

export type ScenarioCategory = 
  | 'Cloud Infrastructure' 
  | 'Backend Engineering' 
  | 'System Design' 
  | 'Cloud Operations & Security';

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface UserProfile {
  userId: string;
  name: string;
  skillLevel: SkillLevel;
  learningGoals: LearningGoal[];
  preferredLearningStyle: LearningStyle;
  dailyTimeBudget: DailyTimeBudget;
  cloudKnowledgeSelfRating: number; // 1-5 scale
  isOnboarded: boolean;
  createdAt: string;
}

export interface DecisionOption {
  id: string; // e.g. "opt-a"
  text: string;
  isOptimal: boolean;
  score: number; // e.g. 100 for optimal, 40 for suboptimal, 10 for dangerous
  operationalConsequences: string;
  tradeOffAnalysis: string;
  knowledgeGapIdentified?: string;
  systemImpact: {
    latency: 'reduced' | 'increased' | 'unchanged' | 'critical';
    cost: 'reduced' | 'increased' | 'significantly_increased' | 'unchanged';
    availability: 'improved' | 'degraded' | 'unchanged';
    security: 'improved' | 'compromised' | 'unchanged';
  };
  nextStepId?: string; // For scenario branching
}

export interface SocraticQuestion {
  question: string;
  options: {
    id: string;
    text: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export interface ScenarioStep {
  stepId: string;
  stepNumber: number;
  totalSteps: number;
  title: string;
  problemDescription: string;
  operationalContext: string;
  constraints: string[];
  systemMetrics: {
    cpuUtilization: string;
    memoryUtilization: string;
    p99Latency: string;
    errorRate: string;
    databaseIops: string;
  };
  diagramState?: {
    nodes: Array<{ id: string; label: string; status: 'healthy' | 'stressed' | 'down' | 'scaling'; type: string }>;
    connections: Array<{ from: string; to: string; status: 'normal' | 'congested' | 'failed' }>;
  };
  decisionOptions: DecisionOption[];
  socraticFollowUp: SocraticQuestion;
  hints: string[];
  technicalConceptsExplained: {
    concept: string;
    summary: string;
    keyTakeaway: string;
  }[];
}

export interface Scenario {
  scenarioId: string;
  title: string;
  category: ScenarioCategory;
  difficulty: Difficulty;
  estimatedMinutes: number;
  learningObjectives: string[];
  prerequisiteConcepts: string[];
  systemOverview: string;
  initialStepId: string;
  steps: Record<string, ScenarioStep>;
}

export interface ScenarioAttempt {
  attemptId: string;
  userId: string;
  scenarioId: string;
  scenarioTitle: string;
  category: ScenarioCategory;
  difficulty: Difficulty;
  selectedOptionIds: string[];
  stepOutcomes: Array<{
    stepId: string;
    chosenOptionId: string;
    isOptimal: boolean;
    hintsUsedCount: number;
    socraticAnsweredCorrectly: boolean;
  }>;
  totalScore: number;
  hintsUsedTotal: number;
  completionStatus: 'in_progress' | 'completed' | 'abandoned';
  resultSummary: string;
  knowledgeGapsIdentified: string[];
  startedAt: string;
  completedAt?: string;
}

export interface CategoryProgress {
  category: ScenarioCategory;
  scenariosAttempted: number;
  scenariosCompleted: number;
  averageScore: number;
  masteryLevel: 'Novice' | 'Competent' | 'Proficient' | 'Expert';
}

export interface LearningProgress {
  userId: string;
  streakDays: number;
  lastActiveDate: string;
  totalTimeSpentMinutes: number;
  completedScenarioIds: string[];
  categoryProgress: Record<ScenarioCategory, CategoryProgress>;
  identifiedKnowledgeGaps: string[];
  recommendedNextScenarioIds: string[];
  decisionStats: {
    totalOptimal: number;
    totalSuboptimal: number;
    totalCriticalMistakes: number;
    hintsRequested: number;
  };
}

export interface UsabilityFeedback {
  id: string;
  date: string;
  testerName: string;
  taskCompletion: {
    onboardingCompleted: boolean;
    scenarioFoundAndStarted: boolean;
    decisionSubmitted: boolean;
    feedbackUnderstood: boolean;
    progressLocated: boolean;
  };
  easeOfNavigationRating: number; // 1-5
  learningValueRating: number; // 1-5
  confusingElements: string;
  userReportedDifficulties: string;
  positiveObservations: string;
  suggestedImprovements: string;
}


// ============================================================================
// The Primer v2 — Davranışsal Telemetri (Veri Toplama Modu) & ONNX Sözleşmesi
// ============================================================================

export type TelemetrySource = 'gercek' | 'sentetik';

export interface TelemetryRow {
  oturum_id: string;
  kaynak: TelemetrySource;
  sahne_no: number;
  kullanici_seviyesi: 1 | 2 | 3;
  senaryo_zorlugu: 1 | 2 | 3;
  ilk_etkilesim_sn: number;
  karar_suresi_sn: number;
  sik_degistirme_sayisi: number;
  ardisik_yanlis_dal: number;
  onceki_ipucu_sayisi: number;
  sokratik_mudahale_gerekli: 0 | 1;
}

export interface TelemetrySessionState {
  oturum_id: string;
  sahne_no: number;
  ardisik_yanlis_dal: number;
  onceki_ipucu_sayisi: number;
  autoRotatePerScenario: boolean;
  rotateOnNextLaunch: boolean;
}

export interface ModelConfigContract {
  title: string;
  description: string;
  target: string;
  threshold: number;
  class_labels: Record<string, string>;
  classes: string[];
  features: Array<{
    name: keyof Omit<TelemetryRow, 'oturum_id' | 'kaynak' | 'sokratik_mudahale_gerekli'>;
    label: string;
    example: number;
  }>;
  metrics: Record<string, number>;
  seed: number;
}
