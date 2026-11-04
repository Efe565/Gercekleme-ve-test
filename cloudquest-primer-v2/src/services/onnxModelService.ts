import * as ort from 'onnxruntime-web/wasm';
import { ModelConfigContract } from '../types';

// GitHub Pages COOP/COEP başlığı sunmadığından tek iş parçacıklı WASM deterministik ve hatasız çalışır.
ort.env.wasm.numThreads = 1;

export interface InferenceInputs {
  sahne_no: number;
  kullanici_seviyesi: number;
  senaryo_zorlugu: number;
  ilk_etkilesim_sn: number;
  karar_suresi_sn: number;
  sik_degistirme_sayisi: number;
  ardisik_yanlis_dal: number;
  onceki_ipucu_sayisi: number;
}

export interface InferenceResult {
  probability: number;
  interventionRequired: boolean;
  threshold: number;
  latencyMs: number;
  sourceUrl: string;
  sourceMode: 'hf-pinned' | 'local-artifact';
  shadowRuleDisagreed: boolean;
}

interface SiteModelPointer {
  model_version: string;
  hf_repo: string;
  hf_commit: string;
  pinned_base_url: string;
  fallback_base_url: string;
}

const COMMIT_SHA_REGEX = /^[0-9a-f]{7,40}$/i;

export class OnnxModelService {
  private static session: ort.InferenceSession | null = null;
  private static config: ModelConfigContract | null = null;
  private static activeSourceUrl = '';
  private static activeSourceMode: 'hf-pinned' | 'local-artifact' = 'local-artifact';
  private static initPromise: Promise<void> | null = null;

  static async ensureInitialized(): Promise<{
    config: ModelConfigContract;
    sourceUrl: string;
    sourceMode: 'hf-pinned' | 'local-artifact';
  }> {
    if (this.session && this.config) {
      return {
        config: this.config,
        sourceUrl: this.activeSourceUrl,
        sourceMode: this.activeSourceMode,
      };
    }

    if (!this.initPromise) {
      this.initPromise = this.loadModelInternal();
    }

    await this.initPromise;

    if (!this.session || !this.config) {
      throw new Error('ONNX model oturumu başlatılamadı.');
    }

    return {
      config: this.config,
      sourceUrl: this.activeSourceUrl,
      sourceMode: this.activeSourceMode,
    };
  }

  private static async loadModelInternal(): Promise<void> {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const params = new URLSearchParams(window.location.search);
    const forceLocal = params.get('local_model') === '1';
    const overrideBase = params.get('model_base');

    let pointer: SiteModelPointer = {
      model_version: '2.0.0',
      hf_repo: 'efe565/cloudquest-socratic-onnx',
      hf_commit: 'LOCAL_PINNED_PENDING',
      pinned_base_url: '',
      fallback_base_url: 'model/',
    };

    try {
      const resp = await fetch(`${baseUrl}site.json`, { cache: 'no-store' });
      if (resp.ok) {
        pointer = (await resp.json()) as SiteModelPointer;
      }
    } catch {
      // use default fallback pointer
    }

    const candidates: Array<{ base: string; mode: 'hf-pinned' | 'local-artifact' }> = [];

    if (overrideBase) {
      const normalized = overrideBase.endsWith('/') ? overrideBase : `${overrideBase}/`;
      candidates.push({ base: normalized, mode: 'hf-pinned' });
    } else if (!forceLocal && COMMIT_SHA_REGEX.test(pointer.hf_commit)) {
      const hfBase = `https://huggingface.co/${pointer.hf_repo}/resolve/${pointer.hf_commit}/`;
      candidates.push({ base: hfBase, mode: 'hf-pinned' });
    }

    const localFallback = `${baseUrl}${pointer.fallback_base_url || 'model/'}`;
    candidates.push({ base: localFallback, mode: 'local-artifact' });

    let lastError: unknown = null;

    for (const candidate of candidates) {
      try {
        const cfgResp = await fetch(`${candidate.base}config.json`, { cache: 'no-store' });
        if (!cfgResp.ok) {
          throw new Error(`HTTP ${cfgResp.status} (${candidate.base}config.json)`);
        }
        const cfg = (await cfgResp.json()) as ModelConfigContract;
        const modelResp = await fetch(`${candidate.base}model.onnx`);
        if (!modelResp.ok) {
          throw new Error(`HTTP ${modelResp.status} (${candidate.base}model.onnx)`);
        }
        const modelBuffer = await modelResp.arrayBuffer();
        const session = await ort.InferenceSession.create(modelBuffer, {
          executionProviders: ['wasm'],
        });

        this.config = cfg;
        this.session = session;
        this.activeSourceUrl = `${candidate.base}model.onnx`;
        this.activeSourceMode = candidate.mode;
        return;
      } catch (err) {
        lastError = err;
      }
    }

    this.initPromise = null;
    throw lastError instanceof Error ? lastError : new Error('ONNX model yüklenemedi');
  }

  static getConfig(): ModelConfigContract | null {
    return this.config;
  }

  static async predict(inputs: InferenceInputs, v1ManualHintsUsed = 0): Promise<InferenceResult> {
    await this.ensureInitialized();
    const cfg = this.config!;
    const sess = this.session!;

    const ordered = cfg.features.map((f) => Number(inputs[f.name]));
    const tensor = new ort.Tensor('float32', Float32Array.from(ordered), [1, ordered.length]);

    const t0 = performance.now();
    const outputs = await sess.run({ input: tensor });
    const latencyMs = Number((performance.now() - t0).toFixed(2));

    const probData = outputs.probabilities.data as Float32Array;
    const posIdx = cfg.classes.indexOf('1') >= 0 ? cfg.classes.indexOf('1') : 1;
    const probability = Number(probData[posIdx]);
    const threshold = Number(cfg.threshold ?? 0.55);
    const interventionRequired = probability >= threshold;

    // Gölge Dağıtım (Shadow Deployment) kıyas sinyali: v1 sabit kuralı vs v2 dikey model kararı
    const v1StaticRuleWouldAssist = v1ManualHintsUsed > 0;
    const shadowRuleDisagreed = interventionRequired !== v1StaticRuleWouldAssist;

    return {
      probability,
      interventionRequired,
      threshold,
      latencyMs,
      sourceUrl: this.activeSourceUrl,
      sourceMode: this.activeSourceMode,
      shadowRuleDisagreed,
    };
  }
}
