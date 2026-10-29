import React from 'react';
import { Server, Database, Globe, Shield, HardDrive, Cpu, Activity, AlertTriangle, CheckCircle2 } from '../icons';

interface DiagramNode {
  id: string;
  label: string;
  status: 'healthy' | 'stressed' | 'down' | 'scaling';
  type: string;
}

interface DiagramConnection {
  from: string;
  to: string;
  status: 'normal' | 'congested' | 'failed';
}

interface ArchitectureDiagramProps {
  nodes?: DiagramNode[];
  connections?: DiagramConnection[];
  title?: string;
}

export const ArchitectureDiagram: React.FC<ArchitectureDiagramProps> = ({
  nodes = [],
  connections = [],
  title = 'Live System Topology & Bottleneck Telemetry',
}) => {
  const getNodeIcon = (type: string, status: string) => {
    switch (type) {
      case 'users':
        return <Globe size={18} className={status === 'stressed' ? 'text-amber-400' : 'text-cyan-400'} />;
      case 'network':
        return <Activity size={18} className="text-blue-400" />;
      case 'compute':
        return <Cpu size={18} className={status === 'healthy' ? 'text-emerald-400' : 'text-rose-400'} />;
      case 'database':
        return <Database size={18} className={status === 'down' ? 'text-rose-400' : status === 'stressed' ? 'text-amber-400' : 'text-emerald-400'} />;
      case 'cache':
        return <Server size={18} className="text-purple-400" />;
      case 'storage':
        return <HardDrive size={18} className={status === 'down' ? 'text-rose-400' : 'text-emerald-400'} />;
      case 'security':
        return <Shield size={18} className={status === 'down' ? 'text-rose-400' : 'text-emerald-400'} />;
      default:
        return <Server size={18} className="text-slate-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'healthy':
        return (
          <span style={{ fontSize: '0.65rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '3px' }}>
            <CheckCircle2 size={11} /> Healthy
          </span>
        );
      case 'stressed':
        return (
          <span style={{ fontSize: '0.65rem', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '3px' }}>
            <AlertTriangle size={11} /> Saturated
          </span>
        );
      case 'down':
        return (
          <span style={{ fontSize: '0.65rem', color: '#f87171', display: 'flex', alignItems: 'center', gap: '3px' }}>
            <AlertTriangle size={11} /> Critical Bottleneck
          </span>
        );
      default:
        return <span style={{ fontSize: '0.65rem', color: '#94a3b8' }}>Scaling</span>;
    }
  };

  if (!nodes || nodes.length === 0) {
    return null;
  }

  return (
    <div className="arch-diagram-container" data-testid="architecture-diagram">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {title}
        </span>
        <span style={{ fontSize: '0.7rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#38bdf8', display: 'inline-block' }} />
          Reactive Flow
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {nodes.map((node, idx) => {
          const isStressed = node.status === 'stressed';
          const isDown = node.status === 'down';
          const isHealthy = node.status === 'healthy';

          const borderColor = isDown
            ? 'rgba(244, 63, 94, 0.6)'
            : isStressed
            ? 'rgba(245, 158, 11, 0.5)'
            : 'rgba(56, 189, 248, 0.25)';

          const bgColor = isDown
            ? 'rgba(244, 63, 94, 0.08)'
            : isStressed
            ? 'rgba(245, 158, 11, 0.06)'
            : 'rgba(255, 255, 255, 0.03)';

          return (
            <React.Fragment key={node.id}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: bgColor,
                  border: `1px solid ${borderColor}`,
                  transition: 'all 0.3s ease',
                }}
                className={isDown ? 'pulse-node-stressed' : isHealthy ? 'pulse-node-healthy' : ''}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: 'rgba(0, 0, 0, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    {getNodeIcon(node.type, node.status)}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f8fafc' }}>{node.label}</div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b', textTransform: 'capitalize' }}>
                      Layer: {node.type}
                    </div>
                  </div>
                </div>
                <div>{getStatusBadge(node.status)}</div>
              </div>

              {idx < nodes.length - 1 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    height: '14px',
                    color: isDown ? '#f87171' : isStressed ? '#fbbf24' : '#38bdf8',
                    fontSize: '0.7rem',
                  }}
                >
                  <span style={{ letterSpacing: '-1px' }}>▼</span>
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
