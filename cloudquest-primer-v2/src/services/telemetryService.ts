import { Difficulty, SkillLevel, TelemetryRow, TelemetrySessionState } from '../types';

const TELEMETRY_KEYS = {
  ROWS: 'cloudquest_telemetry_rows_v2',
  SESSION: 'cloudquest_telemetry_session_v2',
};

export const CSV_HEADERS: Array<keyof TelemetryRow> = [
  'oturum_id',
  'kaynak',
  'sahne_no',
  'kullanici_seviyesi',
  'senaryo_zorlugu',
  'ilk_etkilesim_sn',
  'karar_suresi_sn',
  'sik_degistirme_sayisi',
  'ardisik_yanlis_dal',
  'onceki_ipucu_sayisi',
  'sokratik_mudahale_gerekli',
];

export const TARGET_REAL_SESSIONS = 15;

export class TelemetryService {
  /**
   * KVKK uyumlu, geri döndürülemez rastgele oturum kimliği üretir (ör. ses_8f4a21c9).
   * Ad, e-posta, cihaz kimliği veya IP gibi hiçbir kişisel veri kullanılmaz.
   */
  static generateAnonymousSessionId(): string {
    try {
      const bytes = new Uint8Array(4);
      crypto.getRandomValues(bytes);
      const hex = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `ses_${hex}`;
    } catch {
      const fallback = Math.floor(Math.random() * 0xffffffff)
        .toString(16)
        .padStart(8, '0');
      return `ses_${fallback}`;
    }
  }

  static levelToNumeric(level: SkillLevel | Difficulty | undefined): 1 | 2 | 3 {
    if (level === 'Advanced') return 3;
    if (level === 'Intermediate') return 2;
    return 1;
  }

