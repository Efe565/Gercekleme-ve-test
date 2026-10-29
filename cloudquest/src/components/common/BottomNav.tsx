import { LayoutDashboard, Compass, LineChart, ClipboardCheck } from '../icons';

export type NavTabId = 'dashboard' | 'catalog' | 'skillmap' | 'usability';

interface BottomNavProps {
  activeTab: NavTabId;
  onTabChange: (tab: NavTabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  return (
    <nav className="bottom-nav" data-testid="bottom-nav-bar">
      <button
        className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
        onClick={() => onTabChange('dashboard')}
        data-testid="nav-tab-dashboard"
      >
        <LayoutDashboard size={20} />
        <span>Dashboard</span>
      </button>

      <button
        className={`nav-tab ${activeTab === 'catalog' ? 'active' : ''}`}
        onClick={() => onTabChange('catalog')}
        data-testid="nav-tab-catalog"
      >
        <Compass size={20} />
        <span>Scenarios</span>
      </button>

      <button
        className={`nav-tab ${activeTab === 'skillmap' ? 'active' : ''}`}
        onClick={() => onTabChange('skillmap')}
        data-testid="nav-tab-skillmap"
      >
        <LineChart size={20} />
        <span>Skill Map</span>
      </button>

      <button
        className={`nav-tab ${activeTab === 'usability' ? 'active' : ''}`}
        onClick={() => onTabChange('usability')}
        data-testid="nav-tab-usability"
      >
        <ClipboardCheck size={20} />
        <span>Usability Lab</span>
      </button>
    </nav>
  );
};
