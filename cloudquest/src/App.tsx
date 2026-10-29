import React, { useState, useEffect } from 'react';
import { UserProfile, LearningProgress, ScenarioAttempt } from './types';
import { StorageService } from './services/storageService';
import { AdaptiveEngine } from './engine/adaptiveEngine';
import { getScenarioById } from './data/scenarios';
import { Header } from './components/common/Header';
import { BottomNav, NavTabId } from './components/common/BottomNav';
import { Screen1_Onboarding } from './components/screens/Screen1_Onboarding';
import { Screen2_Dashboard } from './components/screens/Screen2_Dashboard';
import { Screen3_ScenarioWorkspace } from './components/screens/Screen3_ScenarioWorkspace';
import { Screen4_SkillMap } from './components/screens/Screen4_SkillMap';
import { Screen5_Catalog } from './components/screens/Screen5_Catalog';
import { Screen6_UsabilityLab } from './components/screens/Screen6_UsabilityLab';

export const App: React.FC = () => {
  const [userProfile, setUserProfile] = useState<UserProfile>(StorageService.getUserProfile());
  const [learningProgress, setLearningProgress] = useState<LearningProgress>(StorageService.getLearningProgress());
  const [attempts, setAttempts] = useState<ScenarioAttempt[]>(StorageService.getAttempts());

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

    setCurrentView('main');
    setActiveTab('dashboard');
  };

  const handleLaunchScenario = (scenarioId: string) => {
    setActiveScenarioId(scenarioId);
    setCurrentView('workspace');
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

    // Return to main dashboard/skillmap
    setCurrentView('main');
    setActiveTab('skillmap');
  };

  const handleLoadSampleData = () => {
    StorageService.loadSampleData();
    setUserProfile(StorageService.getUserProfile());
    setLearningProgress(StorageService.getLearningProgress());
    setAttempts(StorageService.getAttempts());
    setCurrentView('main');
    setActiveTab('dashboard');
  };

  const handleResetData = () => {
    if (window.confirm('Reset all progress, user profile, and attempts to factory state?')) {
      StorageService.resetAllData();
      const freshProfile = StorageService.getUserProfile();
      setUserProfile(freshProfile);
      setLearningProgress(StorageService.getLearningProgress());
      setAttempts([]);
      setCurrentView('onboarding');
    }
  };

  const activeScenario = activeScenarioId ? getScenarioById(activeScenarioId) : null;

  return (
    <div className="app-viewport-wrapper">
      <div className={`app-frame ${isDesktopView ? 'desktop-mode' : ''}`}>
        {/* Global Header */}
        <Header
          userProfile={userProfile}
          learningProgress={learningProgress}
          isDesktopView={isDesktopView}
          onToggleViewport={() => setIsDesktopView(!isDesktopView)}
          onLoadSampleData={handleLoadSampleData}
          onResetData={handleResetData}
          onNavigateProfile={() => setCurrentView('onboarding')}
        />

        {/* Dynamic Screen View */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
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
        </main>
      </div>
    </div>
  );
};

export default App;
