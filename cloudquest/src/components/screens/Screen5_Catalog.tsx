import React, { useState } from 'react';
import { allScenarios } from '../../data/scenarios';
import { ScenarioCategory, Difficulty } from '../../types';
import { Play, CheckCircle2, Clock, Filter, Sparkles, BookOpen } from '../icons';

interface CatalogProps {
  completedScenarioIds: string[];
  onLaunchScenario: (scenarioId: string) => void;
}

export const Screen5_Catalog: React.FC<CatalogProps> = ({
  completedScenarioIds,
  onLaunchScenario,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');

  const categories = ['All', 'System Design', 'Cloud Operations & Security', 'Backend Engineering', 'Cloud Infrastructure'];
  const difficulties = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  const filteredScenarios = allScenarios.filter((s) => {
    const matchCat = selectedCategory === 'All' || s.category === selectedCategory;
    const matchDiff = selectedDifficulty === 'All' || s.difficulty === selectedDifficulty;
    return matchCat && matchDiff;
  });

  return (
    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }} data-testid="catalog-screen">
      <div>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Scenario Library</h1>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
          Explore realistic cloud architecture challenges across four core domains.
        </p>
      </div>

      {/* Category Pills */}
      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '4px' }}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            style={{
              padding: '6px 12px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              background: selectedCategory === cat ? '#0284c7' : 'rgba(255, 255, 255, 0.05)',
              border: `1px solid ${selectedCategory === cat ? '#38bdf8' : 'var(--border-subtle)'}`,
              color: selectedCategory === cat ? '#fff' : '#94a3b8',
              cursor: 'pointer',
            }}
            data-testid={`filter-cat-${cat.replace(/\s+/g, '-').toLowerCase()}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Scenario Cards Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredScenarios.map((sc) => {
          const isCompleted = completedScenarioIds.includes(sc.scenarioId);

          return (
            <div
              key={sc.scenarioId}
              className="cq-card cq-card-interactive"
              onClick={() => onLaunchScenario(sc.scenarioId)}
              style={{
                borderLeft: isCompleted ? '4px solid #10b981' : '4px solid #38bdf8',
              }}
              data-testid={`scenario-card-${sc.scenarioId}`}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.72rem', color: '#818cf8', fontWeight: 700, textTransform: 'uppercase' }}>
                  {sc.category}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className={`badge badge-${sc.difficulty.toLowerCase()}`}>
                    {sc.difficulty}
                  </span>
                  {isCompleted && (
                    <span style={{ color: '#10b981', display: 'flex', alignItems: 'center', gap: '2px', fontSize: '0.72rem', fontWeight: 700 }}>
                      <CheckCircle2 size={13} /> Completed
                    </span>
                  )}
                </div>
              </div>

              <h2 style={{ fontSize: '1.05rem', lineHeight: '1.35', marginBottom: '6px' }}>
                {sc.title}
              </h2>

              <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '12px', lineHeight: '1.4' }}>
                {sc.learningObjectives[0]}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={13} /> ~{sc.estimatedMinutes} mins • {Object.keys(sc.steps).length} stages
                </span>

                <button
                  className={`btn ${isCompleted ? 'btn-secondary' : 'btn-primary'}`}
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                >
                  <Play size={12} fill="currentColor" />
                  <span>{isCompleted ? 'Replay' : 'Start'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
