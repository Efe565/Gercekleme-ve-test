import React from 'react';
import { LearningProgress, ScenarioAttempt, UserProfile } from '../../types';
import { allScenarios, getScenarioById } from '../../data/scenarios';
import { Award, AlertOctagon, CheckCircle2, TrendingUp, RefreshCw, BookOpen, ChevronRight, BarChart3 } from '../icons';

interface SkillMapProps {
  userProfile: UserProfile;
  learningProgress: LearningProgress;
  attempts: ScenarioAttempt[];
  onReviewWeakAreas: () => void;
  onLaunchScenario: (scenarioId: string) => void;
}

export const Screen4_SkillMap: React.FC<SkillMapProps> = ({
  userProfile,
  learningProgress,
  attempts,
  onReviewWeakAreas,
  onLaunchScenario,
}) => {
  const isSampleData = userProfile.userId === 'usr_sample_student';
  const totalCompleted = learningProgress.completedScenarioIds.length;
  const totalAvailable = allScenarios.length;
  const overallPercentage = Math.round((totalCompleted / totalAvailable) * 100);

  const totalDecisions =
    learningProgress.decisionStats.totalOptimal + learningProgress.decisionStats.totalSuboptimal;
  const accuracyRate =
    totalDecisions > 0
      ? Math.round((learningProgress.decisionStats.totalOptimal / totalDecisions) * 100)
      : 0;

  return (
    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }} data-testid="skill-map-screen">
      {/* Sample Data Banner */}
      {isSampleData && (
        <div
          style={{
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '0.78rem',
            color: '#fbbf24',
          }}
          data-testid="skillmap-sample-indicator"
        >
          Sample demonstration data active. Reset data anytime in the header.
        </div>
      )}

      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Learning Progress & Skill Map</h1>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
          Real-time metrics computed directly from recorded engineering decisions and telemetry outcomes.
        </p>
      </div>

      {/* Quick Continue Card for Seamless Multi-Session Play */}
      {learningProgress.recommendedNextScenarioIds.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 14px',
            borderRadius: '10px',
            background: 'rgba(56, 189, 248, 0.08)',
            border: '1px solid rgba(56, 189, 248, 0.28)',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
            <strong style={{ color: '#38bdf8' }}>Sıradaki Oturum Hazır:</strong>{' '}
            {getScenarioById(learningProgress.recommendedNextScenarioIds[0])?.title || 'Yeni Senaryo'}
          </div>
          <button
            onClick={() => onLaunchScenario(learningProgress.recommendedNextScenarioIds[0])}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              background: '#0284c7',
              border: 'none',
              color: '#fff',
              fontSize: '0.75rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
            data-cy="next-session-scenario-btn"
          >
            Yeni Oturum Oyna →
          </button>
        </div>
      )}

      {/* Overall Progress Gauge */}
      <div className="cq-card" style={{ background: 'linear-gradient(135deg, #131f38, #0b1324)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
              Overall Cloud Mastery
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#fff' }}>
              {overallPercentage}% <span style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 500 }}>Completed</span>
            </div>
          </div>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'conic-gradient(#38bdf8 0deg, #38bdf8 calc(' + overallPercentage + ' * 3.6deg), #1e293b calc(' + overallPercentage + ' * 3.6deg))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                background: '#0b1324',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#fff',
              }}
            >
              {totalCompleted}/{totalAvailable}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '12px', borderTop: '1px solid var(--border-subtle)', paddingTop: '12px' }}>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Decision Accuracy</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#10b981' }}>{accuracyRate}%</div>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Optimal Choices</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#38bdf8' }}>{learningProgress.decisionStats.totalOptimal}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Hints Consulted</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#fbbf24' }}>{learningProgress.decisionStats.hintsRequested}</div>
          </div>
        </div>
      </div>

      {/* Category Level Mastery Breakdown */}
      <div className="cq-card">
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc', marginBottom: '12px' }}>
          Domain Competency Breakdown
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {Object.entries(learningProgress.categoryProgress).map(([catName, cat]) => (
            <div key={catName} style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#f8fafc' }}>{catName}</span>
                <span className="badge badge-beginner" style={{ background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.3)' }}>
                  {cat.masteryLevel}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '4px' }}>
                <span>Attempted: {cat.scenariosAttempted} • Finished: {cat.scenariosCompleted}</span>
                <span style={{ fontWeight: 600 }}>Avg Score: {cat.averageScore}%</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#1e293b', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(6, cat.averageScore)}%`,
                    height: '100%',
                    background: cat.averageScore >= 80 ? '#10b981' : cat.averageScore >= 50 ? '#38bdf8' : '#64748b',
                    borderRadius: '999px',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Identified Knowledge Gaps & Review Weak Areas Button */}
      <div className="cq-card" style={{ border: '1px solid rgba(244, 63, 94, 0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertOctagon size={16} color="#f87171" />
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f87171' }}>
              Identified Knowledge Gaps
            </span>
          </div>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
            {learningProgress.identifiedKnowledgeGaps.length} detected
          </span>
        </div>

        {learningProgress.identifiedKnowledgeGaps.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: '#34d399', padding: '8px 0' }}>
            ✓ No critical knowledge gaps currently flagged. Excellent work!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
            {learningProgress.identifiedKnowledgeGaps.map((gap, i) => (
              <div
                key={i}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  background: 'rgba(244, 63, 94, 0.08)',
                  border: '1px solid rgba(244, 63, 94, 0.2)',
                  fontSize: '0.8rem',
                  color: '#f87171',
                }}
              >
                ⚠️ {gap}
              </div>
            ))}
          </div>
        )}

        <button
          className="btn btn-secondary"
          onClick={onReviewWeakAreas}
          style={{ width: '100%', fontSize: '0.82rem', border: '1px solid rgba(244, 63, 94, 0.3)' }}
          data-testid="review-weak-areas-btn"
        >
          <RefreshCw size={14} />
          <span>Review Weak Areas & Recommended Scenarios</span>
        </button>
      </div>

      {/* Scenario Completion History */}
      <div className="cq-card">
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc', marginBottom: '10px' }}>
          Scenario Completion Log
        </div>

        {attempts.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: '#64748b', textAlign: 'center', padding: '12px 0' }}>
            No recorded scenario attempts. Complete a scenario to generate audit records.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {attempts.map((att) => (
              <div
                key={att.attemptId}
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#f8fafc' }}>{att.scenarioTitle}</div>
                    <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>
                      {att.category} • Score: <strong style={{ color: att.totalScore >= 75 ? '#34d399' : '#fbbf24' }}>{att.totalScore}%</strong>
                    </div>
                  </div>
                  <button
                    onClick={() => onLaunchScenario(att.scenarioId)}
                    style={{ background: 'none', border: 'none', color: '#38bdf8', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
                  >
                    Retake
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
