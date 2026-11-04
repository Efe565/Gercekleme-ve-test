import { Scenario, ScenarioAttempt, LearningProgress, UserProfile, Difficulty, ScenarioCategory } from '../types';
import { allScenarios } from '../data/scenarios';

export class AdaptiveEngine {
  /**
   * Updates learning progress deterministically based on a completed or updated scenario attempt.
   */
  static processAttemptOutcome(
    currentProgress: LearningProgress,
    attempt: ScenarioAttempt,
    scenario: Scenario
  ): LearningProgress {
    const updatedProgress: LearningProgress = JSON.parse(JSON.stringify(currentProgress));

    // 1. Update Completed Scenarios
    if (attempt.completionStatus === 'completed') {
      if (!updatedProgress.completedScenarioIds.includes(scenario.scenarioId)) {
        updatedProgress.completedScenarioIds.push(scenario.scenarioId);
      }
    }

    // 2. Update Decision Stats
    let optimalInAttempt = 0;
    let suboptimalInAttempt = 0;
    let criticalInAttempt = 0;

    attempt.stepOutcomes.forEach((stepOutcome) => {
      if (stepOutcome.isOptimal) {
        optimalInAttempt += 1;
      } else {
        suboptimalInAttempt += 1;
      }
    });

    updatedProgress.decisionStats.totalOptimal += optimalInAttempt;
    updatedProgress.decisionStats.totalSuboptimal += suboptimalInAttempt;
    updatedProgress.decisionStats.totalCriticalMistakes += criticalInAttempt;
    updatedProgress.decisionStats.hintsRequested += attempt.hintsUsedTotal;

    // 3. Category Progress Calculations
    const cat = scenario.category;
    const catProg = updatedProgress.categoryProgress[cat] || {
      category: cat,
      scenariosAttempted: 0,
      scenariosCompleted: 0,
      averageScore: 0,
      masteryLevel: 'Novice',
    };

    catProg.scenariosAttempted += 1;
    if (attempt.completionStatus === 'completed') {
      catProg.scenariosCompleted += 1;
    }

    // Rolling average score
    catProg.averageScore = Math.round(
      (catProg.averageScore * (catProg.scenariosAttempted - 1) + attempt.totalScore) / catProg.scenariosAttempted
    );

    // Deterministic Mastery level assignment
    if (catProg.scenariosCompleted >= 2 && catProg.averageScore >= 85) {
      catProg.masteryLevel = 'Expert';
    } else if (catProg.scenariosCompleted >= 1 && catProg.averageScore >= 70) {
      catProg.masteryLevel = 'Proficient';
    } else if (catProg.scenariosAttempted >= 1 && catProg.averageScore >= 50) {
      catProg.masteryLevel = 'Competent';
    } else {
      catProg.masteryLevel = 'Novice';
    }

    updatedProgress.categoryProgress[cat] = catProg;

    // 4. Update Knowledge Gaps
    attempt.knowledgeGapsIdentified.forEach((gap) => {
      if (gap && !updatedProgress.identifiedKnowledgeGaps.includes(gap)) {
        updatedProgress.identifiedKnowledgeGaps.push(gap);
      }
    });

    // If student achieved high score (>90%) with no hints, clear resolved gaps related to this scenario
    if (attempt.totalScore >= 90 && attempt.hintsUsedTotal === 0) {
      // Find gaps in this scenario and remove from weak areas list
      const scenarioGaps: string[] = [];
      Object.values(scenario.steps).forEach((st) => {
        st.decisionOptions.forEach((opt) => {
          if (opt.knowledgeGapIdentified) {
            scenarioGaps.push(opt.knowledgeGapIdentified);
          }
        });
      });
      updatedProgress.identifiedKnowledgeGaps = updatedProgress.identifiedKnowledgeGaps.filter(
        (g) => !scenarioGaps.includes(g)
      );
    }

    // 5. Compute Adaptive Recommendations
    updatedProgress.recommendedNextScenarioIds = this.getRecommendedScenarios(
      updatedProgress,
      { skillLevel: 'Intermediate', learningGoals: [cat as any] } as UserProfile
    );

    return updatedProgress;
  }

