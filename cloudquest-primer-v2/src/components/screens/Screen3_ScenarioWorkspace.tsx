import React, { useState, useRef, useEffect } from 'react';
import { Scenario, ScenarioStep, DecisionOption, ScenarioAttempt, SkillLevel, TelemetrySessionState } from '../../types';
import { TelemetryService } from '../../services/telemetryService';
import { InferenceResult, OnnxModelService } from '../../services/onnxModelService';
import { ArchitectureDiagram } from '../diagrams/ArchitectureDiagram';
import {
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Cpu,
  Database,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Award,
  BookOpen
} from '../icons';

interface ScenarioWorkspaceProps {
  scenario: Scenario;
  userId: string;
  userSkillLevel: SkillLevel;
  telemetrySession: TelemetrySessionState;
  onRecordStepTelemetry: (payload: {
    firstInteractionSec: number;
    decisionDurationSec: number;
    optionSwitchCount: number;
    isOptimalDecision: boolean;
    isSocraticCorrect: boolean;
    hintsUsedInStep: number;
  }) => void;
  onFinishScenario: (attempt: ScenarioAttempt) => void;
  onExit: () => void;
}

export const Screen3_ScenarioWorkspace: React.FC<ScenarioWorkspaceProps> = ({
  scenario,
  userId,
  userSkillLevel,
  telemetrySession,
  onRecordStepTelemetry,
  onFinishScenario,
  onExit,
}) => {
  // Step navigation state
  const [currentStepId, setCurrentStepId] = useState<string>(scenario.initialStepId);
  const step: ScenarioStep = scenario.steps[currentStepId] || scenario.steps[scenario.initialStepId];

  // User interaction state for current step
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [hintsRevealed, setHintsRevealed] = useState<number>(0);
  const [socraticChoiceId, setSocraticChoiceId] = useState<string | null>(null);
  const [socraticSubmitted, setSocraticSubmitted] = useState<boolean>(false);
  const [showTechnicalConcepts, setShowTechnicalConcepts] = useState<boolean>(false);

  // Behavioral telemetry timers & counters (The Primer v2 — Veri Toplama Modu)
  const stepEnteredAtRef = useRef<number>(performance.now());
  const stepLoggedRef = useRef<boolean>(false);
  const [firstInteractionSec, setFirstInteractionSec] = useState<number | null>(null);
  const [decisionDurationSec, setDecisionDurationSec] = useState<number | null>(null);
  const [optionSwitchCount, setOptionSwitchCount] = useState<number>(0);
  const [stepTelemetrySaved, setStepTelemetrySaved] = useState<boolean>(false);

  // Live ONNX Vertical Model Adaptation State (The Primer v2 — Step 6)
  const [liveElapsedSec, setLiveElapsedSec] = useState<number>(1.0);
  const [slaRemainingSec, setSlaRemainingSec] = useState<number>(45);
  const [modelPrediction, setModelPrediction] = useState<InferenceResult | null>(null);

  useEffect(() => {
    stepEnteredAtRef.current = performance.now();
    stepLoggedRef.current = false;
    setFirstInteractionSec(null);
    setDecisionDurationSec(null);
    setOptionSwitchCount(0);
    setStepTelemetrySaved(false);
    setLiveElapsedSec(1.0);
    setSlaRemainingSec(45);
  }, [scenario.scenarioId, currentStepId]);

  // Gentle 1-second deliberation tick while step is active
  useEffect(() => {
    if (isSubmitted) return;
    const timer = window.setInterval(() => {
      const sec = Math.max(0.5, (performance.now() - stepEnteredAtRef.current) / 1000);
      setLiveElapsedSec(sec);
      setSlaRemainingSec((prev) => {
        if (modelPrediction?.interventionRequired) return prev; // Süre baskısı kaldırıldı!
        return Math.max(0, prev - 1);
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSubmitted, modelPrediction?.interventionRequired]);

  // Run browser-side ONNX inference whenever behavioral features update
  useEffect(() => {
    let active = true;
    const effectiveDecisionSec = decisionDurationSec ?? liveElapsedSec;
    const effectiveFirstSec = firstInteractionSec ?? effectiveDecisionSec;

    OnnxModelService.predict(
      {
        sahne_no: telemetrySession.sahne_no,
        kullanici_seviyesi: TelemetryService.levelToNumeric(userSkillLevel),
        senaryo_zorlugu: TelemetryService.levelToNumeric(scenario.difficulty),
        ilk_etkilesim_sn: Number(effectiveFirstSec.toFixed(2)),
        karar_suresi_sn: Number(Math.max(effectiveFirstSec, effectiveDecisionSec).toFixed(2)),
        sik_degistirme_sayisi: optionSwitchCount,
        ardisik_yanlis_dal: telemetrySession.ardisik_yanlis_dal,
        onceki_ipucu_sayisi: telemetrySession.onceki_ipucu_sayisi,
      },
      hintsRevealed
    )
      .then((res) => {
        if (active) setModelPrediction(res);
      })
      .catch(() => {
        // graceful no-op if WASM still initializing
      });

    return () => {
      active = false;
    };
  }, [
    telemetrySession.sahne_no,
    telemetrySession.ardisik_yanlis_dal,
    telemetrySession.onceki_ipucu_sayisi,
    userSkillLevel,
    scenario.difficulty,
    firstInteractionSec,
    decisionDurationSec,
    liveElapsedSec,
    optionSwitchCount,
    hintsRevealed,
  ]);

  // Accumulated history of choices across the entire scenario attempt
  const [stepOutcomes, setStepOutcomes] = useState<
    Array<{
      stepId: string;
      chosenOptionId: string;
      isOptimal: boolean;
      hintsUsedCount: number;
      socraticAnsweredCorrectly: boolean;
    }>
  >([]);
  const [totalScoreAcc, setTotalScoreAcc] = useState<number[]>([]);
  const [accumulatedGaps, setAccumulatedGaps] = useState<string[]>([]);
  const [totalHintsCount, setTotalHintsCount] = useState<number>(0);

  const selectedOption: DecisionOption | undefined = step.decisionOptions.find(
    (o) => o.id === selectedOptionId
  );

  const handleRevealHint = () => {
    if (hintsRevealed < step.hints.length) {
      setHintsRevealed(hintsRevealed + 1);
      setTotalHintsCount(totalHintsCount + 1);
    }
  };

  const handleSelectOption = (optId: string) => {
    if (isSubmitted) return;
    const elapsedSec = (performance.now() - stepEnteredAtRef.current) / 1000;
    if (firstInteractionSec === null) {
      setFirstInteractionSec(elapsedSec);
    }
    if (selectedOptionId !== null && selectedOptionId !== optId) {
      setOptionSwitchCount((prev) => prev + 1);
    }
    setSelectedOptionId(optId);
  };

  const handleSubmitDecision = () => {
    if (!selectedOptionId || !selectedOption) return;
    const elapsedSec = (performance.now() - stepEnteredAtRef.current) / 1000;
    if (firstInteractionSec === null) {
      setFirstInteractionSec(elapsedSec);
    }
    setDecisionDurationSec(elapsedSec);
    setIsSubmitted(true);
    setTotalScoreAcc([...totalScoreAcc, selectedOption.score]);

    if (selectedOption.knowledgeGapIdentified) {
      setAccumulatedGaps([...accumulatedGaps, selectedOption.knowledgeGapIdentified]);
    }
  };

  const handleSocraticSubmit = (optionId: string) => {
    setSocraticChoiceId(optionId);
    setSocraticSubmitted(true);

    if (!stepLoggedRef.current && selectedOption) {
      stepLoggedRef.current = true;
      const isSocraticCorrect =
        step.socraticFollowUp.options.find((o) => o.id === optionId)?.isCorrect || false;
      const finalDecisionSec =
        decisionDurationSec ?? (performance.now() - stepEnteredAtRef.current) / 1000;
      const finalFirstSec = firstInteractionSec ?? finalDecisionSec;

      onRecordStepTelemetry({
        firstInteractionSec: finalFirstSec,
        decisionDurationSec: finalDecisionSec,
        optionSwitchCount,
        isOptimalDecision: selectedOption.isOptimal,
        isSocraticCorrect,
        hintsUsedInStep: hintsRevealed,
      });
      setStepTelemetrySaved(true);
    }
  };

  const handleProceedToNextStep = () => {
    const isSocraticCorrect = step.socraticFollowUp.options.find(
      (o) => o.id === socraticChoiceId
    )?.isCorrect || false;

    const currentOutcome = {
      stepId: step.stepId,
      chosenOptionId: selectedOptionId!,
      isOptimal: selectedOption?.isOptimal || false,
      hintsUsedCount: hintsRevealed,
      socraticAnsweredCorrectly: isSocraticCorrect,
    };

    const newOutcomes = [...stepOutcomes, currentOutcome];
    setStepOutcomes(newOutcomes);

    // Check branching destination
    const nextStepDestination = selectedOption?.nextStepId;

    if (nextStepDestination && scenario.steps[nextStepDestination] && step.stepNumber < step.totalSteps) {
      // Transition to next branching step
      setCurrentStepId(nextStepDestination);
      setSelectedOptionId(null);
      setIsSubmitted(false);
      setHintsRevealed(0);
      setSocraticChoiceId(null);
      setSocraticSubmitted(false);
      setShowTechnicalConcepts(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // Complete Scenario!
      const avgScore = Math.round(
        totalScoreAcc.reduce((a, b) => a + b, 0) / Math.max(1, totalScoreAcc.length)
      );

      const hintPenaltyPerHint = modelPrediction?.interventionRequired ? 0 : 5;
      const attempt: ScenarioAttempt = {
        attemptId: `att_${Date.now()}`,
        userId,
        scenarioId: scenario.scenarioId,
        scenarioTitle: scenario.title,
        category: scenario.category,
        difficulty: scenario.difficulty,
        selectedOptionIds: newOutcomes.map((o) => o.chosenOptionId),
        stepOutcomes: newOutcomes,
        totalScore: Math.max(0, avgScore - totalHintsCount * hintPenaltyPerHint),
        hintsUsedTotal: totalHintsCount,
        completionStatus: 'completed',
        resultSummary: `Completed all ${step.totalSteps} steps with ${avgScore}% accuracy.`,
        knowledgeGapsIdentified: Array.from(new Set(accumulatedGaps)),
        startedAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
        completedAt: new Date().toISOString(),
      };

      onFinishScenario(attempt);
    }
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }} data-testid="scenario-workspace">
      {/* Top Bar with Step Progress and Exit */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={onExit}
          style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '0.8rem', cursor: 'pointer' }}
          data-testid="exit-scenario-btn"
        >
          ← Exit Scenario
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className={`badge badge-${scenario.difficulty.toLowerCase()}`}>
            {scenario.difficulty}
          </span>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8' }}>
            Step {step.stepNumber} of {step.totalSteps}
          </span>
        </div>
      </div>

      {/* Scenario Title Header */}
      <div>
        <span style={{ fontSize: '0.72rem', color: '#818cf8', fontWeight: 700, textTransform: 'uppercase' }}>
          {scenario.category}
        </span>
        <h1 style={{ fontSize: '1.25rem', lineHeight: '1.3', marginTop: '2px' }} data-testid="scenario-title">
          {scenario.title}
        </h1>
      </div>

      {/* Live Behavioral Telemetry + ONNX Model Adaptation Banner (v2) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          padding: '8px 12px',
          borderRadius: '10px',
          background: modelPrediction?.interventionRequired
            ? 'rgba(168, 85, 247, 0.12)'
            : 'rgba(56, 189, 248, 0.06)',
          border: `1px solid ${
            modelPrediction?.interventionRequired
              ? 'rgba(168, 85, 247, 0.4)'
              : 'rgba(56, 189, 248, 0.22)'
          }`,
          fontSize: '0.72rem',
          color: '#cbd5e1',
          transition: 'all 0.25s ease',
        }}
        data-cy="live-telemetry-strip"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          <span>
            Oturum: <code style={{ color: '#e2e8f0' }}>{telemetrySession.oturum_id}</code> · Sahne #{telemetrySession.sahne_no} · İlk tepki:{' '}
            <strong style={{ color: '#38bdf8' }}>
              {firstInteractionSec !== null ? `${firstInteractionSec.toFixed(1)}s` : `${liveElapsedSec.toFixed(0)}s`}
            </strong>{' '}
            · Şık değişimi: <strong style={{ color: '#fbbf24' }}>{optionSwitchCount}</strong>
          </span>

          {modelPrediction && (
            <span>
              ONNX <code>P(müdahale)</code>:{' '}
              <code
                style={{
                  fontWeight: 800,
                  color: modelPrediction.interventionRequired ? '#c084fc' : '#34d399',
                }}
                data-cy="p"
              >
                {modelPrediction.probability.toFixed(6)}
              </code>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
          {modelPrediction?.interventionRequired ? (
            <span
              style={{ fontWeight: 700, color: '#e9d5ff' }}
              data-cy="calm-mode-badge"
            >
              🌿 Sakin Triyaj Modu: Süre Baskısı Kaldırıldı & İpucu XP Cezası Sıfırlandı
            </span>
          ) : (
            <span
              style={{ fontWeight: 600, color: '#94a3b8' }}
              data-cy="standard-mode-badge"
            >
              ⚡ Otonom Kriz Modu · SLA Hedef Süresi: <strong>{slaRemainingSec}sn</strong>
            </span>
          )}

          {stepTelemetrySaved && (
            <strong style={{ color: '#34d399' }}>✓ Karar satırı CSV'ye işlendi</strong>
          )}
        </div>
      </div>

      {/* Live System Architecture Diagram */}
      {step.diagramState && (
        <ArchitectureDiagram
          nodes={step.diagramState.nodes}
          connections={step.diagramState.connections}
        />
      )}

      {/* Problem Description Card */}
      <div className="cq-card" style={{ borderLeft: '4px solid #38bdf8' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#38bdf8', textTransform: 'uppercase', marginBottom: '4px' }}>
          {step.title}
        </div>
        <p style={{ fontSize: '0.9rem', color: '#f8fafc', lineHeight: '1.45', marginBottom: '10px' }} data-testid="problem-description">
          {step.problemDescription}
        </p>

        {/* Operational Context */}
        <div style={{ background: 'rgba(0, 0, 0, 0.25)', padding: '10px', borderRadius: '8px', marginBottom: '10px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', marginBottom: '2px' }}>
            Operational Context:
          </div>
          <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>{step.operationalContext}</div>
        </div>

        {/* Constraints */}
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', marginBottom: '4px' }}>
            Operational Constraints:
          </div>
          <ul style={{ paddingLeft: '18px', fontSize: '0.8rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {step.constraints.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Telemetry Dashboard Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
        <div className="metric-tile">
          <span className="metric-label">CPU / Node Utilization</span>
          <span className="metric-value">{step.systemMetrics.cpuUtilization}</span>
        </div>
        <div className="metric-tile">
          <span className="metric-label">P99 Response Latency</span>
          <span className="metric-value" style={{ color: '#f87171' }}>{step.systemMetrics.p99Latency}</span>
        </div>
        <div className="metric-tile">
          <span className="metric-label">Error Rate (5xx)</span>
          <span className="metric-value" style={{ color: '#fbbf24' }}>{step.systemMetrics.errorRate}</span>
        </div>
        <div className="metric-tile">
          <span className="metric-label">Database IOPS / Pool</span>
          <span className="metric-value">{step.systemMetrics.databaseIops}</span>
        </div>
      </div>

      {/* Decision Options */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc' }}>
            Select Your Technical Action:
          </span>
          <button
            onClick={handleRevealHint}
            disabled={hintsRevealed >= step.hints.length || isSubmitted}
            style={{
              background: 'none',
              border: 'none',
              color: hintsRevealed < step.hints.length ? '#fbbf24' : '#64748b',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: hintsRevealed < step.hints.length && !isSubmitted ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
            data-testid="request-hint-btn"
          >
            <Lightbulb size={14} />
            <span>Hint ({hintsRevealed}/{step.hints.length})</span>
          </button>
        </div>

        {/* Revealed Hints Drawer */}
        {hintsRevealed > 0 && (
          <div
            style={{
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              borderRadius: '8px',
              padding: '10px 12px',
              marginBottom: '10px',
              fontSize: '0.8rem',
              color: '#fbbf24',
            }}
            data-testid="hints-container"
          >
            <div style={{ fontWeight: 700, marginBottom: '4px' }}>Architectural Hint:</div>
            {step.hints.slice(0, hintsRevealed).map((h, i) => (
              <div key={i} style={{ marginBottom: i < hintsRevealed - 1 ? '4px' : '0' }}>
                • {h}
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }} data-testid="decision-options-list">
          {step.decisionOptions.map((opt) => {
            const isSelected = selectedOptionId === opt.id;
            let cardClass = 'decision-card';
            if (isSelected) cardClass += ' selected';
            if (isSubmitted && isSelected) {
              cardClass += opt.isOptimal ? ' outcome-optimal' : ' outcome-suboptimal';
            }

            return (
              <div
                key={opt.id}
                className={cardClass}
                onClick={() => handleSelectOption(opt.id)}
                data-testid={`decision-option-${opt.id}`}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <div
                    style={{
                      width: '20px',
                      height: '20px',
                      borderRadius: '50%',
                      border: `2px solid ${isSelected ? (isSubmitted ? (opt.isOptimal ? '#10b981' : '#f59e0b') : '#38bdf8') : '#475569'}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginTop: '2px',
                      flexShrink: 0,
                    }}
                  >
                    {isSelected && (
                      <div
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          background: isSubmitted ? (opt.isOptimal ? '#10b981' : '#f59e0b') : '#38bdf8',
                        }}
                      />
                    )}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: isSelected ? '#fff' : '#cbd5e1', lineHeight: '1.35' }}>
                    {opt.text}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pre-Decision Socratic Intervention Scaffold (Triggered ONLY when ONNX model p >= 0.55) */}
        {!isSubmitted && modelPrediction?.interventionRequired && (
          <div
            style={{
              marginTop: '12px',
              padding: '12px 14px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.14), rgba(56, 189, 248, 0.1))',
              border: '1px solid rgba(168, 85, 247, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
            data-cy="socratic-intervention-card"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <HelpCircle size={15} color="#c084fc" />
              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#d8b4fe', textTransform: 'uppercase' }}>
                Sokratik Ön-Müdahale İskelesi (Model p = {modelPrediction.probability.toFixed(2)} ≥ {modelPrediction.threshold})
              </span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#f8fafc', lineHeight: 1.4, fontWeight: 600 }}>
              Kararı onaylamadan önce telemetri çelişkisini sorgula: {step.socraticFollowUp.question}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#cbd5e1', lineHeight: 1.35 }}>
              🔎 <strong>Darboğaz Odak Noktası:</strong> <code>{step.systemMetrics.cpuUtilization}</code> ile{' '}
              <code>{step.systemMetrics.databaseIops}</code> metriklerini karşılaştır; doygun olmayan katmanı ölçeklemek
              darboğazı çözer mi? (Sakin Triyaj Modu aktif: dilersen yukarıdan <strong>0 XP cezayla</strong> ipucu da açabilirsin.)
            </div>
          </div>
        )}

        {/* Submit Decision Button */}
        {!isSubmitted && (
          <button
            className="btn btn-primary"
            onClick={handleSubmitDecision}
            disabled={!selectedOptionId}
            style={{ width: '100%', marginTop: '12px', padding: '12px' }}
            data-testid="submit-decision-btn"
          >
            <span>Execute Decision</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>

      {/* Consequences & Feedback Panel (Revealed after submission) */}
      {isSubmitted && selectedOption && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }} data-testid="consequence-feedback-panel">
          <div
            className="cq-card"
            style={{
              borderLeft: `4px solid ${selectedOption.isOptimal ? '#10b981' : '#f59e0b'}`,
              background: selectedOption.isOptimal ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              {selectedOption.isOptimal ? (
                <CheckCircle2 size={18} color="#10b981" />
              ) : (
                <AlertTriangle size={18} color="#f59e0b" />
              )}
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: selectedOption.isOptimal ? '#10b981' : '#fbbf24' }}>
                {selectedOption.isOptimal ? 'Optimal Architectural Decision (+100 XP)' : 'Suboptimal Decision: Operational Trade-offs Detected'}
              </span>
            </div>

            <div style={{ fontSize: '0.85rem', color: '#f8fafc', marginBottom: '8px', lineHeight: '1.4' }}>
              <strong>Operational Consequences:</strong> {selectedOption.operationalConsequences}
            </div>

            <div style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: '1.4' }}>
              <strong>Trade-Off Analysis:</strong> {selectedOption.tradeOffAnalysis}
            </div>

            {selectedOption.knowledgeGapIdentified && (
              <div
                style={{
                  marginTop: '8px',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  background: 'rgba(244, 63, 94, 0.1)',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  fontSize: '0.75rem',
                  color: '#f87171',
                }}
              >
                <strong>Knowledge Gap Flagged:</strong> {selectedOption.knowledgeGapIdentified}
              </div>
            )}
          </div>

          {/* Socratic Follow-Up Question */}
          <div className="cq-card" style={{ border: '1px solid rgba(168, 85, 247, 0.3)' }} data-testid="socratic-question-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <HelpCircle size={16} color="#a855f7" />
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#c084fc', textTransform: 'uppercase' }}>
                Socratic Reflection
              </span>
            </div>
            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#f8fafc', marginBottom: '10px' }}>
              {step.socraticFollowUp.question}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {step.socraticFollowUp.options.map((sOpt) => {
                const isSelected = socraticChoiceId === sOpt.id;
                let bg = 'rgba(255, 255, 255, 0.02)';
                let border = 'var(--border-subtle)';

                if (socraticSubmitted) {
                  if (sOpt.isCorrect) {
                    bg = 'rgba(16, 185, 129, 0.12)';
                    border = '#10b981';
                  } else if (isSelected && !sOpt.isCorrect) {
                    bg = 'rgba(244, 63, 94, 0.12)';
                    border = '#f43f5e';
                  }
                } else if (isSelected) {
                  bg = 'rgba(168, 85, 247, 0.12)';
                  border = '#a855f7';
                }

                return (
                  <button
                    key={sOpt.id}
                    onClick={() => !socraticSubmitted && handleSocraticSubmit(sOpt.id)}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: bg,
                      border: `1px solid ${border}`,
                      color: '#f8fafc',
                      textAlign: 'left',
                      fontSize: '0.82rem',
                      cursor: socraticSubmitted ? 'default' : 'pointer',
                    }}
                    data-testid={`socratic-option-${sOpt.id}`}
                  >
                    {sOpt.text}
                  </button>
                );
              })}
            </div>

            {socraticSubmitted && socraticChoiceId && (
              <div style={{ marginTop: '10px', fontSize: '0.8rem', color: '#cbd5e1' }}>
                {step.socraticFollowUp.options.find((o) => o.id === socraticChoiceId)?.explanation}
              </div>
            )}
          </div>

          {/* Technical Concepts Toggle */}
          <div className="cq-card">
            <button
              onClick={() => setShowTechnicalConcepts(!showTechnicalConcepts)}
              style={{
                width: '100%',
                background: 'none',
                border: 'none',
                color: '#38bdf8',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BookOpen size={15} />
                Underlying Technical Concepts Explained
              </span>
              {showTechnicalConcepts ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showTechnicalConcepts && (
              <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {step.technicalConceptsExplained.map((tc, idx) => (
                  <div key={idx} style={{ background: 'rgba(0, 0, 0, 0.25)', padding: '10px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f8fafc', marginBottom: '2px' }}>
                      {tc.concept}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginBottom: '4px' }}>
                      {tc.summary}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#34d399', fontWeight: 600 }}>
                      Takeaway: {tc.keyTakeaway}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Continue / Next Step Button */}
          <button
            className="btn btn-primary"
            onClick={handleProceedToNextStep}
            disabled={!socraticSubmitted}
            style={{ width: '100%', padding: '12px' }}
            data-testid="continue-scenario-btn"
          >
            <span>
              {step.stepNumber < step.totalSteps ? 'Continue Scenario (Branching)' : 'Complete Scenario & Record Progress'}
            </span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};
