import React, { useState, useEffect } from 'react';
import { UserProfile, LearningProgress, ScenarioAttempt, TelemetryRow, TelemetrySessionState } from './types';
import { StorageService } from './services/storageService';
import { TelemetryService } from './services/telemetryService';
import { AdaptiveEngine } from './engine/adaptiveEngine';
import { getScenarioById } from './data/scenarios';
import { Header } from './components/common/Header';
import { TelemetryDrawer } from './components/common/TelemetryDrawer';
import { BottomNav, NavTabId } from './components/common/BottomNav';
import { Screen1_Onboarding } from './components/screens/Screen1_Onboarding';
import { Screen2_Dashboard } from './components/screens/Screen2_Dashboard';
import { Screen3_ScenarioWorkspace } from './components/screens/Screen3_ScenarioWorkspace';
import { Screen4_SkillMap } from './components/screens/Screen4_SkillMap';
import { Screen5_Catalog } from './components/screens/Screen5_Catalog';
import { Screen6_UsabilityLab } from './components/screens/Screen6_UsabilityLab';
import { Screen7_ParityLab } from './components/screens/Screen7_ParityLab';

export const App: React.FC = () => {
  const [userProfile, setUserProfile] = useState<UserProfile>(StorageService.getUserProfile());
  const [learningProgress, setLearningProgress] = useState<LearningProgress>(StorageService.getLearningProgress());
  const [attempts, setAttempts] = useState<ScenarioAttempt[]>(StorageService.getAttempts());

  // The Primer v2 — Veri Toplama Modu & ONNX Parite Lab state
  const [telemetryRows, setTelemetryRows] = useState<TelemetryRow[]>(TelemetryService.getRows());
  const [telemetrySession, setTelemetrySession] = useState<TelemetrySessionState>(TelemetryService.getSessionState());
  const [isTelemetryOpen, setIsTelemetryOpen] = useState<boolean>(false);
  const [isParityLabOpen, setIsParityLabOpen] = useState<boolean>(
    () => new URLSearchParams(window.location.search).get('parite') === '1'
  );

  // Navigation state
  const [currentView, setCurrentView] = useState<'onboarding' | 'main' | 'workspace'>('main');
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);

  // Responsive frame toggle: mobile device frame vs wide desktop frame
  const [isDesktopView, setIsDesktopView] = useState<boolean>(false);

  // Auto-route to onboarding if user is not onboarded
  useEffect(() => {
    if (!userProfile.isOnboarded) {
      setCurrentView('onboarding');
    }
  }, [userProfile.isOnboarded]);

  const refreshTelemetryState = () => {
    setTelemetryRows(TelemetryService.getRows());
    setTelemetrySession(TelemetryService.getSessionState());
  };

  const handleOnboardingComplete = (updatedProfile: UserProfile) => {
    StorageService.saveUserProfile(updatedProfile);
    setUserProfile(updatedProfile);

    // Personalize initial recommended scenario based on primary goal
    const updatedProg = { ...learningProgress };
    updatedProg.recommendedNextScenarioIds = AdaptiveEngine.getRecommendedScenarios(
      updatedProg,
      updatedProfile
    );
    StorageService.saveLearningProgress(updatedProg);
    setLearningProgress(updatedProg);

    // Ensure a clean anonymous session ID starts with this newly onboarded player
    const freshSession = TelemetryService.startNewSession(true);
    setTelemetrySession(freshSession);

    setCurrentView('main');
    setActiveTab('dashboard');
  };

  const handleLaunchScenario = (scenarioId: string) => {
    const readySession = TelemetryService.prepareForScenarioLaunch();
    setTelemetrySession(readySession);
    setIsParityLabOpen(false);
    setActiveScenarioId(scenarioId);
    setCurrentView('workspace');
  };

  const handleRecordStepTelemetry = (payload: {
    firstInteractionSec: number;
    decisionDurationSec: number;
    optionSwitchCount: number;
    isOptimalDecision: boolean;
    isSocraticCorrect: boolean;
    hintsUsedInStep: number;
  }) => {
    const sc = activeScenarioId ? getScenarioById(activeScenarioId) : null;
    if (!sc) return;

    const { updatedSession } = TelemetryService.recordStepDecision({
      userSkillLevel: userProfile.skillLevel,
      scenarioDifficulty: sc.difficulty,
      ...payload,
    });
    setTelemetrySession(updatedSession);
    setTelemetryRows(TelemetryService.getRows());
  };

  const handleFinishScenario = (attempt: ScenarioAttempt) => {
    const sc = getScenarioById(attempt.scenarioId);
    if (!sc) return;

    // Save attempt record
    StorageService.saveAttempt(attempt);
    const updatedAttempts = StorageService.getAttempts();
    setAttempts(updatedAttempts);

    // Run adaptive engine update
    const updatedProgress = AdaptiveEngine.processAttemptOutcome(learningProgress, attempt, sc);
    StorageService.saveLearningProgress(updatedProgress);
    setLearningProgress(updatedProgress);

    // Mark session ready to rotate on next scenario launch (if autoRotate enabled)
    const markedSession = TelemetryService.markScenarioCompleted();
    setTelemetrySession(markedSession);

    // Return to main dashboard/skillmap
    setCurrentView('main');
    setActiveTab('skillmap');
  };

  const handleStartNewParticipant = () => {
    StorageService.resetAllData();
    const freshProfile = StorageService.getUserProfile();
    setUserProfile(freshProfile);
    setLearningProgress(StorageService.getLearningProgress());
    setAttempts([]);
    const freshSession = TelemetryService.startNewSession(true);
    setTelemetrySession(freshSession);
    setIsTelemetryOpen(false);
    setIsParityLabOpen(false);
    setCurrentView('onboarding');
  };

  const handleLoadSampleData = () => {
    StorageService.loadSampleData();
    setUserProfile(StorageService.getUserProfile());
    setLearningProgress(StorageService.getLearningProgress());
    setAttempts(StorageService.getAttempts());
    setIsParityLabOpen(false);
    setCurrentView('main');
    setActiveTab('dashboard');
  };

  const handleResetData = () => {
    if (window.confirm('Reset user profile and scenario progress? (Collected CSV telemetry rows are preserved.)')) {
      StorageService.resetAllData();
      const freshProfile = StorageService.getUserProfile();
      setUserProfile(freshProfile);
      setLearningProgress(StorageService.getLearningProgress());
      setAttempts([]);
      const freshSession = TelemetryService.startNewSession(true);
      setTelemetrySession(freshSession);
      setIsParityLabOpen(false);
      setCurrentView('onboarding');
    }
  };

  const activeScenario = activeScenarioId ? getScenarioById(activeScenarioId) : null;
  const telemetryStats = TelemetryService.getStats(telemetryRows);

  return (
    <div className="app-viewport-wrapper">
      <div className={`app-frame ${isDesktopView ? 'desktop-mode' : ''}`}>
        {/* Global Header */}
        <Header
          userProfile={userProfile}
          learningProgress={learningProgress}
          isDesktopView={isDesktopView}
          realSessionCount={telemetryStats.uniqueRealSessions}
          isTelemetryOpen={isTelemetryOpen}
          isParityLabOpen={isParityLabOpen}
          onToggleTelemetry={() => setIsTelemetryOpen((prev) => !prev)}
          onToggleParityLab={() => setIsParityLabOpen((prev) => !prev)}
          onToggleViewport={() => setIsDesktopView(!isDesktopView)}
          onLoadSampleData={handleLoadSampleData}
          onResetData={handleResetData}
          onNavigateProfile={() => {
            setIsParityLabOpen(false);
            setCurrentView('onboarding');
          }}
        />

        {/* Collapsible Data Collection Drawer (non-blocking, closed by default) */}
        {isTelemetryOpen && (
          <TelemetryDrawer
            rows={telemetryRows}
            sessionState={telemetrySession}
            onStartNewSession={() => setTelemetrySession(TelemetryService.startNewSession(true))}
            onStartNewParticipant={handleStartNewParticipant}
            onToggleAutoRotate={(enabled) =>
              setTelemetrySession(TelemetryService.setAutoRotatePerScenario(enabled))
            }
            onRowsChanged={refreshTelemetryState}
            onClose={() => setIsTelemetryOpen(false)}
          />
        )}

        {/* Dynamic Screen View */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {isParityLabOpen ? (
            <Screen7_ParityLab onBack={() => setIsParityLabOpen(false)} />
          ) : (
            <>
              {currentView === 'onboarding' && (
                <Screen1_Onboarding
                  initialProfile={userProfile}
                  onComplete={handleOnboardingComplete}
                />
              )}

              {currentView === 'workspace' && activeScenario && (
                <Screen3_ScenarioWorkspace
                  scenario={activeScenario}
                  userId={userProfile.userId}
                  userSkillLevel={userProfile.skillLevel}
                  telemetrySession={telemetrySession}
                  onRecordStepTelemetry={handleRecordStepTelemetry}
                  onFinishScenario={handleFinishScenario}
                  onExit={() => setCurrentView('main')}
                />
              )}

              {currentView === 'main' && (
                <>
                  {activeTab === 'dashboard' && (
                    <Screen2_Dashboard
                      userProfile={userProfile}
                      learningProgress={learningProgress}
                      attempts={attempts}
                      onStartScenario={handleLaunchScenario}
                      onNavigateCatalog={() => setActiveTab('catalog')}
                      onNavigateSkillMap={() => setActiveTab('skillmap')}
                    />
                  )}

                  {activeTab === 'catalog' && (
                    <Screen5_Catalog
                      completedScenarioIds={learningProgress.completedScenarioIds}
                      onLaunchScenario={handleLaunchScenario}
                    />
                  )}

                  {activeTab === 'skillmap' && (
                    <Screen4_SkillMap
                      userProfile={userProfile}
                      learningProgress={learningProgress}
                      attempts={attempts}
                      onReviewWeakAreas={() => setActiveTab('catalog')}
                      onLaunchScenario={handleLaunchScenario}
                    />
                  )}

                  {activeTab === 'usability' && <Screen6_UsabilityLab />}

                  <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
