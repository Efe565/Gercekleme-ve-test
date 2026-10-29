import React, { useState } from 'react';
import { UsabilityFeedback } from '../../types';
import { StorageService } from '../../services/storageService';
import { ClipboardCheck, CheckSquare, Square, Star, Send, Download, FileText, CheckCircle2 } from '../icons';

export const Screen6_UsabilityLab: React.FC = () => {
  const [testerName, setTesterName] = useState<string>('');
  const [tasks, setTasks] = useState({
    onboardingCompleted: true,
    scenarioFoundAndStarted: true,
    decisionSubmitted: true,
    feedbackUnderstood: true,
    progressLocated: true,
  });
  const [navRating, setNavRating] = useState<number>(5);
  const [learningRating, setLearningRating] = useState<number>(5);
  const [confusingElements, setConfusingElements] = useState<string>('');
  const [difficulties, setDifficulties] = useState<string>('');
  const [positiveObservations, setPositiveObservations] = useState<string>(
    'The reactive architectural topology diagram makes the downstream bottleneck immediately clear. The consequence explanations explain why blind restarts fail rather than just saying wrong answer.'
  );
  const [suggestedImprovements, setSuggestedImprovements] = useState<string>(
    'Add an option to toggle between full architecture diagram and compact view on smaller mobile phone screens.'
  );
  const [submittedMessage, setSubmittedMessage] = useState<boolean>(false);
  const [feedbackHistory, setFeedbackHistory] = useState<UsabilityFeedback[]>(
    StorageService.getUsabilityFeedback()
  );

  const toggleTask = (taskKey: keyof typeof tasks) => {
    setTasks({ ...tasks, [taskKey]: !tasks[taskKey] });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: UsabilityFeedback = {
      id: `eval_${Date.now()}`,
      date: new Date().toISOString(),
      testerName: testerName.trim() || 'Anonymous Evaluator',
      taskCompletion: tasks,
      easeOfNavigationRating: navRating,
      learningValueRating: learningRating,
      confusingElements,
      userReportedDifficulties: difficulties,
      positiveObservations,
      suggestedImprovements,
    };

    StorageService.saveUsabilityFeedback(entry);
    setFeedbackHistory(StorageService.getUsabilityFeedback());
    setSubmittedMessage(true);
    setTimeout(() => setSubmittedMessage(false), 4000);
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(feedbackHistory, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `cloudquest_usability_evaluation_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }} data-testid="usability-lab-screen">
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
          <ClipboardCheck size={16} color="#38bdf8" />
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase' }}>
            Section 12 Compliance
          </span>
        </div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Usability Evaluation Lab</h1>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
          Structured testing protocol for real-user usability sessions and educational outcome validation.
        </p>
      </div>

      {submittedMessage && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.4)',
            borderRadius: '8px',
            padding: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#34d399',
            fontSize: '0.85rem',
          }}
          data-testid="feedback-success-banner"
        >
          <CheckCircle2 size={18} />
          <span>Usability evaluation recorded and appended to local audit ledger!</span>
        </div>
      )}

      {/* Usability Testing Form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div className="cq-card">
          <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>
            Participant / Evaluator Name or ID:
          </label>
          <input
            type="text"
            value={testerName}
            onChange={(e) => setTesterName(e.target.value)}
            placeholder="e.g. Test Participant A (SE Student)"
            style={{
              width: '100%',
              background: '#090d16',
              border: '1px solid var(--border-medium)',
              borderRadius: '8px',
              padding: '8px 12px',
              color: '#fff',
              fontSize: '0.88rem',
            }}
            data-testid="tester-name-input"
          />
        </div>

        {/* Task Completion Checklist */}
        <div className="cq-card">
          <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc', marginBottom: '10px' }}>
            Evaluator Task Verification Checklist (5 Tasks)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[
              { key: 'onboardingCompleted', label: '1. Successfully complete onboarding and diagnostic quiz' },
              { key: 'scenarioFoundAndStarted', label: '2. Find and launch a recommended scenario' },
              { key: 'decisionSubmitted', label: '3. Select, review constraints, and submit a decision' },
              { key: 'feedbackUnderstood', label: '4. Understand operational consequence and Socratic reflection' },
              { key: 'progressLocated', label: '5. Navigate to Skill Map and identify knowledge gaps' },
            ].map((t) => {
              const isChecked = tasks[t.key as keyof typeof tasks];
              return (
                <div
                  key={t.key}
                  onClick={() => toggleTask(t.key as keyof typeof tasks)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '0.82rem',
                    color: isChecked ? '#f8fafc' : '#64748b',
                    cursor: 'pointer',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    background: isChecked ? 'rgba(56, 189, 248, 0.05)' : 'transparent',
                  }}
                  data-testid={`task-checkbox-${t.key}`}
                >
                  {isChecked ? <CheckSquare size={16} color="#38bdf8" /> : <Square size={16} color="#64748b" />}
                  <span>{t.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Numerical Ratings */}
        <div className="cq-card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '4px' }}>
                <span>Ease of Navigation & Mobile Layout:</span>
                <span style={{ color: '#fbbf24', fontWeight: 700 }}>{navRating} / 5 Stars</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={navRating}
                onChange={(e) => setNavRating(Number(e.target.value))}
                style={{ width: '100%' }}
                data-testid="nav-rating-slider"
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#cbd5e1', marginBottom: '4px' }}>
                <span>Educational Value & Socratic Feedback:</span>
                <span style={{ color: '#38bdf8', fontWeight: 700 }}>{learningRating} / 5 Stars</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={learningRating}
                onChange={(e) => setLearningRating(Number(e.target.value))}
                style={{ width: '100%' }}
                data-testid="learning-rating-slider"
              />
            </div>
          </div>
        </div>

        {/* Qualitative Feedback Fields */}
        <div className="cq-card">
          <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
            Confusing Interface Elements or Ambiguities:
          </label>
          <textarea
            value={confusingElements}
            onChange={(e) => setConfusingElements(e.target.value)}
            rows={2}
            placeholder="e.g. Distinguishing between suboptimal vs dangerous choices..."
            style={{
              width: '100%',
              background: '#090d16',
              border: '1px solid var(--border-medium)',
              borderRadius: '8px',
              padding: '8px 10px',
              color: '#fff',
              fontSize: '0.82rem',
              resize: 'none',
              marginBottom: '10px',
            }}
            data-testid="confusing-elements-input"
          />

          <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
            Positive Observations & Strengths:
          </label>
          <textarea
            value={positiveObservations}
            onChange={(e) => setPositiveObservations(e.target.value)}
            rows={2}
            style={{
              width: '100%',
              background: '#090d16',
              border: '1px solid var(--border-medium)',
              borderRadius: '8px',
              padding: '8px 10px',
              color: '#fff',
              fontSize: '0.82rem',
              resize: 'none',
              marginBottom: '10px',
            }}
            data-testid="positive-observations-input"
          />

          <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '4px' }}>
            Suggested Improvements for Future Versions:
          </label>
          <textarea
            value={suggestedImprovements}
            onChange={(e) => setSuggestedImprovements(e.target.value)}
            rows={2}
            style={{
              width: '100%',
              background: '#090d16',
              border: '1px solid var(--border-medium)',
              borderRadius: '8px',
              padding: '8px 10px',
              color: '#fff',
              fontSize: '0.82rem',
              resize: 'none',
            }}
            data-testid="suggested-improvements-input"
          />
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%', padding: '12px' }}
          data-testid="submit-usability-feedback-btn"
        >
          <Send size={15} />
          <span>Save Usability Session Data</span>
        </button>
      </form>

      {/* Recorded Sessions List & JSON Export */}
      {feedbackHistory.length > 0 && (
        <div className="cq-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc' }}>
              Historical Usability Sessions ({feedbackHistory.length})
            </span>
            <button
              onClick={handleExportJSON}
              style={{
                background: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                borderRadius: '6px',
                padding: '4px 8px',
                fontSize: '0.72rem',
                color: '#38bdf8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
              data-testid="export-usability-json-btn"
            >
              <Download size={12} />
              <span>Export JSON</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {feedbackHistory.slice(0, 3).map((f) => (
              <div
                key={f.id}
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.78rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: '#f8fafc' }}>
                  <span>{f.testerName}</span>
                  <span style={{ color: '#fbbf24' }}>★ {f.learningValueRating}/5</span>
                </div>
                <div style={{ color: '#94a3b8', fontSize: '0.72rem', marginTop: '2px' }}>
                  {f.positiveObservations.slice(0, 75)}...
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
