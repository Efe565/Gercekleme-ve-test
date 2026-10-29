import { UserProfile, LearningProgress, ScenarioAttempt, UsabilityFeedback } from '../types';

const STORAGE_KEYS = {
  USER_PROFILE: 'cloudquest_user_profile_v1',
  LEARNING_PROGRESS: 'cloudquest_learning_progress_v1',
  ATTEMPTS: 'cloudquest_scenario_attempts_v1',
  USABILITY_FEEDBACK: 'cloudquest_usability_feedback_v1',
};

const DEFAULT_PROFILE: UserProfile = {
  userId: 'usr_default',
  name: 'Alex Cloudwright',
  skillLevel: 'Beginner',
  learningGoals: ['Cloud Computing', 'System Design'],
  preferredLearningStyle: 'Scenario-Based Learning',
  dailyTimeBudget: '20 mins',
  cloudKnowledgeSelfRating: 2,
  isOnboarded: false,
  createdAt: new Date().toISOString(),
};

const DEFAULT_PROGRESS: LearningProgress = {
  userId: 'usr_default',
  streakDays: 1,
  lastActiveDate: new Date().toISOString().split('T')[0],
  totalTimeSpentMinutes: 0,
  completedScenarioIds: [],
  categoryProgress: {
    'Cloud Infrastructure': {
      category: 'Cloud Infrastructure',
      scenariosAttempted: 0,
      scenariosCompleted: 0,
      averageScore: 0,
      masteryLevel: 'Novice',
    },
    'Backend Engineering': {
      category: 'Backend Engineering',
      scenariosAttempted: 0,
      scenariosCompleted: 0,
      averageScore: 0,
      masteryLevel: 'Novice',
    },
    'System Design': {
      category: 'System Design',
      scenariosAttempted: 0,
      scenariosCompleted: 0,
      averageScore: 0,
      masteryLevel: 'Novice',
    },
    'Cloud Operations & Security': {
      category: 'Cloud Operations & Security',
      scenariosAttempted: 0,
      scenariosCompleted: 0,
      averageScore: 0,
      masteryLevel: 'Novice',
    },
  },
  identifiedKnowledgeGaps: [],
  recommendedNextScenarioIds: ['traffic-spike-01'],
  decisionStats: {
    totalOptimal: 0,
    totalSuboptimal: 0,
    totalCriticalMistakes: 0,
    hintsRequested: 0,
  },
};

