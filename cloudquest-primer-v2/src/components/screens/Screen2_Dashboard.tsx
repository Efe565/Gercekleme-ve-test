import React from 'react';
import { UserProfile, LearningProgress, ScenarioAttempt } from '../../types';
import { getScenarioById } from '../../data/scenarios';
import { Play, Flame, Award, CheckCircle2, ChevronRight, Activity, Clock, ShieldCheck, Sparkles, BookOpen } from '../icons';

interface DashboardProps {
  userProfile: UserProfile;
  learningProgress: LearningProgress;
  attempts: ScenarioAttempt[];
  onStartScenario: (scenarioId: string) => void;
  onNavigateCatalog: () => void;
  onNavigateSkillMap: () => void;
}

export const Screen2_Dashboard: React.FC<DashboardProps> = ({
  userProfile,
  learningProgress,
  attempts,
  onStartScenario,
  onNavigateCatalog,
  onNavigateSkillMap,
}) => {
  const isSampleData = userProfile.userId === 'usr_sample_student';
  const recommendedId = learningProgress.recommendedNextScenarioIds[0] || 'traffic-spike-01';
  const recommendedScenario = getScenarioById(recommendedId) || getScenarioById('traffic-spike-01')!;

  const completedCount = learningProgress.completedScenarioIds.length;
  const recentAttempts = attempts.slice(0, 3);

  return (
    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }} data-testid="dashboard-screen">
      {/* Sample Data Banner if active */}
      {isSampleData && (
        <div
          style={{
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '0.78rem',
            color: '#fbbf24',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
          data-testid="sample-data-indicator"
        >
          <span>Showing sample student profile data for demonstration.</span>
        </div>
      )}

      {/* Welcome Card */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
            System Status: Operational
          </span>
        </div>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 800 }}>
          Welcome back, {userProfile.name}
        </h1>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
          Track: <strong style={{ color: '#f8fafc' }}>{userProfile.learningGoals.join(' & ')}</strong> • Level: <span className={`badge badge-${userProfile.skillLevel.toLowerCase()}`}>{userProfile.skillLevel}</span>
        </p>
      </div>

      {/* Key Stats Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
        <div className="metric-tile" data-testid="stat-completed-scenarios">
          <span className="metric-label">Completed</span>
          <span className="metric-value" style={{ color: '#38bdf8', fontSize: '1.1rem' }}>
            {completedCount} <span style={{ fontSize: '0.75rem', color: '#64748b' }}>/ 4</span>
          </span>
        </div>

        <div className="metric-tile" data-testid="stat-streak">
          <span className="metric-label">Streak</span>
          <span className="metric-value" style={{ color: '#fbbf24', fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Flame size={15} fill="#fbbf24" /> {learningProgress.streakDays}d
          </span>
        </div>

        <div className="metric-tile" data-testid="stat-time-spent">
          <span className="metric-label">Daily Goal</span>
          <span className="metric-value" style={{ color: '#34d399', fontSize: '1.1rem' }}>
            {userProfile.dailyTimeBudget}
          </span>
        </div>
      </div>

      {/* Recommended Next Scenario (Featured Card) */}
      <div
        className="cq-card"
        style={{
          background: 'linear-gradient(145deg, #131e36, #0e172a)',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          boxShadow: '0 8px 24px rgba(2, 132, 199, 0.15)',
          position: 'relative',
          overflow: 'hidden',
        }}
        data-testid="recommended-scenario-card"
      >
        <div style={{ position: 'absolute', top: 0, right: 0, width: '120px', height: '120px', background: 'radial-gradient(circle, rgba(56, 189, 248, 0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Sparkles size={13} />
            Recommended For You
          </span>
          <span className={`badge badge-${recommendedScenario.difficulty.toLowerCase()}`}>
            {recommendedScenario.difficulty}
          </span>
        </div>

        <h2 style={{ fontSize: '1.15rem', lineHeight: '1.3', marginBottom: '6px' }}>
          {recommendedScenario.title}
        </h2>

        <p style={{ fontSize: '0.82rem', marginBottom: '14px', lineHeight: '1.4' }}>
          {recommendedScenario.learningObjectives[0]}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={13} /> ~{recommendedScenario.estimatedMinutes} mins
          </span>

          <button
            className="btn btn-primary"
            onClick={() => onStartScenario(recommendedScenario.scenarioId)}
            style={{ padding: '8px 16px', fontSize: '0.85rem' }}
            data-testid="continue-learning-btn"
          >
            <Play size={14} fill="#fff" />
            <span>Launch Scenario</span>
          </button>
        </div>
      </div>

      {/* Category Progress Overview */}
      <div className="cq-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc' }}>Category Mastery</span>
          <button
            onClick={onNavigateSkillMap}
            style={{ background: 'none', border: 'none', color: '#38bdf8', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '2px' }}
          >
            Full Map <ChevronRight size={13} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {Object.entries(learningProgress.categoryProgress).map(([catName, cat]) => (
            <div key={catName}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '4px' }}>
                <span style={{ color: '#cbd5e1' }}>{catName}</span>
                <span style={{ color: '#38bdf8', fontWeight: 600 }}>{cat.masteryLevel} ({cat.averageScore}%)</span>
              </div>
              <div style={{ width: '100%', height: '6px', background: '#1e293b', borderRadius: '999px', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(8, cat.averageScore)}%`,
                    height: '100%',
                    background: cat.averageScore >= 80 ? '#10b981' : cat.averageScore >= 50 ? '#38bdf8' : '#64748b',
                    borderRadius: '999px',
                    transition: 'width 0.4s ease',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="cq-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc' }}>Recent Activity</span>
          <button
            onClick={onNavigateCatalog}
            style={{ background: 'none', border: 'none', color: '#38bdf8', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600 }}
          >
            Browse Library
          </button>
        </div>

        {recentAttempts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '16px 0', color: '#64748b', fontSize: '0.82rem' }}>
            No recent attempts yet. Launch your first scenario to begin tracking decisions!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentAttempts.map((att) => (
              <div
                key={att.attemptId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  background: 'rgba(255, 255, 255, 0.02)',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#f8fafc' }}>{att.scenarioTitle}</div>
                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                    Score: {att.totalScore}% • Hints: {att.hintsUsedTotal}
                  </div>
                </div>
                <span className="badge badge-beginner">Completed</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
