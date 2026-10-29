describe('CloudQuest — Complete End-to-End Educational Journey', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit('/');
    cy.wait(1000);
  });

  it('Journey 1 to 12: Complete Learning Lifecycle with Telemetry & Usability', () => {
    // 1. Onboarding Screen Loads
    cy.get('[data-testid="onboarding-screen"]').should('be.visible');
    cy.screenshot('01_onboarding_welcome', { capture: 'viewport' });
    cy.wait(1000);

    cy.get('[data-testid="onboarding-name-input"]')
      .clear()
      .type('Alex Cloudwright');
    cy.wait(800);

    // 2. Select Learning Objectives & Budget
    cy.get('[data-testid="goal-cloud-computing"]').click();
    cy.wait(600);
    cy.get('[data-testid="goal-system-design"]').click();
    cy.wait(600);
    cy.get('[data-testid="time-budget-20mins"]').click();
    cy.screenshot('02_onboarding_preferences', { capture: 'viewport' });
    cy.wait(1000);

    cy.get('[data-testid="onboarding-step1-next"]').click();
    cy.wait(1000);

    // 3. Technical Diagnostic Quiz
    cy.get('[data-testid="quiz-q1-distribute_traffic"]').click();
    cy.wait(600);
    cy.get('[data-testid="quiz-q2-replace_backup"]').click();
    cy.wait(600);
    cy.get('[data-testid="quiz-q3-shared_hard_drive"]').click();
    cy.screenshot('03_diagnostic_quiz_answered', { capture: 'viewport' });
    cy.wait(1000);

    cy.get('[data-testid="onboarding-evaluate-quiz-btn"]').click();
    cy.wait(1500);

    // 4. Personalized Learning Path Preview
    cy.contains('Your Personalized Path Preview').should('be.visible');
    cy.screenshot('04_personalized_path_preview', { capture: 'viewport' });
    cy.wait(1500);

    cy.get('[data-testid="start-learning-btn"]').click();
    cy.wait(1500);

    // 5. Personalized Dashboard Loads
    cy.get('[data-testid="dashboard-screen"]').should('be.visible');
    cy.contains('Alex Cloudwright').should('be.visible');
    cy.get('[data-testid="stat-streak"]').should('contain', '1d');
    cy.screenshot('05_personalized_dashboard', { capture: 'viewport' });
    cy.wait(1500);

    // 6. Launch Recommended Scenario (Traffic Spike)
    cy.get('[data-testid="recommended-scenario-card"]').should('be.visible');
    cy.get('[data-testid="continue-learning-btn"]').click();
    cy.wait(1500);

    // 7. Interactive Scenario Workspace Loads
    cy.get('[data-testid="scenario-workspace"]').should('be.visible');
    cy.get('[data-testid="scenario-title"]').should('contain', 'Traffic Spike');
    cy.get('[data-testid="architecture-diagram"]').should('be.visible');
    cy.screenshot('06_scenario_workspace_live_topology', { capture: 'viewport' });
    cy.wait(1500);

    // 8. Request a Hint
    cy.get('[data-testid="request-hint-btn"]').click();
    cy.get('[data-testid="hints-container"]').should('be.visible');
    cy.screenshot('07_architectural_hint_revealed', { capture: 'viewport' });
    cy.wait(1500);

    // 9. Select Decision Option B (Telemetry Inspection)
    cy.get('[data-testid="decision-option-opt-b-inspect-telemetry"]').click();
    cy.wait(800);
    cy.get('[data-testid="submit-decision-btn"]').click();
    cy.wait(1500);

    // 10. Verify Operational Consequence & Trade-Off Feedback
    cy.get('[data-testid="consequence-feedback-panel"]').should('be.visible');
    cy.screenshot('08_consequence_and_tradeoff_feedback', { capture: 'viewport' });
    cy.wait(1500);

    // 11. Answer Socratic Follow-Up Question
    cy.get('[data-testid="socratic-question-card"]').should('be.visible');
    cy.get('[data-testid="socratic-option-soc-2"]').click();
    cy.screenshot('09_socratic_reflection_answered', { capture: 'viewport' });
    cy.wait(1500);

    // 12. Continue through Branching Scenario (Step 2)
    cy.get('[data-testid="continue-scenario-btn"]').click();
    cy.wait(1500);
    cy.contains('Step 2 of 2').should('be.visible');
    cy.screenshot('10_branching_step2_remediation', { capture: 'viewport' });
    cy.wait(1000);

    // Select Cache-Aside Remediation
    cy.get('[data-testid="decision-option-opt-2a-cache-aside-and-replicas"]').click();
    cy.wait(800);
    cy.get('[data-testid="submit-decision-btn"]').click();
    cy.wait(1200);
    cy.get('[data-testid="socratic-option-soc-2-1"]').click();
    cy.wait(1000);

    // Complete Scenario
    cy.get('[data-testid="continue-scenario-btn"]').click();
    cy.wait(1500);

    // 13. Verify Learning Progress & Skill Map are Updated
    cy.get('[data-testid="skill-map-screen"]').should('be.visible');
    cy.screenshot('11_skill_map_domain_mastery', { capture: 'viewport' });
    cy.wait(1500);

    // 14. Reload and Verify Local Persistence
    cy.reload();
    cy.wait(1500);
    cy.get('[data-testid="dashboard-screen"]').should('be.visible');
    cy.get('[data-testid="stat-completed-scenarios"]').should('contain', '1');
    cy.screenshot('12_reloaded_persistent_dashboard', { capture: 'viewport' });
    cy.wait(1200);

    // 15. Usability Evaluation Lab Verification
    cy.get('[data-testid="nav-tab-usability"]').click();
    cy.wait(1200);
    cy.get('[data-testid="usability-lab-screen"]').should('be.visible');
    cy.get('[data-testid="tester-name-input"]').type('Evaluator Student');
    cy.wait(800);
    cy.screenshot('13_usability_lab_checklist', { capture: 'viewport' });
    cy.get('[data-testid="submit-usability-feedback-btn"]').click();
    cy.wait(1000);
    cy.get('[data-testid="feedback-success-banner"]').should('be.visible');
    cy.screenshot('14_usability_evaluation_recorded', { capture: 'viewport' });
    cy.wait(1500);
  });
});
