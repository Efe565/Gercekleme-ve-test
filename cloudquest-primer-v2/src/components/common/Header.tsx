import { Activity, Cloud, Cpu, Flame, User, Smartphone, Monitor, DatabaseBackup, RotateCcw } from '../icons';
import { UserProfile, LearningProgress } from '../../types';
import { TARGET_REAL_SESSIONS } from '../../services/telemetryService';

interface HeaderProps {
  userProfile: UserProfile;
  learningProgress: LearningProgress;
  isDesktopView: boolean;
  realSessionCount: number;
  isTelemetryOpen: boolean;
  isParityLabOpen: boolean;
  onToggleTelemetry: () => void;
  onToggleParityLab: () => void;
  onToggleViewport: () => void;
  onLoadSampleData: () => void;
  onResetData: () => void;
  onNavigateProfile: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  userProfile,
  learningProgress,
  isDesktopView,
  realSessionCount,
  isTelemetryOpen,
  isParityLabOpen,
  onToggleTelemetry,
  onToggleParityLab,
  onToggleViewport,
  onLoadSampleData,
  onResetData,
  onNavigateProfile,
}) => {
  return (
    <header className="top-header" data-testid="app-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div className="brand-badge">
          <div className="brand-icon">
            <Cloud size={16} strokeWidth={2.5} />
          </div>
          <span>CloudQuest</span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {/* Veri Toplama Modu (v2) toggle pill */}
        <button
          onClick={onToggleTelemetry}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: isTelemetryOpen
              ? 'rgba(56, 189, 248, 0.22)'
              : realSessionCount >= TARGET_REAL_SESSIONS
                ? 'rgba(16, 185, 129, 0.16)'
                : 'rgba(56, 189, 248, 0.1)',
            border: `1px solid ${
              realSessionCount >= TARGET_REAL_SESSIONS
                ? 'rgba(16, 185, 129, 0.4)'
                : 'rgba(56, 189, 248, 0.35)'
            }`,
            borderRadius: '999px',
            padding: '3px 8px',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: realSessionCount >= TARGET_REAL_SESSIONS ? '#34d399' : '#38bdf8',
            cursor: 'pointer',
          }}
          title="Veri Toplama Modu: Gerçek oturum sayacı ve anonim CSV dışa aktarma"
          data-cy="telemetry-panel-btn"
          data-testid="telemetry-panel-btn"
        >
          <Activity size={12} />
          <span>
            Veri {realSessionCount}/{TARGET_REAL_SESSIONS}
          </span>
        </button>

        {/* ONNX Parite Lab pill */}
        <button
          onClick={onToggleParityLab}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: isParityLabOpen ? 'rgba(168, 85, 247, 0.24)' : 'rgba(168, 85, 247, 0.1)',
            border: '1px solid rgba(168, 85, 247, 0.35)',
            borderRadius: '999px',
            padding: '3px 8px',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: '#c084fc',
            cursor: 'pointer',
          }}
          title="ONNX Çıkarım & Python Kahini Diferansiyel Parite Laboratuvarı"
          data-cy="open-parity-lab-btn"
        >
          <Cpu size={12} />
          <span>Parite</span>
        </button>

        {/* Streak counter */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(245, 158, 11, 0.15)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '999px',
            padding: '3px 8px',
            fontSize: '0.75rem',
            fontWeight: 700,
            color: '#fbbf24',
          }}
          title={`${learningProgress.streakDays} day learning streak`}
          data-testid="streak-badge"
        >
          <Flame size={13} fill="#fbbf24" color="#fbbf24" />
          <span>{learningProgress.streakDays}d</span>
        </div>

        {/* Viewport switch: Mobile / Desktop simulation */}
        <button
          onClick={onToggleViewport}
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '6px',
            color: '#94a3b8',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
          }}
          title={isDesktopView ? 'Switch to Mobile Frame' : 'Switch to Wide Fluid Frame'}
          data-testid="viewport-toggle-btn"
        >
          {isDesktopView ? <Smartphone size={15} /> : <Monitor size={15} />}
        </button>

        {/* Demo Controls dropdown/buttons */}
        <button
          onClick={onLoadSampleData}
          style={{
            background: 'rgba(56, 189, 248, 0.1)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '8px',
            padding: '4px 8px',
            fontSize: '0.7rem',
            color: '#38bdf8',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            fontWeight: 600,
          }}
          title="Populate with sample student data for demonstration"
          data-testid="load-sample-data-btn"
        >
          <DatabaseBackup size={12} />
          <span>Sample</span>
        </button>

        <button
          onClick={onResetData}
          style={{
            background: 'rgba(244, 63, 94, 0.08)',
            border: '1px solid rgba(244, 63, 94, 0.2)',
            borderRadius: '8px',
            padding: '6px',
            color: '#f87171',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
          }}
          title="Reset application to factory state"
          data-testid="reset-data-btn"
        >
          <RotateCcw size={13} />
        </button>

        {/* User Avatar */}
        <button
          onClick={onNavigateProfile}
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            cursor: 'pointer',
          }}
          title={`Profile: ${userProfile.name} (${userProfile.skillLevel})`}
          data-testid="profile-btn"
        >
          <User size={15} />
        </button>
      </div>
    </header>
  );
};
