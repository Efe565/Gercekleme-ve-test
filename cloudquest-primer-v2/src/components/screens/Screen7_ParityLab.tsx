import React, { useEffect, useState } from 'react';
import { InferenceInputs, InferenceResult, OnnxModelService } from '../../services/onnxModelService';
import { ModelConfigContract } from '../../types';
import { Activity, CheckCircle2, Cpu, Play, ShieldCheck, XCircle } from '../icons';

interface ParityReferenceCase {
  id: string;
  description: string;
  inputs: InferenceInputs;
  oracle_probability: number;
  expected_intervention: boolean;
}

interface ParityLabProps {
  onBack: () => void;
}

const DEFAULT_INPUTS: InferenceInputs = {
  sahne_no: 2,
  kullanici_seviyesi: 1,
  senaryo_zorlugu: 2,
  ilk_etkilesim_sn: 12.4,
  karar_suresi_sn: 34.0,
  sik_degistirme_sayisi: 3,
  ardisik_yanlis_dal: 1,
  onceki_ipucu_sayisi: 1,
};

export const Screen7_ParityLab: React.FC<ParityLabProps> = ({ onBack }) => {
  const [config, setConfig] = useState<ModelConfigContract | null>(null);
  const [formValues, setFormValues] = useState<InferenceInputs>(DEFAULT_INPUTS);
  const [result, setResult] = useState<InferenceResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [oracleCases, setOracleCases] = useState<ParityReferenceCase[]>([]);
  const [batchResults, setBatchResults] = useState<
    Array<{
      id: string;
      oracleProb: number;
      webProb: number;
      absDiff: number;
      passed: boolean;
    }>
  >([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { config: loadedConfig } = await OnnxModelService.ensureInitialized();
        if (!mounted) return;
        setConfig(loadedConfig);

        const initial = await OnnxModelService.predict(DEFAULT_INPUTS);
        if (mounted) setResult(initial);

        // Load parite.json if available in public/ or root dev server
        const baseUrl = import.meta.env.BASE_URL || '/';
        for (const path of [`${baseUrl}parite.json`, '/tests/parite.json']) {
          try {
            const r = await fetch(path, { cache: 'no-store' });
            if (r.ok) {
              const data = await r.json();
              if (mounted && Array.isArray(data.cases)) {
                setOracleCases(data.cases as ParityReferenceCase[]);
              }
              break;
            }
          } catch {
            // ignore
          }
        }
      } catch (e) {
        if (mounted) setError(e instanceof Error ? e.message : String(e));
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleFieldChange = (name: keyof InferenceInputs, raw: string) => {
    setResult(null);
    setFormValues((prev) => ({
      ...prev,
      [name]: Number(raw),
    }));
  };

  const handleRunSingle = async (customInputs?: InferenceInputs) => {
    setError(null);
    setResult(null);
    const targetInputs = customInputs || formValues;
    try {
      const res = await OnnxModelService.predict(targetInputs);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleSelectPreset = async (preset: ParityReferenceCase) => {
    setFormValues(preset.inputs);
    await handleRunSingle(preset.inputs);
  };

  const handleRunAllParityChecks = async () => {
    const out: Array<{
      id: string;
      oracleProb: number;
      webProb: number;
      absDiff: number;
      passed: boolean;
    }> = [];

    for (const c of oracleCases) {
      const r = await OnnxModelService.predict(c.inputs);
      const absDiff = Math.abs(r.probability - c.oracle_probability);
      out.push({
        id: c.id,
        oracleProb: c.oracle_probability,
        webProb: r.probability,
        absDiff,
        passed: absDiff < 1e-4,
      });
    }
    setBatchResults(out);
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }} data-cy="parity-lab-screen">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={onBack}
          style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '0.8rem', cursor: 'pointer' }}
          data-cy="exit-parity-lab-btn"
        >
          ← Uygulamaya Dön
        </button>
        <span className="badge badge-beginner">ONNX Runtime Web · Opset 17</span>
      </div>

      <div>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 800 }}>
          ONNX Çıkarım & Diferansiyel Parite Laboratuvarı
        </h1>
        <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '4px' }}>
          Python Test Kahini (<code>tests/parite.py</code>) ile tarayıcı içi <code>onnxruntime-web</code> çıkarımının{' '}
          <code>&lt; 1e-4</code> hata toleransı altında birebir uyuştuğunu doğrular.
        </p>
      </div>

      {error && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            background: 'rgba(244, 63, 94, 0.12)',
            border: '1px solid rgba(244, 63, 94, 0.35)',
            color: '#f87171',
            fontSize: '0.8rem',
          }}
        >
          ✗ Model Hatası: {error}
        </div>
      )}

      {/* Preset Vectors */}
      {oracleCases.length > 0 && (
        <div className="cq-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#38bdf8' }}>
              Referans Girdi Vektörleri (parite.json)
            </span>
            <button
              onClick={handleRunAllParityChecks}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                background: 'rgba(16, 185, 129, 0.16)',
                border: '1px solid rgba(16, 185, 129, 0.4)',
                color: '#34d399',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
              data-cy="run-all-parity-btn"
            >
              5 Vektörü Birden Doğrula
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {oracleCases.map((c, idx) => (
              <button
                key={c.id}
                onClick={() => handleSelectPreset(c)}
                style={{
                  padding: '5px 8px',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-subtle)',
                  color: '#cbd5e1',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                }}
                data-cy={`preset-case-${idx + 1}`}
              >
                #{idx + 1} {c.id.replace(/^ornek_\d+_/, '')}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dynamic Contract Input Form */}
      <div className="cq-card">
        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f8fafc', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Cpu size={15} color="#38bdf8" />
          <span>Sözleşme Girdileri (config.json → features)</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
          {(config?.features || Object.keys(DEFAULT_INPUTS).map((k) => ({ name: k as keyof InferenceInputs, label: k }))).map(
            (feat) => (
              <label key={feat.name} style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.72rem', color: '#94a3b8' }}>
                <span>{feat.label}</span>
                <input
                  type="number"
                  step="any"
                  name={feat.name}
                  value={formValues[feat.name]}
                  onChange={(e) => handleFieldChange(feat.name, e.target.value)}
                  style={{
                    background: '#090d16',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                    padding: '6px 8px',
                    color: '#fff',
                    fontSize: '0.82rem',
                  }}
                  data-cy={`input-${feat.name}`}
                />
              </label>
            )
          )}
        </div>

        <button
          className="btn btn-primary"
          onClick={() => handleRunSingle()}
          style={{ width: '100%', marginTop: '12px', padding: '10px' }}
          data-cy="run-inference-btn"
        >
          <Play size={14} />
          <span>Tarayıcıda Çıkarım Çalıştır (onnxruntime-web)</span>
        </button>
      </div>

      {/* Output Probability Card (data-cy="p") */}
      {result && (
        <div
          className="cq-card"
          style={{
            borderLeft: `4px solid ${result.interventionRequired ? '#a855f7' : '#10b981'}`,
          }}
          data-cy="parity-result-card"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
              Sokratik Müdahale Olasılığı P(y=1 | x)
            </span>
            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
              {result.latencyMs} ms · {result.sourceMode === 'hf-pinned' ? 'HF Pinned' : 'Yerel ONNX'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <code
              style={{
                fontSize: '1.65rem',
                fontWeight: 800,
                color: result.interventionRequired ? '#c084fc' : '#34d399',
              }}
              data-cy="p"
            >
              {result.probability.toFixed(6)}
            </code>
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: result.interventionRequired ? '#c084fc' : '#34d399',
              }}
              data-cy="model-decision"
            >
              {result.interventionRequired
                ? `≥ ${result.threshold} → Sokratik Müdahale + Sakin Triyaj`
                : `< ${result.threshold} → Otonom Kriz Akışı`}
            </span>
          </div>

          <div style={{ marginTop: '6px', fontSize: '0.68rem', color: '#64748b', wordBreak: 'break-all' }}>
            Kaynak: <code data-cy="model-source">{result.sourceUrl}</code>
          </div>
        </div>
      )}

      {/* Batch Parity Verification Table */}
      {batchResults.length > 0 && (
        <div className="cq-card" data-cy="batch-parity-table">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', fontSize: '0.8rem', fontWeight: 700, color: '#34d399' }}>
            <ShieldCheck size={16} color="#10b981" />
            <span>Diferansiyel Parite Sonuçları (Tolerans: 1e-4)</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {batchResults.map((row) => (
              <div
                key={row.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 8px',
                  borderRadius: '6px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.72rem',
                }}
              >
                <span style={{ color: '#e2e8f0', fontWeight: 600 }}>{row.id}</span>
                <span style={{ color: '#94a3b8', fontFamily: 'monospace' }}>
                  Py:{row.oracleProb.toFixed(6)} | Web:{row.webProb.toFixed(6)} | Δ={row.absDiff.toExponential(1)}{' '}
                  {row.passed ? (
                    <CheckCircle2 size={13} color="#10b981" style={{ verticalAlign: 'middle' }} />
                  ) : (
                    <XCircle size={13} color="#f43f5e" style={{ verticalAlign: 'middle' }} />
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {config && (
        <details style={{ fontSize: '0.72rem', color: '#94a3b8' }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
            Aktif Sözleşme (config.json · AUC {config.metrics?.auc} · F1 {config.metrics?.f1})
          </summary>
          <pre
            style={{
              marginTop: '6px',
              padding: '8px',
              borderRadius: '8px',
              background: '#050811',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.68rem',
              overflow: 'auto',
              maxHeight: '180px',
            }}
          >
            {JSON.stringify(config, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
};
