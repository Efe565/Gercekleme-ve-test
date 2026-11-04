import React from 'react';

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  color?: string;
  fill?: string;
  strokeWidth?: number | string;
}

const defaultProps = (props: IconProps) => ({
  width: props.size || 20,
  height: props.size || 20,
  viewBox: '0 0 24 24',
  fill: props.fill || 'none',
  stroke: props.color || 'currentColor',
  strokeWidth: props.strokeWidth || 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  ...props,
});

export const Cloud: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" /></svg>
);
export const Flame: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" /></svg>
);
export const User: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
);
export const Smartphone: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><rect width="14" height="20" x="5" y="2" rx="2" ry="2" /><path d="M12 18h.01" /></svg>
);
export const Monitor: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><rect width="20" height="14" x="2" y="3" rx="2" /><line x1="8" x2="16" y1="21" y2="21" /><line x1="12" x2="12" y1="17" y2="21" /></svg>
);
export const DatabaseBackup: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 12a9 3 0 0 0 5 2.69" /><path d="M21 9.3V5" /><path d="M3 5v14a9 3 0 0 0 6.47 2.88" /><path d="M12 12v4h4" /><path d="M13 20a5 5 0 1 0-5-5" /></svg>
);
export const RotateCcw: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /></svg>
);
export const LayoutDashboard: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></svg>
);
export const Compass: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" /></svg>
);
export const LineChart: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M3 3v18h18" /><path d="m19 9-5 5-4-4-3 3" /></svg>
);
export const ClipboardCheck: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><rect width="8" height="4" x="8" y="2" rx="1" ry="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="m9 14 2 2 4-4" /></svg>
);
export const Server: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><rect width="20" height="8" x="2" y="2" rx="2" ry="2" /><rect width="20" height="8" x="2" y="14" rx="2" ry="2" /><line x1="6" x2="6.01" y1="6" y2="6" /><line x1="6" x2="6.01" y1="18" y2="18" /></svg>
);
export const Database: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5V19A9 3 0 0 0 21 19V5" /><path d="M3 12A9 3 0 0 0 21 12" /></svg>
);
export const Globe: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="12" r="10" /><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /><path d="M2 12h20" /></svg>
);
export const Shield: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /></svg>
);
export const HardDrive: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><line x1="22" x2="2" y1="12" y2="12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /><line x1="6" x2="6.01" y1="16" y2="16" /><line x1="10" x2="10.01" y1="16" y2="16" /></svg>
);
export const Cpu: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><rect width="16" height="16" x="4" y="4" rx="2" /><rect width="6" height="6" x="9" y="9" rx="1" /><path d="M15 2v2" /><path d="M15 20v2" /><path d="M2 15h2" /><path d="M2 9h2" /><path d="M20 15h2" /><path d="M20 9h2" /><path d="M9 2v2" /><path d="M9 20v2" /></svg>
);
export const Activity: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
);
export const AlertTriangle: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><line x1="12" x2="12" y1="9" y2="13" /><line x1="12" x2="12.01" y1="17" y2="17" /></svg>
);
export const CheckCircle2: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>
);
export const Sparkles: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" /></svg>
);
export const ArrowRight: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
);
export const Check: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M20 6 9 17l-5-5" /></svg>
);
export const ShieldCheck: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><path d="m9 12 2 2 4-4" /></svg>
);
export const HelpCircle: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" x2="12.01" y1="17" y2="17" /></svg>
);
export const Clock: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
);
export const Target: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg>
);
export const Layers: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></svg>
);
export const Play: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polygon points="6 3 20 12 6 21 6 3" /></svg>
);
export const Award: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="8" r="6" /><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg>
);
export const ChevronRight: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="m9 18 6-6-6-6" /></svg>
);
export const ChevronDown: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="m6 9 6 6 6-6" /></svg>
);
export const ChevronUp: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="m18 15-6-6-6 6" /></svg>
);
export const BookOpen: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg>
);
export const AlertOctagon: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
);
export const RefreshCw: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M8 16H3v5" /></svg>
);
export const BarChart3: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M3 3v18h18" /><path d="M18 17V9" /><path d="M13 17V5" /><path d="M8 17v-3" /></svg>
);
export const Filter: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></svg>
);
export const CheckSquare: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>
);
export const Square: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><rect width="18" height="18" x="3" y="3" rx="2" /></svg>
);
export const Star: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
);
export const Send: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></svg>
);
export const Download: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
);
export const FileText: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4" /><path d="M10 9H8" /><path d="M16 13H8" /><path d="M16 17H8" /></svg>
);
export const Lightbulb: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" /></svg>
);
export const TrendingDown: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polyline points="22 17 13.5 8.5 8.5 13.5 2 7" /><polyline points="16 17 22 17 22 11" /></svg>
);
export const TrendingUp: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></svg>
);
export const ShieldAlert: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
);
export const XCircle: React.FC<IconProps> = (p) => (
  <svg {...defaultProps(p)}><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></svg>
);