  static getSessionState(): TelemetrySessionState {
    try {
      const raw = localStorage.getItem(TELEMETRY_KEYS.SESSION);
      if (raw) {
        const parsed = JSON.parse(raw) as TelemetrySessionState;
        if (parsed && typeof parsed.oturum_id === 'string' && parsed.oturum_id.startsWith('ses_')) {
          return parsed;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    const fresh: TelemetrySessionState = {
      oturum_id: this.generateAnonymousSessionId(),
      sahne_no: 1,
      ardisik_yanlis_dal: 0,
      onceki_ipucu_sayisi: 0,
      autoRotatePerScenario: true,
      rotateOnNextLaunch: false,
    };
    this.saveSessionState(fresh);
    return fresh;
  }

  static saveSessionState(state: TelemetrySessionState): void {
    try {
      localStorage.setItem(TELEMETRY_KEYS.SESSION, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save telemetry session state:', e);
    }
  }

  static startNewSession(preserveAutoRotate = true): TelemetrySessionState {
    const prev = this.getSessionState();
    const next: TelemetrySessionState = {
      oturum_id: this.generateAnonymousSessionId(),
      sahne_no: 1,
      ardisik_yanlis_dal: 0,
      onceki_ipucu_sayisi: 0,
      autoRotatePerScenario: preserveAutoRotate ? prev.autoRotatePerScenario : true,
      rotateOnNextLaunch: false,
    };
    this.saveSessionState(next);
    return next;
  }

  static setAutoRotatePerScenario(enabled: boolean): TelemetrySessionState {
    const state = this.getSessionState();
    const updated: TelemetrySessionState = {
      ...state,
      autoRotatePerScenario: enabled,
      rotateOnNextLaunch: enabled ? state.rotateOnNextLaunch : false,
    };
    this.saveSessionState(updated);
    return updated;
  }

  /**
   * Senaryo başlatılırken çağrılır. Bir önceki senaryo tamamlandığında otomatik
   * oturum döndürme açıksa yeni anonim oturum_id üretir.
   */
  static prepareForScenarioLaunch(): TelemetrySessionState {
    const state = this.getSessionState();
    if (state.rotateOnNextLaunch) {
      return this.startNewSession(true);
    }
    return state;
  }

  /**
   * Senaryo tamamlandığında çağrılır. autoRotatePerScenario aktifse bir sonraki
   * senaryo açılışında yeni oturum_id üretilmesini işaretler.
   */
  static markScenarioCompleted(): TelemetrySessionState {
    const state = this.getSessionState();
    if (state.autoRotatePerScenario) {
      const updated: TelemetrySessionState = {
        ...state,
        rotateOnNextLaunch: true,
      };
      this.saveSessionState(updated);
      return updated;
    }
    return state;
  }

  static getRows(): TelemetryRow[] {
    try {
      const raw = localStorage.getItem(TELEMETRY_KEYS.ROWS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as TelemetryRow[]) : [];
    } catch {
      return [];
    }
  }

  static saveRows(rows: TelemetryRow[]): void {
    try {
      localStorage.setItem(TELEMETRY_KEYS.ROWS, JSON.stringify(rows));
    } catch (e) {
      console.error('Failed to save telemetry rows:', e);
    }
  }

  /**
   * Tek bir sahne kararını kaydeder ve oturum içi sayaçları bir sonraki sahne için günceller.
   */
  static recordStepDecision(params: {
    userSkillLevel: SkillLevel;
    scenarioDifficulty: Difficulty;
    firstInteractionSec: number;
    decisionDurationSec: number;
    optionSwitchCount: number;
    isOptimalDecision: boolean;
    isSocraticCorrect: boolean;
    hintsUsedInStep: number;
  }): { row: TelemetryRow; updatedSession: TelemetrySessionState } {
    const session = this.getSessionState();
    const cleanFirst = Math.max(0.2, Math.min(180, Number(params.firstInteractionSec.toFixed(2))));
    const cleanDecision = Math.max(
      cleanFirst,
      Math.min(300, Number(params.decisionDurationSec.toFixed(2)))
    );

    const interventionNeeded: 0 | 1 =
      !params.isOptimalDecision || !params.isSocraticCorrect || params.hintsUsedInStep > 0
        ? 1
        : 0;

    const row: TelemetryRow = {
      oturum_id: session.oturum_id,
      kaynak: 'gercek',
      sahne_no: session.sahne_no,
      kullanici_seviyesi: this.levelToNumeric(params.userSkillLevel),
      senaryo_zorlugu: this.levelToNumeric(params.scenarioDifficulty),
      ilk_etkilesim_sn: cleanFirst,
      karar_suresi_sn: cleanDecision,
      sik_degistirme_sayisi: Math.max(0, Math.min(20, Math.round(params.optionSwitchCount))),
      ardisik_yanlis_dal: session.ardisik_yanlis_dal,
      onceki_ipucu_sayisi: session.onceki_ipucu_sayisi,
      sokratik_mudahale_gerekli: interventionNeeded,
    };

    const existing = this.getRows();
    existing.push(row);
    this.saveRows(existing);

    const updatedSession: TelemetrySessionState = {
      ...session,
      sahne_no: session.sahne_no + 1,
      ardisik_yanlis_dal: params.isOptimalDecision ? 0 : session.ardisik_yanlis_dal + 1,
      onceki_ipucu_sayisi: session.onceki_ipucu_sayisi + params.hintsUsedInStep,
      rotateOnNextLaunch: false,
    };
    this.saveSessionState(updatedSession);

    return { row, updatedSession };
  }

  static getStats(rows: TelemetryRow[] = this.getRows()): {
    totalRows: number;
    realRows: number;
    uniqueRealSessions: number;
    positiveLabelCount: number;
    negativeLabelCount: number;
  } {
    const realRows = rows.filter((r) => r.kaynak === 'gercek');
    const uniqueSessions = new Set(realRows.map((r) => r.oturum_id));
    const positiveLabelCount = rows.filter((r) => r.sokratik_mudahale_gerekli === 1).length;
    return {
      totalRows: rows.length,
      realRows: realRows.length,
      uniqueRealSessions: uniqueSessions.size,
      positiveLabelCount,
      negativeLabelCount: rows.length - positiveLabelCount,
    };
  }

  static toCsv(rows: TelemetryRow[] = this.getRows()): string {
    const headerLine = CSV_HEADERS.join(',');
    const lines = rows.map((r) =>
      [
        r.oturum_id,
        r.kaynak,
        r.sahne_no,
        r.kullanici_seviyesi,
        r.senaryo_zorlugu,
        r.ilk_etkilesim_sn.toFixed(2),
        r.karar_suresi_sn.toFixed(2),
        r.sik_degistirme_sayisi,
        r.ardisik_yanlis_dal,
        r.onceki_ipucu_sayisi,
        r.sokratik_mudahale_gerekli,
      ].join(',')
    );
    return [headerLine, ...lines].join('\n') + '\n';
  }

  static downloadCsv(filename = 'oturumlar.csv'): void {
    const csvContent = this.toCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Farklı cihazlarda oynayan arkadaşlardan gelen CSV metnini doğrular ve mevcut satırlarla birleştirir.
   */
  static mergeCsvText(csvText: string): { added: number; skipped: number; error?: string } {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      return { added: 0, skipped: 0, error: 'CSV metni boş.' };
    }

    const startIdx = lines[0].startsWith('oturum_id,') ? 1 : 0;
    const current = this.getRows();
    const seenKeys = new Set(current.map((r) => `${r.oturum_id}#${r.sahne_no}`));

    let added = 0;
    let skipped = 0;

    for (let i = startIdx; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim());
      if (parts.length !== CSV_HEADERS.length) {
        return {
          added,
          skipped,
          error: `Satır ${i + 1}: 11 sütun bekleniyordu, ${parts.length} sütun bulundu.`,
        };
      }

      const [
        oturum_id,
        kaynakRaw,
        sahneRaw,
        seviyeRaw,
        zorlukRaw,
        ilkSnRaw,
        kararSnRaw,
        degisimRaw,
        yanlisRaw,
        ipucuRaw,
        hedefRaw,
      ] = parts;

      if (!oturum_id || (kaynakRaw !== 'gercek' && kaynakRaw !== 'sentetik')) {
        return { added, skipped, error: `Satır ${i + 1}: geçersiz oturum_id veya kaynak değeri.` };
      }

      const sahne_no = Number(sahneRaw);
      const kullanici_seviyesi = Number(seviyeRaw) as 1 | 2 | 3;
      const senaryo_zorlugu = Number(zorlukRaw) as 1 | 2 | 3;
      const ilk_etkilesim_sn = Number(ilkSnRaw);
      const karar_suresi_sn = Number(kararSnRaw);
      const sik_degistirme_sayisi = Number(degisimRaw);
      const ardisik_yanlis_dal = Number(yanlisRaw);
      const onceki_ipucu_sayisi = Number(ipucuRaw);
      const sokratik_mudahale_gerekli = Number(hedefRaw) as 0 | 1;

      if (
        !Number.isFinite(sahne_no) ||
        ![1, 2, 3].includes(kullanici_seviyesi) ||
        ![1, 2, 3].includes(senaryo_zorlugu) ||
        !Number.isFinite(ilk_etkilesim_sn) ||
        !Number.isFinite(karar_suresi_sn) ||
        !Number.isFinite(sik_degistirme_sayisi) ||
        !Number.isFinite(ardisik_yanlis_dal) ||
        !Number.isFinite(onceki_ipucu_sayisi) ||
        ![0, 1].includes(sokratik_mudahale_gerekli)
      ) {
        return { added, skipped, error: `Satır ${i + 1}: sayısal aralık doğrulaması başarısız.` };
      }

      const dedupKey = `${oturum_id}#${sahne_no}`;
      if (seenKeys.has(dedupKey)) {
        skipped += 1;
        continue;
      }

      seenKeys.add(dedupKey);
      current.push({
        oturum_id,
        kaynak: kaynakRaw,
        sahne_no,
        kullanici_seviyesi,
        senaryo_zorlugu,
        ilk_etkilesim_sn,
        karar_suresi_sn,
        sik_degistirme_sayisi,
        ardisik_yanlis_dal,
        onceki_ipucu_sayisi,
        sokratik_mudahale_gerekli,
      });
      added += 1;
    }

    this.saveRows(current);
    return { added, skipped };
  }

  static clearTelemetryRows(): void {
    localStorage.removeItem(TELEMETRY_KEYS.ROWS);
    this.startNewSession(true);
  }
}

