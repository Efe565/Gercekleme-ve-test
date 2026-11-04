import React, { useState } from 'react';
import { TelemetryRow, TelemetrySessionState } from '../../types';
import { TARGET_REAL_SESSIONS, TelemetryService } from '../../services/telemetryService';
import { Activity, CheckCircle2, Download, FileText, RefreshCw, ShieldCheck, User, XCircle } from '../icons';

interface TelemetryDrawerProps {
  rows: TelemetryRow[];
  sessionState: TelemetrySessionState;
  onStartNewSession: () => void;
  onStartNewParticipant: () => void;
  onToggleAutoRotate: (enabled: boolean) => void;
  onRowsChanged: () => void;
  onClose: () => void;
}

export const TelemetryDrawer: React.FC<TelemetryDrawerProps> = ({
  rows,
  sessionState,
  onStartNewSession,
  onStartNewParticipant,
  onToggleAutoRotate,
  onRowsChanged,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [mergeText, setMergeText] = useState('');
  const [mergeFeedback, setMergeFeedback] = useState<string | null>(null);

  const stats = TelemetryService.getStats(rows);
  const progressPct = Math.min(100, Math.round((stats.uniqueRealSessions / TARGET_REAL_SESSIONS) * 100));
  const goalReached = stats.uniqueRealSessions >= TARGET_REAL_SESSIONS;

  const handleCopyCsv = async () => {
    try {
      await navigator.clipboard.writeText(TelemetryService.toCsv(rows));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setMergeFeedback('Panoya kopyalanamadı; doğrudan CSV İndir butonunu kullanabilirsiniz.');
    }
  };

  const handleMergeCsv = () => {
    const res = TelemetryService.mergeCsvText(mergeText);
    if (res.error) {
      setMergeFeedback(`✗ ${res.error}`);
    } else {
      setMergeFeedback(`✓ ${res.added} yeni karar satırı eklendi (${res.skipped} mükerrer satır atlandı).`);
      setMergeText('');
      onRowsChanged();
    }
  };

  const handleClearRows = () => {
    if (window.confirm('Toplanan tüm telemetri satırları silinsin mi? Bu işlem geri alınamaz.')) {
      TelemetryService.clearTelemetryRows();
      onRowsChanged();
    }
  };

  return (
    <section
      style={{
        margin: '10px 14px 0',
        padding: '14px',
        borderRadius: '12px',
        background: 'linear-gradient(145deg, rgba(15, 23, 42, 0.98), rgba(9, 13, 22, 0.98))',
        border: '1px solid rgba(56, 189, 248, 0.35)',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.45)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
      data-cy="telemetry-drawer"
      data-testid="telemetry-drawer"
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={16} color="#38bdf8" />
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc' }}>
            Veri Toplama Modu (The Primer v2)
          </span>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'none',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
          }}
          title="Paneli kapat"
          data-cy="close-telemetry-drawer-btn"
        >
          <XCircle size={16} />
        </button>
      </div>

      {/* KVKK Zero-PII Assurance */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px',
          padding: '8px 10px',
          borderRadius: '8px',
          background: 'rgba(16, 185, 129, 0.08)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          fontSize: '0.74rem',
          color: '#a7f3d0',
          lineHeight: 1.4,
        }}
      >
        <ShieldCheck size={15} color="#10b981" style={{ flexShrink: 0, marginTop: '1px' }} />
        <div>
          <strong>KVKK & Sıfır Kişisel Veri:</strong> Ad/rumuz, e-posta, IP veya cihaz kimliği kesinlikle kaydedilmez.
          Yalnızca rastgele anonim oturum kodu (<code>{sessionState.oturum_id}</code>) ve sahne içi süre/etkileşim sayıları toplanır.
        </div>
      </div>

      {/* 15 Real Sessions Progress Bar */}
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '8px',
          padding: '10px 12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: goalReached ? '#34d399' : '#38bdf8' }}>
            {goalReached ? '✓ Hedef Tamamlandı: ' : 'Gerçek Oturum İlerlemesi: '}
            <span data-cy="real-session-count">{stats.uniqueRealSessions}</span> / {TARGET_REAL_SESSIONS} Oturum
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
            Toplam <strong style={{ color: '#f8fafc' }} data-cy="telemetry-row-count">{stats.totalRows}</strong> karar satırı
          </span>
        </div>

        <div style={{ width: '100%', height: '7px', background: '#1e293b', borderRadius: '999px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.max(4, progressPct)}%`,
              height: '100%',
              background: goalReached ? '#10b981' : 'linear-gradient(90deg, #0284c7, #38bdf8)',
              borderRadius: '999px',
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '6px',
            marginTop: '8px',
            fontSize: '0.72rem',
            color: '#94a3b8',
          }}
        >
          <span>
            Aktif Oturum: <code style={{ color: '#e2e8f0' }}>{sessionState.oturum_id}</code> (Sahne #{sessionState.sahne_no})
          </span>
          <span>
            Sınıf Dağılımı: <code>1:{stats.positiveLabelCount}</code> · <code>0:{stats.negativeLabelCount}</code>
          </span>
        </div>
      </div>

      {/* Session & Multi-Player Controls */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <button
          onClick={onStartNewSession}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            background: 'rgba(56, 189, 248, 0.12)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            color: '#38bdf8',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
          data-cy="new-session-btn"
        >
          <RefreshCw size={13} />
          <span>Yeni Oturum ID</span>
        </button>

        <button
          onClick={onStartNewParticipant}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            background: 'rgba(168, 85, 247, 0.12)',
            border: '1px solid rgba(168, 85, 247, 0.35)',
            color: '#c084fc',
            fontSize: '0.75rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
          title="Toplanan CSV verilerini silmeden yeni arkadaşınız için Tanı Quizi ekranına döner"
          data-cy="new-participant-btn"
        >
          <User size={13} />
          <span>Yeni Katılımcı (Veriyi Koru)</span>
        </button>
      </div>

      <label
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.74rem',
          color: '#cbd5e1',
          cursor: 'pointer',
        }}
      >
        <input
          type="checkbox"
          checked={sessionState.autoRotatePerScenario}
          onChange={(e) => onToggleAutoRotate(e.target.checked)}
        />
        <span>Her tamamlanan senaryodan sonra bir sonraki oyunda yeni <code>oturum_id</code> başlat (önerilen)</span>
      </label>

      {/* CSV Export Actions */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          onClick={() => TelemetryService.downloadCsv('oturumlar.csv')}
          disabled={rows.length === 0}
          style={{
            flex: 2,
            padding: '9px 12px',
            borderRadius: '8px',
            background: rows.length > 0 ? '#0284c7' : '#1e293b',
            border: 'none',
            color: rows.length > 0 ? '#fff' : '#64748b',
            fontSize: '0.78rem',
            fontWeight: 700,
            cursor: rows.length > 0 ? 'pointer' : 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
          data-cy="download-csv-btn"
        >
          <Download size={14} />
          <span>CSV İndir (oturumlar.csv)</span>
        </button>

        <button
          onClick={handleCopyCsv}
          disabled={rows.length === 0}
          style={{
            flex: 1,
            padding: '9px 10px',
            borderRadius: '8px',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-subtle)',
            color: rows.length > 0 ? '#e2e8f0' : '#64748b',
            fontSize: '0.75rem',
            fontWeight: 600,
            cursor: rows.length > 0 ? 'pointer' : 'default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px',
          }}
          data-cy="copy-csv-btn"
        >
          {copied ? <CheckCircle2 size={13} color="#10b981" /> : <FileText size={13} />}
          <span>{copied ? 'Kopyalandı' : 'Kopyala'}</span>
        </button>
      </div>

      {/* Progressive Disclosure (<details>) per modern-web-guidance noise reduction */}
      <details style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#cbd5e1' }}>
          CSV Önizleme / Farklı Cihazdan CSV Birleştir ({rows.length} satır)
        </summary>
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <pre
            style={{
              margin: 0,
              padding: '8px',
              borderRadius: '6px',
              background: '#050811',
              border: '1px solid var(--border-subtle)',
              color: '#93c5fd',
              fontSize: '0.68rem',
              maxHeight: '120px',
              overflow: 'auto',
              whiteSpace: 'pre',
            }}
            data-cy="csv-preview"
          >
            {TelemetryService.toCsv(rows)}
          </pre>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
              Arkadaşlarınızın gönderdiği CSV satırlarını buraya yapıştırıp birleştirin:
            </label>
            <textarea
              value={mergeText}
              onChange={(e) => setMergeText(e.target.value)}
              placeholder="oturum_id,kaynak,sahne_no,..."
              rows={3}
              style={{
                width: '100%',
                background: '#050811',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                padding: '6px 8px',
                color: '#f8fafc',
                fontSize: '0.7rem',
                fontFamily: 'monospace',
              }}
              data-cy="merge-csv-textarea"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <button
                onClick={handleMergeCsv}
                disabled={!mergeText.trim()}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  background: mergeText.trim() ? 'rgba(16, 185, 129, 0.18)' : 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  color: mergeText.trim() ? '#34d399' : '#64748b',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: mergeText.trim() ? 'pointer' : 'default',
                }}
                data-cy="merge-csv-btn"
              >
                CSV Satırlarını Birleştir
              </button>

              {rows.length > 0 && (
                <button
                  onClick={handleClearRows}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    background: 'rgba(244, 63, 94, 0.1)',
                    border: '1px solid rgba(244, 63, 94, 0.25)',
                    color: '#f87171',
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                  }}
                >
                  Toplanan Veriyi Temizle
                </button>
              )}
            </div>
            {mergeFeedback && (
              <div style={{ fontSize: '0.72rem', color: mergeFeedback.startsWith('✓') ? '#34d399' : '#f87171' }}>
                {mergeFeedback}
              </div>
            )}
          </div>
        </div>
      </details>
    </section>
  );
};