export class StorageService {
  // User Profile
  static getUserProfile(): UserProfile {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      if (!data) return DEFAULT_PROFILE;
      return JSON.parse(data) as UserProfile;
    } catch {
      return DEFAULT_PROFILE;
    }
  }

  static saveUserProfile(profile: UserProfile): void {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
    } catch (e) {
      console.error('Failed to save user profile:', e);
    }
  }

  // Learning Progress
  static getLearningProgress(): LearningProgress {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LEARNING_PROGRESS);
      if (!data) return DEFAULT_PROGRESS;
      return JSON.parse(data) as LearningProgress;
    } catch {
      return DEFAULT_PROGRESS;
    }
  }

  static saveLearningProgress(progress: LearningProgress): void {
    try {
      localStorage.setItem(STORAGE_KEYS.LEARNING_PROGRESS, JSON.stringify(progress));
    } catch (e) {
      console.error('Failed to save learning progress:', e);
    }
  }

  // Scenario Attempts
  static getAttempts(): ScenarioAttempt[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ATTEMPTS);
      if (!data) return [];
      return JSON.parse(data) as ScenarioAttempt[];
    } catch {
      return [];
    }
  }

  static saveAttempt(attempt: ScenarioAttempt): void {
    try {
      const attempts = this.getAttempts();
      const existingIdx = attempts.findIndex((a) => a.attemptId === attempt.attemptId);
      if (existingIdx >= 0) {
        attempts[existingIdx] = attempt;
      } else {
        attempts.unshift(attempt);
      }
      localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(attempts));
    } catch (e) {
      console.error('Failed to save attempt:', e);
    }
  }

  // Usability Feedback (Section 12)
  static getUsabilityFeedback(): UsabilityFeedback[] {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USABILITY_FEEDBACK);
      if (!data) return [];
      return JSON.parse(data) as UsabilityFeedback[];
    } catch {
      return [];
    }
  }

  static saveUsabilityFeedback(feedback: UsabilityFeedback): void {
    try {
      const allFeedback = this.getUsabilityFeedback();
      allFeedback.unshift(feedback);
      localStorage.setItem(STORAGE_KEYS.USABILITY_FEEDBACK, JSON.stringify(allFeedback));
    } catch (e) {
      console.error('Failed to save usability feedback:', e);
    }
  }

  // Factory Reset
  static resetAllData(): void {
    localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
    localStorage.removeItem(STORAGE_KEYS.LEARNING_PROGRESS);
    localStorage.removeItem(STORAGE_KEYS.ATTEMPTS);
    localStorage.removeItem(STORAGE_KEYS.USABILITY_FEEDBACK);
  }

  // Sample Data Loader (clearly tagged as sample data per Section 6)
  static loadSampleData(): void {
    const sampleProfile: UserProfile = {
      userId: 'usr_sample_student',
      name: 'Jordan Rivera',
      skillLevel: 'Intermediate',
      learningGoals: ['Cloud Computing', 'System Design'],
      preferredLearningStyle: 'Scenario-Based Learning',
      dailyTimeBudget: '20 mins',
      cloudKnowledgeSelfRating: 3,
      isOnboarded: true,
      createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
    };

    const sampleProgress: LearningProgress = {
      userId: 'usr_sample_student',
      streakDays: 4,
      lastActiveDate: new Date().toISOString().split('T')[0],
      totalTimeSpentMinutes: 48,
      completedScenarioIds: ['traffic-spike-01'],
      categoryProgress: {
        'Cloud Infrastructure': {
          category: 'Cloud Infrastructure',
          scenariosAttempted: 1,
          scenariosCompleted: 0,
          averageScore: 60,
          masteryLevel: 'Novice',
        },
        'Backend Engineering': {
          category: 'Backend Engineering',
          scenariosAttempted: 0,
          scenariosCompleted: 0,
          averageScore: 0,
          masteryLevel: 'Novice',
        },
        'System Design': {
          category: 'System Design',
          scenariosAttempted: 2,
          scenariosCompleted: 1,
          averageScore: 90,
          masteryLevel: 'Competent',
        },
        'Cloud Operations & Security': {
          category: 'Cloud Operations & Security',
          scenariosAttempted: 1,
          scenariosCompleted: 0,
          averageScore: 50,
          masteryLevel: 'Novice',
        },
      },
      identifiedKnowledgeGaps: [
        'Read-Replica Lag & Consistency Boundaries',
        'Storage Public Access Governance'
      ],
      recommendedNextScenarioIds: ['security-iam-01', 'system-design-microservices-01'],
      decisionStats: {
        totalOptimal: 4,
        totalSuboptimal: 2,
        totalCriticalMistakes: 0,
        hintsRequested: 1,
      },
    };

    const sampleAttempt: ScenarioAttempt = {
      attemptId: 'att_sample_01',
      userId: 'usr_sample_student',
      scenarioId: 'traffic-spike-01',
      scenarioTitle: 'Traffic Spike: Your Application Is Becoming Unresponsive',
      category: 'System Design',
      difficulty: 'Beginner',
      selectedOptionIds: ['opt-b-inspect-telemetry', 'opt-2a-cache-aside-and-replicas'],
      stepOutcomes: [
        {
          stepId: 'step-1-triage',
          chosenOptionId: 'opt-b-inspect-telemetry',
          isOptimal: true,
          hintsUsedCount: 0,
          socraticAnsweredCorrectly: true,
        },
        {
          stepId: 'step-2-resolution-optimal',
          chosenOptionId: 'opt-2a-cache-aside-and-replicas',
          isOptimal: true,
          hintsUsedCount: 1,
          socraticAnsweredCorrectly: true,
        },
      ],
      totalScore: 95,
      hintsUsedTotal: 1,
      completionStatus: 'completed',
      resultSummary: 'Diagnosed telemetry without panic and restored throughput with Cache-Aside Redis architecture.',
      knowledgeGapsIdentified: [],
      startedAt: new Date(Date.now() - 3600000).toISOString(),
      completedAt: new Date(Date.now() - 3000000).toISOString(),
    };

    this.saveUserProfile(sampleProfile);
    this.saveLearningProgress(sampleProgress);
    this.saveAttempt(sampleAttempt);
  }
}