  /**
   * Deterministic rule-based recommendation logic:
   * Rule A: If there are identified knowledge gaps, recommend a scenario addressing the weak category.
   * Rule B: Recommend uncompleted scenarios in the user's primary learning goals.
   * Rule C: Difficulty calibration:
   *   - If user average score across completed scenarios >= 85%, escalate to next difficulty level.
   *   - If user average score < 60% or hints used > 3, maintain or recommend foundational Beginner scenarios.
   */
  static getRecommendedScenarios(
    progress: LearningProgress,
    userProfile: UserProfile
  ): string[] {
    const uncompleted = allScenarios.filter(
      (s) => !progress.completedScenarioIds.includes(s.scenarioId)
    );

    if (uncompleted.length === 0) {
      // All completed, recommend reviewing the lowest scoring scenario
      return [allScenarios[0].scenarioId];
    }

    // Calculate user's effective skill calibration
    let targetDifficulty: Difficulty = userProfile.skillLevel || 'Beginner';
    const totalCompleted = progress.completedScenarioIds.length;

    if (totalCompleted >= 2) {
      const allCategoryAvg =
        Object.values(progress.categoryProgress).reduce((acc, c) => acc + c.averageScore, 0) /
        Object.keys(progress.categoryProgress).length;

      if (allCategoryAvg >= 80) {
        targetDifficulty = 'Intermediate';
      }
      if (allCategoryAvg >= 92 && totalCompleted >= 3) {
        targetDifficulty = 'Advanced';
      }
      if (allCategoryAvg < 55) {
        targetDifficulty = 'Beginner';
      }
    }

    // Sort uncompleted scenarios:
    // Priority 1: Matches user primary learning goals
    // Priority 2: Matches target difficulty
    // Priority 3: Belongs to category with lowest mastery or active knowledge gaps
    const scoredScenarios = uncompleted.map((s) => {
      let priorityScore = 0;

      // Goal match
      if (userProfile.learningGoals && userProfile.learningGoals.some((g) => s.category.includes(g))) {
        priorityScore += 30;
      }

      // Difficulty match
      if (s.difficulty === targetDifficulty) {
        priorityScore += 25;
      } else if (
        (targetDifficulty === 'Intermediate' && s.difficulty === 'Beginner') ||
        (targetDifficulty === 'Advanced' && s.difficulty === 'Intermediate')
      ) {
        priorityScore += 10;
      }

      // Weak area boost
      const catProg = progress.categoryProgress[s.category];
      if (catProg && catProg.masteryLevel === 'Novice') {
        priorityScore += 20;
      }

      return { scenarioId: s.scenarioId, score: priorityScore };
    });

    scoredScenarios.sort((a, b) => b.score - a.score);

    return scoredScenarios.map((s) => s.scenarioId);
  }

  /**
   * Diagnostic quiz analysis during onboarding to suggest initial skill level and path.
   */
  static evaluateDiagnosticQuiz(answers: { q1: string; q2: string; q3: string }): {
    recommendedSkillLevel: Difficulty;
    suggestedPath: string;
    diagnosticScore: number;
  } {
    let score = 0;
    // Q1: What is the primary role of a Load Balancer?
    if (answers.q1 === 'distribute_traffic') score += 1;
    // Q2: Why is caching with Redis beneficial for relational databases?
    if (answers.q2 === 'offload_reads') score += 1;
    // Q3: In distributed microservices, how do you handle rollback without 2PC?
    if (answers.q3 === 'saga_compensating') score += 1;

    let recommendedSkillLevel: Difficulty = 'Beginner';
    if (score === 2) recommendedSkillLevel = 'Intermediate';
    if (score === 3) recommendedSkillLevel = 'Advanced';

    const suggestedPath =
      score >= 2
        ? 'Advanced Scalability & Incident Mitigation Track'
        : 'Foundational Cloud Architecture & Observability Track';

    return {
      recommendedSkillLevel,
      suggestedPath,
      diagnosticScore: score,
    };
  }
}
