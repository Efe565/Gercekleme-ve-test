import React, { useState } from 'react';
import { UserProfile, SkillLevel, LearningGoal, LearningStyle, DailyTimeBudget } from '../../types';
import { AdaptiveEngine } from '../../engine/adaptiveEngine';
import { Sparkles, ArrowRight, Check, Target, Clock } from '../icons';

interface OnboardingProps {
  initialProfile: UserProfile;
  onComplete: (updatedProfile: UserProfile) => void;
}

export const Screen1_Onboarding: React.FC<OnboardingProps> = ({ initialProfile, onComplete }) => {
  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState(initialProfile.name || '');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(initialProfile.skillLevel || 'Beginner');
  const [learningGoals, setLearningGoals] = useState<LearningGoal[]>(initialProfile.learningGoals || ['Cloud Computing']);
  const [learningStyle, setLearningStyle] = useState<LearningStyle>(initialProfile.preferredLearningStyle || 'Scenario-Based Learning');
  const [dailyBudget, setDailyBudget] = useState<DailyTimeBudget>(initialProfile.dailyTimeBudget || '20 mins');
  const [selfRating, setSelfRating] = useState<number>(initialProfile.cloudKnowledgeSelfRating || 2);

  // Diagnostic Quiz State
  const [quizAnswers, setQuizAnswers] = useState({
    q1: 'distribute_traffic',
    q2: 'offload_reads',
    q3: 'saga_compensating',
  });

  const [diagnosticResult, setDiagnosticResult] = useState<{
    recommendedSkillLevel: SkillLevel;
    suggestedPath: string;
    diagnosticScore: number;
  } | null>(null);

  const toggleGoal = (goal: LearningGoal) => {
    if (learningGoals.includes(goal)) {
      if (learningGoals.length > 1) {
        setLearningGoals(learningGoals.filter((g) => g !== goal));
      }
    } else {
      setLearningGoals([...learningGoals, goal]);
    }
  };

  const handleRunDiagnostic = () => {
    const result = AdaptiveEngine.evaluateDiagnosticQuiz(quizAnswers);
    setDiagnosticResult(result);
    setSkillLevel(result.recommendedSkillLevel as SkillLevel);
    setStep(3); // Go to Personalized Preview
  };

  const handleFinish = () => {
    const updated: UserProfile = {
      ...initialProfile,
      name: name.trim() || 'Cloud Engineer',
      skillLevel,
      learningGoals,
      preferredLearningStyle: learningStyle,
      dailyTimeBudget: dailyBudget,
      cloudKnowledgeSelfRating: selfRating,
      isOnboarded: true,
      createdAt: new Date().toISOString(),
    };
    onComplete(updated);
  };

  return (
    <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }} data-testid="onboarding-screen">
      {/* Step Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
          Step {step} of 3
        </span>
        <div style={{ display: 'flex', gap: '6px' }}>
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                width: '32px',
                height: '4px',
                borderRadius: '999px',
                background: s <= step ? '#38bdf8' : '#1e293b',
                transition: 'background 0.3s ease',
              }}
            />
          ))}
        </div>
      </div>

      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', lineHeight: '1.25', marginBottom: '8px' }}>
              Welcome to <span style={{ color: '#38bdf8' }}>CloudQuest</span>
            </h1>
            <p style={{ fontSize: '0.9rem' }}>
              Master real-world cloud engineering through interactive scenario triage, architecture trade-offs, and Socratic feedback.
            </p>
          </div>

          <div className="cq-card">
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>
              What should we call you?
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name or callsign"
              style={{
                width: '100%',
                background: '#090d16',
                border: '1px solid var(--border-medium)',
                borderRadius: '8px',
                padding: '10px 14px',
                color: '#fff',
                fontSize: '0.95rem',
                outline: 'none',
              }}
              data-testid="onboarding-name-input"
            />
            <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '6px' }}>
              KVKK Notu: Rumuz yalnızca yerel ekran başlığında gösterilir; veri toplama modunda CSV'ye aktarılmaz.
            </div>
          </div>

          <div className="cq-card">
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
              <Target size={16} className="text-cyan-400" />
              Primary Learning Objective (Select 1 or more)
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {(['Cloud Computing', 'Backend Engineering', 'System Design'] as LearningGoal[]).map((g) => {
                const isSelected = learningGoals.includes(g);
                return (
                  <button
                    key={g}
                    onClick={() => toggleGoal(g)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${isSelected ? '#38bdf8' : 'var(--border-subtle)'}`,
                      color: isSelected ? '#fff' : '#94a3b8',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    data-testid={`goal-${g.replace(/\s+/g, '-').toLowerCase()}`}
                  >
                    <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{g}</span>
                    {isSelected && <Check size={16} color="#38bdf8" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="cq-card">
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
              <Clock size={16} className="text-amber-400" />
              Available Learning Time Per Day
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {(['10 mins', '20 mins', '30 mins', '45+ mins'] as DailyTimeBudget[]).map((budget) => {
                const isSelected = dailyBudget === budget;
                return (
                  <button
                    key={budget}
                    onClick={() => setDailyBudget(budget)}
                    style={{
                      padding: '8px',
                      borderRadius: '8px',
                      background: isSelected ? 'rgba(245, 158, 11, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${isSelected ? '#fbbf24' : 'var(--border-subtle)'}`,
                      color: isSelected ? '#fbbf24' : '#94a3b8',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                    data-testid={`time-budget-${budget.replace(/\s+/g, '')}`}
                  >
                    {budget}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => setStep(2)}
            style={{ width: '100%', marginTop: '8px', padding: '12px' }}
            data-testid="onboarding-step1-next"
          >
            <span>Proceed to Diagnostic Quiz</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}

      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h2 style={{ fontSize: '1.3rem', marginBottom: '4px' }}>Technical Diagnostic Quiz</h2>
            <p style={{ fontSize: '0.85rem' }}>
              3 quick scenario questions to calibrate your personalized learning track.
            </p>
          </div>

          {/* Q1 */}
          <div className="cq-card">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', marginBottom: '4px' }}>
              QUESTION 1 OF 3
            </div>
            <p style={{ fontSize: '0.88rem', color: '#f8fafc', marginBottom: '10px', fontWeight: 600 }}>
              What is the fundamental purpose of an Application Load Balancer in high-traffic architectures?
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { id: 'distribute_traffic', text: 'Distribute client requests evenly across healthy target servers.' },
                { id: 'store_data', text: 'Store customer database transactions permanently.' },
                { id: 'compile_code', text: 'Compile TypeScript backend files during runtime.' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setQuizAnswers({ ...quizAnswers, q1: opt.id })}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    background: quizAnswers.q1 === opt.id ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                    border: `1px solid ${quizAnswers.q1 === opt.id ? '#38bdf8' : 'var(--border-subtle)'}`,
                    color: quizAnswers.q1 === opt.id ? '#fff' : '#94a3b8',
                    textAlign: 'left',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                  data-testid={`quiz-q1-${opt.id}`}
                >
                  {opt.text}
                </button>
              ))}
            </div>
          </div>

          {/* Q2 */}
          <div className="cq-card">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', marginBottom: '4px' }}>
              QUESTION 2 OF 3
            </div>
            <p style={{ fontSize: '0.88rem', color: '#f8fafc', marginBottom: '10px', fontWeight: 600 }}>
              Why do architects place a Redis in-memory cache in front of a relational database?
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { id: 'offload_reads', text: 'To serve frequent read queries in sub-millisecond time and reduce DB IOPS.' },
                { id: 'replace_backup', text: 'To replace the need for database backups and ACID compliance.' },
                { id: 'encrypt_passwords', text: 'To act as an asymmetric public key infrastructure.' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setQuizAnswers({ ...quizAnswers, q2: opt.id })}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    background: quizAnswers.q2 === opt.id ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                    border: `1px solid ${quizAnswers.q2 === opt.id ? '#38bdf8' : 'var(--border-subtle)'}`,
                    color: quizAnswers.q2 === opt.id ? '#fff' : '#94a3b8',
                    textAlign: 'left',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                  data-testid={`quiz-q2-${opt.id}`}
                >
                  {opt.text}
                </button>
              ))}
            </div>
          </div>

          {/* Q3 */}
          <div className="cq-card">
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', marginBottom: '4px' }}>
              QUESTION 3 OF 3
            </div>
            <p style={{ fontSize: '0.88rem', color: '#f8fafc', marginBottom: '10px', fontWeight: 600 }}>
              How do microservices ensure transactional rollback without blocking Two-Phase Commit locks?
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {[
                { id: 'saga_compensating', text: 'Using the Saga Pattern with explicit Compensating Transactions.' },
                { id: 'shared_hard_drive', text: 'By mounting a single hard drive to all 50 microservices.' },
                { id: 'manual_queries', text: 'By requiring engineers to manually run SQL DELETE queries.' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setQuizAnswers({ ...quizAnswers, q3: opt.id })}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    background: quizAnswers.q3 === opt.id ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                    border: `1px solid ${quizAnswers.q3 === opt.id ? '#38bdf8' : 'var(--border-subtle)'}`,
                    color: quizAnswers.q3 === opt.id ? '#fff' : '#94a3b8',
                    textAlign: 'left',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                  data-testid={`quiz-q3-${opt.id}`}
                >
                  {opt.text}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setStep(1)}
              style={{ flex: 1 }}
              data-testid="onboarding-back-to-step1"
            >
              Back
            </button>
            <button
              className="btn btn-primary"
              onClick={handleRunDiagnostic}
              style={{ flex: 2 }}
              data-testid="onboarding-evaluate-quiz-btn"
            >
              <span>Evaluate & Personalize</span>
              <Sparkles size={16} />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span className="badge badge-beginner">Diagnostic Complete</span>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                Score: {diagnosticResult?.diagnosticScore}/3
              </span>
            </div>
            <h2 style={{ fontSize: '1.4rem' }}>Your Personalized Path Preview</h2>
            <p style={{ fontSize: '0.85rem' }}>
              Based on your diagnostic answers and learning goals, we calibrated your curriculum:
            </p>
          </div>

          <div
            style={{
              background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.15), rgba(99, 102, 241, 0.15))',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              borderRadius: '12px',
              padding: '16px',
            }}
          >
            <div style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 700, textTransform: 'uppercase' }}>
              Recommended Track
            </div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#fff', marginTop: '4px' }}>
              {diagnosticResult?.suggestedPath}
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <span className={`badge badge-${skillLevel.toLowerCase()}`}>{skillLevel} Level</span>
              <span className="badge badge-category">{dailyBudget} / day</span>
            </div>
          </div>

          <div className="cq-card">
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc', marginBottom: '8px' }}>
              Initial Scenario Queue:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: '#cbd5e1' }}>
                <span style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: '#fff' }}>
                  1
                </span>
                <span>Traffic Spike: Application Unresponsive (Triage & Caching)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: '#cbd5e1' }}>
                <span style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: '#fff' }}>
                  2
                </span>
                <span>Cloud Storage Bucket Public Leak & IAM Hardening</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: '#cbd5e1' }}>
                <span style={{ width: '20px', height: '20px', borderRadius: '50%', background: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 700, color: '#fff' }}>
                  3
                </span>
                <span>Monolith vs Microservices & Saga Consistency</span>
              </div>
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={handleFinish}
            style={{ width: '100%', padding: '14px', fontSize: '1rem' }}
            data-testid="start-learning-btn"
          >
            <span>Start Learning Now</span>
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
};
