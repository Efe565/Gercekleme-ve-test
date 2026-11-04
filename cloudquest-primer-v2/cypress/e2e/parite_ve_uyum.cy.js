describe('CloudQuest (The Primer v2) — Diferansiyel Parite ve Uyarlamalı Davranış Testleri', () => {
  it('Adım 6a: Python Test Kahini (parite.json) ile Tarayıcı ONNX Çıkarımı < 1e-4 Hata Toleransıyla Uyuşur', () => {
    cy.readFile('tests/parite.json').then((pariteData) => {
      cy.visit('/?parite=1&local_model=1');
      cy.get('[data-cy="parity-lab-screen"]').should('be.visible');

      pariteData.cases.forEach((vaka) => {
        Object.entries(vaka.inputs).forEach(([alan, deger]) => {
          cy.get(`[data-cy="input-${alan}"]`).clear().type(String(deger));
        });

        cy.get('[data-cy="run-inference-btn"]').click();

        cy.get('[data-cy="p"]')
          .should('be.visible')
          .invoke('text')
          .then((metin) => {
            const webProb = parseFloat(metin.trim());
            const oracleProb = Number(vaka.oracle_probability);
            const mutlakFark = Math.abs(webProb - oracleProb);

            expect(
              mutlakFark,
              `${vaka.id}: |p_web(${webProb}) - p_python(${oracleProb})| < 1e-4 olmalı`
            ).to.be.lessThan(1e-4);
          });
      });

      // Toplu parite tablosunu da doğrula
      cy.get('[data-cy="run-all-parity-btn"]').click();
      cy.get('[data-cy="batch-parity-table"]').should('be.visible');
    });
  });

  it('Adım 6b: Aynı Sahnede İki Farklı Oyuncu Davranışı Oyun Mekaniğini Gerçekten Değiştirir', () => {
    // --- OYUNCU 1: Deneyimli ve Kararlı Mühendis (Akış korunmalı, müdahale açılmamalı) ---
    cy.clearLocalStorage();
    cy.window().then((win) => {
      win.localStorage.setItem(
        'cloudquest_user_profile_v1',
        JSON.stringify({
          userId: 'usr_flow_demo',
          name: 'Deneyimli Mimar',
          skillLevel: 'Advanced',
          learningGoals: ['System Design'],
          preferredLearningStyle: 'Scenario-Based Learning',
          dailyTimeBudget: '20 mins',
          cloudKnowledgeSelfRating: 5,
          isOnboarded: true,
          createdAt: new Date().toISOString(),
        })
      );
      win.localStorage.setItem(
        'cloudquest_telemetry_session_v2',
        JSON.stringify({
          oturum_id: 'ses_demo0001',
          sahne_no: 1,
          ardisik_yanlis_dal: 0,
          onceki_ipucu_sayisi: 0,
          autoRotatePerScenario: true,
          rotateOnNextLaunch: false,
        })
      );
    });

    cy.visit('/?local_model=1');
    cy.get('[data-testid="continue-learning-btn"]').click();
    cy.get('[data-testid="scenario-workspace"]').should('be.visible');

    // Tek seferde optimal şıkkı seçer (şık değiştirme = 0)
    cy.get('[data-testid="decision-option-opt-b-inspect-telemetry"]').click();

    cy.get('[data-cy="p"]')
      .should('be.visible')
      .invoke('text')
      .then((txt) => {
        expect(parseFloat(txt.trim())).to.be.lessThan(0.55);
      });
    cy.get('[data-cy="standard-mode-badge"]').should('be.visible');
    cy.get('[data-cy="socratic-intervention-card"]').should('not.exist');

    // --- OYUNCU 2: Aynı Sahnede Kararsız Kalan Başlangıç Seviyesi Öğrenci (Sokratik Müdahale + Sakin Triyaj) ---
    cy.clearLocalStorage();
    cy.window().then((win) => {
      win.localStorage.setItem(
        'cloudquest_user_profile_v1',
        JSON.stringify({
          userId: 'usr_struggle_demo',
          name: 'Yeni Başlayan Mühendis',
          skillLevel: 'Beginner',
          learningGoals: ['System Design'],
          preferredLearningStyle: 'Guided Questions',
          dailyTimeBudget: '20 mins',
          cloudKnowledgeSelfRating: 1,
          isOnboarded: true,
          createdAt: new Date().toISOString(),
        })
      );
      win.localStorage.setItem(
        'cloudquest_telemetry_session_v2',
        JSON.stringify({
          oturum_id: 'ses_demo0002',
          sahne_no: 2,
          ardisik_yanlis_dal: 1,
          onceki_ipucu_sayisi: 0,
          autoRotatePerScenario: true,
          rotateOnNextLaunch: false,
        })
      );
    });

    cy.visit('/?local_model=1');
    cy.get('[data-testid="continue-learning-btn"]').click();
    cy.get('[data-testid="scenario-workspace"]').should('be.visible');

    // Şıklar arasında kararsız salınım yapar (sik_degistirme_sayisi = 3)
    cy.get('[data-testid="decision-option-opt-a-blanket-scale"]').click();
    cy.wait(300);
    cy.get('[data-testid="decision-option-opt-c-blind-restart"]').click();
    cy.wait(300);
    cy.get('[data-testid="decision-option-opt-d-disable-auth"]').click();
    cy.wait(300);
    cy.get('[data-testid="decision-option-opt-a-blanket-scale"]').click();

    // Model olasılığı >= 0.55 olmalı, süre baskısı kalkmalı ve Sokratik Ön-Müdahale kartı açılmalı!
    cy.get('[data-cy="p"]')
      .should('be.visible')
      .invoke('text')
      .then((txt) => {
        expect(parseFloat(txt.trim())).to.be.at.least(0.55);
      });
    cy.get('[data-cy="calm-mode-badge"]').should('be.visible');
    cy.get('[data-cy="socratic-intervention-card"]').should('be.visible');
  });
});

