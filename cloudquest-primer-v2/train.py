"""CloudQuest (The Primer v2) — Tekrarlanabilir Model Eğitimi, Eval Kapısı ve ONNX Paketleyici.

Kullanım (tek komut):
    python train.py

Ek seçenekler:
    python train.py --min-auc 0.99          # Eval kapısının eşik altında durduğunu test eder
    python train.py --push-hf kullanici/ad  # Eğitilen modeli Hugging Face Hub'a yükler ve commit URL'sini basar
"""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

import numpy as np
import onnxruntime as ort
import pandas as pd
import sklearn
from skl2onnx import to_onnx
from skl2onnx.common.data_types import FloatTensorType
from sklearn.dummy import DummyClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "data" / "oturumlar.csv"
MODEL_DIR = ROOT / "model"
PUBLIC_MODEL_DIR = ROOT / "public" / "model"

SEED = 13
TARGET_COL = "sokratik_mudahale_gerekli"
OPERATING_THRESHOLD = 0.55

# spec.md içinde eğitimden ÖNCE dondurulmuş altın standart kabul eşikleri:
DEFAULT_MIN_AUC = 0.75
DEFAULT_MIN_F1 = 0.70
MAX_ONNX_DIFF = 1e-4

FEATURE_META = [
    {"name": "sahne_no", "label": "Sahne No", "unit": "adim", "min": 1, "max": 8},
    {"name": "kullanici_seviyesi", "label": "Kullanıcı Seviyesi (1-3)", "unit": "seviye", "min": 1, "max": 3},
    {"name": "senaryo_zorlugu", "label": "Senaryo Zorluğu (1-3)", "unit": "zorluk", "min": 1, "max": 3},
    {"name": "ilk_etkilesim_sn", "label": "İlk Tepki Süresi (sn)", "unit": "sn", "min": 0.2, "max": 180.0},
    {"name": "karar_suresi_sn", "label": "Karar Süresi (sn)", "unit": "sn", "min": 0.2, "max": 300.0},
    {"name": "sik_degistirme_sayisi", "label": "Şık Değiştirme Sayısı", "unit": "adet", "min": 0, "max": 20},
    {"name": "ardisik_yanlis_dal", "label": "Ardışık Yanlış Dal Serisi", "unit": "adet", "min": 0, "max": 10},
    {"name": "onceki_ipucu_sayisi", "label": "Önceki İpucu Sayısı", "unit": "adet", "min": 0, "max": 20},
]
FEATURE_NAMES = [f["name"] for f in FEATURE_META]
REQUIRED_COLS = ["oturum_id", "kaynak", *FEATURE_NAMES, TARGET_COL]


def dogrula_veri(df: pd.DataFrame) -> pd.DataFrame:
    eksik_sutunlar = [c for c in REQUIRED_COLS if c not in df.columns]
    if eksik_sutunlar:
        sys.exit(f"✗ Şema hatası: data/oturumlar.csv içinde eksik sütunlar var: {eksik_sutunlar}")

    if len(df) < 30:
        sys.exit(
            f"✗ Yetersiz veri: {len(df)} satır bulundu (en az 30 karar satırı gerekli). "
            "Önce gerçek oturum toplayın veya 'python scripts/veri_uret.py' çalıştırın."
        )

    bos_sayisi = int(df[REQUIRED_COLS].isna().sum().sum())
    if bos_sayisi > 0:
        print(f"! Uyarı: {bos_sayisi} eksik hücre tespit edildi; eksik hedef/özellik satırları temizleniyor.")
        df = df.dropna(subset=REQUIRED_COLS).copy()

    gecersiz_kaynak = set(df["kaynak"].unique()) - {"gercek", "sentetik"}
    if gecersiz_kaynak:
        sys.exit(f"✗ Geçersiz 'kaynak' değerleri bulundu: {gecersiz_kaynak} (yalnız 'gercek' | 'sentetik' olmalı)")

    gecersiz_hedef = set(df[TARGET_COL].unique()) - {0, 1}
    if gecersiz_hedef:
        sys.exit(f"✗ Geçersiz hedef etiketleri bulundu: {gecersiz_hedef} (yalnız 0 | 1 olmalı)")

    # Saniye tutarlılığı kontrolü
    tutarsiz_sure = df[df["karar_suresi_sn"] < df["ilk_etkilesim_sn"]]
    if not tutarsiz_sure.empty:
        sys.exit(f"✗ Mantıksal doğrulama hatası: {len(tutarsiz_sure)} satırda karar_suresi_sn < ilk_etkilesim_sn.")

    return df


def onnx_aktar_ve_dogrula(model: Pipeline, X_te: pd.DataFrame, cikti_yolu: Path) -> float:
    """sklearn Pipeline -> ONNX (opset 17, zipmap=False) ve <= 1e-4 parite kontrolü."""
    onx = to_onnx(
        model,
        initial_types=[("input", FloatTensorType([None, X_te.shape[1]]))],
        options={id(model): {"zipmap": False}},
        target_opset=17,
    )
    onnx_bytes = onx.SerializeToString()

    oturum = ort.InferenceSession(onnx_bytes, providers=["CPUExecutionProvider"])
    x_f32 = X_te.to_numpy(dtype=np.float32)
    p_onnx = oturum.run(["probabilities"], {"input": x_f32})[0]
    p_sklearn = model.predict_proba(X_te)

    maks_fark = float(np.abs(p_onnx - p_sklearn).max())
    if maks_fark > MAX_ONNX_DIFF:
        sys.exit(f"✗ ONNX parite kapısı geçilemedi: maks mutlak fark {maks_fark:.2e} > {MAX_ONNX_DIFF:.0e}")

    cikti_yolu.write_bytes(onnx_bytes)
    return maks_fark


def uret_model_karti(config: dict, dilim_analizi: dict, aday_karsilastirma: dict) -> str:
    m = config["metrics"]
    d = config["data_summary"]
    g = config["eval_gates"]
    ornek_girdi = json.dumps({f["name"]: f["example"] for f in config["features"]}, ensure_ascii=False)
    katsayilar = "\n".join(
        f"| `{ad}` | `{deger:+.4f}` |" for ad, deger in config["learned_weights"].items()
    )

    return f"""---
library_name: onnx
tags:
- onnx
- sklearn
- tabular-classification
- adaptive-learning
- cloudquest
- the-primer-v2
pipeline_tag: tabular-classification
license: mit
---

# {config["title"]}

{config["description"]}

## 1. Model Özeti ve Mimari
- **Mimari:** `sklearn.pipeline.Pipeline(StandardScaler -> LogisticRegression(C=1.0, random_state={config["seed"]}))`
- **Taşınabilir Artefakt:** `model.onnx` (ONNX opset 17, `zipmap=False`, boyut ~1–2 KB)
- **Çalışma Eşiği (Operating Threshold):** `τ = {config["threshold"]}` (`P(sokratik_mudahale_gerekli=1) >= {config["threshold"]}`)
- **Eğitim Ortamı:** Python `{config["python_version"]}`, scikit-learn `{config["sklearn_version"]}`, sabit tohum `SEED={config["seed"]}`
- **ONNX ↔ scikit-learn Maksimum Sayısal Sapma:** `{config["onnx_max_diff"]:.2e}` (Kabul sınırı: `<= 1e-4`)

## 2. Kullanım Amacı (Intended Use)
- **Birincil Amaç:** CloudQuest bulut mimarisi kriz simülasyonlarında öğrencinin sahne içi etkileşim telemetrisinden (ilk tepki süresi, toplam düşünme süresi, şık değiştirme salınımı, seviye-zorluk farkı, ardışık yanlış dal serisi) kavramsal yanılgı veya kararsızlık yaşama olasılığını tahmin etmek.
- **Oyun İçi Etkisi:** Olasılık `{config["threshold"]}` eşiğini geçtiğinde arayüz **Sakin Triyaj Modu**na geçerek SLA süre baskısını kaldırır, ipucu XP cezasını sıfırlar ve karar onaylanmadan önce darboğaz metriğine işaret eden **Sokratik Ön-Müdahale** alt-sorusunu açar.

## 3. Eğitim Verisi ve KVKK Özeti
- **Kaynak Dosya:** `data/oturumlar.csv` (Şema: `data/SOZLUK.md`)
- **Toplam Karar Satırı:** `{d["total_rows"]}` (`%70` eğitim = `{d["train_rows"]}`, `%30` katmanlı hold-out test = `{d["test_rows"]}`)
- **Veri Kökeni (`kaynak`):** Gerçek oturum: `{d["real_sessions"]}` oturum (`{d["real_rows"]}` satır) · Sentetik oturum: `{d["synthetic_sessions"]}` oturum (`{d["synthetic_rows"]}` satır)
- **Sınıf Dağılımı:** Pozitif (`1 - sokratik_mudahale`): `{d["positive_rate"]:.1%}`
- **KVKK Güvencesi:** Veri setinde ad, e-posta, IP, cihaz parmak izi veya konum yer almaz; yalnızca rastgele oturum kimliği ve sahne içi süre/sayı sinyalleri bulunur.

## 4. Değerlendirme Metrikleri ve Kabul Kapısı (%30 Hold-out Test)

| Metrik | Hold-out Değer | `spec.md` Kabul Eşiği | Durum |
| :--- | :---: | :---: | :---: |
| **ROC-AUC** | `{m["auc"]:.4f}` | `>= {g["min_auc"]:.2f}` | ✅ Geçti |
| **F1 Skoru (`τ={config["threshold"]}`)** | `{m["f1"]:.4f}` | `>= {g["min_f1"]:.2f}` | ✅ Geçti |
| **Accuracy (Doğruluk)** | `{m["accuracy"]:.4f}` | Bilgi amaçlı | — |
| **Precision (Kesinlik)** | `{m["precision"]:.4f}` | Bilgi amaçlı | — |
| **Recall (Duyarlılık)** | `{m["recall"]:.4f}` | Bilgi amaçlı | — |

### Aday Model Karşılaştırması (Yalnız Eğitim Kümesi 5-Katlı Çapraz Doğrulama ROC-AUC)
- Çoğunluk Sınıfı Tabanı (`DummyClassifier`): `{aday_karsilastirma["dummy_cv_auc"]:.4f}`
- Küçük Karar Ağacı (`DecisionTreeClassifier(max_depth=3)`): `{aday_karsilastirma["tree_cv_auc"]:.4f}`
- **Seçilen Model (`StandardScaler + LogisticRegression`)**: `{aday_karsilastirma["lr_cv_auc"]:.4f}` (Daha iyi olasılık kalibrasyonu ve tekdüze yorumlanabilirlik nedeniyle seçildi.)

### Öğrenilen Standartlaştırılmış Lojistik Regresyon Ağırlıkları
| Özellik | Standart Katsayı |
| :--- | :---: |
{katsayilar}

## 5. Alt-Dilim Hata Analizi, Sınırlar ve Kullanılmaması Gereken Durumlar
1. **Doğrusal Olmayan "Çok Hızlı Dürtüsel Tıklama" Sınırı (Bilinen Zayıf Dilim):**
   - `ilk_etkilesim_sn < 3.0` sn olan dürtüsel tıklama alt diliminde hold-out doğruluk `{dilim_analizi["impulsive_accuracy"]:.4f}` iken, `ilk_etkilesim_sn >= 3.0` sn diliminde `{dilim_analizi["normal_accuracy"]:.4f}` düzeyindedir. Lojistik regresyon doğrusal bir karar sınırı kurduğundan, geçmiş hatası (`ardisik_yanlis_dal = 0`) olmayan bir öğrencinin metni hiç okumadan 1 saniyede şık işaretlemesini "hızlı ve kendinden emin uzman" sinyaliyle karıştırabilir.
2. **Sekme Değiştirme / Arka Plan Bekleme Gürültüsü:**
   - Oyuncu tarayıcı sekmesini açık bırakıp başka bir işle ilgilendiğinde `karar_suresi_sn` yapay biçimde büyüyebilir ve model yanlış pozitif (*False Positive*) üreterek Sokratik kartı gereksiz açabilir (pedagojik zararı düşüktür; yalnızca süre baskısını kaldırır).
3. **Kapsam Dışı / Kullanılmaması Gereken Durumlar (Out-of-Scope):**
   - Bu model **resmî sınav notlandırması, işe alım elemesi, kopya tespiti veya öğrenci yeterlilik sertifikasyonu için KESİNLİKLE KULLANILAMAZ**. Yalnızca düşük riskli oyun içi pedagojik iskele (*scaffolding*) uyarlaması içindir.

## 6. ONNX Çıkarım Sözleşmesi (Python & Web)
- **Girdi Tensörü:** `input` — `float32 [n, {len(config["features"])}]` (Sıra: `{", ".join(FEATURE_NAMES)}`)
- **Çıktı Tensörü:** `probabilities` — `float32 [n, 2]` (`probabilities[:, 1]` = `sokratik_mudahale` olasılığı)
- **Örnek Girdi:** `{ornek_girdi}`
"""


def hf_yukle(repo_arg: str) -> None:
    from huggingface_hub import HfApi

    api = HfApi()
    try:
        kullanici = api.whoami()["name"]
    except Exception:
        sys.exit("✗ Hugging Face oturumu açık değil. Önce: .venv\\Scripts\\hf auth login (write yetkili token)")

    repo_id = repo_arg if "/" in repo_arg else f"{kullanici}/{repo_arg}"
    api.create_repo(repo_id=repo_id, repo_type="model", private=False, exist_ok=True)
    commit_info = api.upload_folder(
        repo_id=repo_id,
        repo_type="model",
        folder_path=str(MODEL_DIR),
        commit_message="Release CloudQuest Primer v2 ONNX model + contract + model card",
    )
    commit_sha = commit_info.oid
    pinned_base = f"https://huggingface.co/{repo_id}/resolve/{commit_sha}/"
    pinned_url = f"{pinned_base}model.onnx"

    site_json_path = ROOT / "public" / "site.json"
    site_payload = {
        "model_version": "2.0.0",
        "hf_repo": repo_id,
        "hf_commit": commit_sha,
        "pinned_base_url": pinned_base,
        "fallback_base_url": "model/",
    }
    site_json_path.write_text(json.dumps(site_payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"✓ Hugging Face model reposu güncellendi: https://huggingface.co/{repo_id}")
    print(f"✓ public/site.json commit-pinned URL ile güncellendi: {commit_sha}")
    print(f"✓ Sabitlenmiş (commit-pinned) ONNX URL:\n  {pinned_url}")


def main() -> None:
    parser = argparse.ArgumentParser(description="CloudQuest v2 tekrarlanabilir eğitim ve eval kapısı")
    parser.add_argument("--min-auc", type=float, default=DEFAULT_MIN_AUC, help="Minimum hold-out ROC-AUC kabul eşiği")
    parser.add_argument("--min-f1", type=float, default=DEFAULT_MIN_F1, help="Minimum hold-out F1 kabul eşiği")
    parser.add_argument("--push-hf", type=str, default=None, help="Eğitim sonrası Hugging Face repo adı (ör. kullanici/cloudquest-socratic-onnx)")
    args = parser.parse_args()

    np.random.seed(SEED)

    if not DATA_PATH.exists():
        sys.exit(f"✗ Veri dosyası bulunamadı: {DATA_PATH}")

    ham_df = pd.read_csv(DATA_PATH)
    df = dogrula_veri(ham_df)

    # Strict Featurization Ordering (ml-best-practices):
    # Ölçekleme (StandardScaler) SADECE eğitim ayrımı üzerinde fit edilir; test ayrımına sızıntı olmaz.
    X = df[FEATURE_NAMES].astype(float)
    y = df[TARGET_COL].astype(int)

    X_tr, X_te, y_tr, y_te = train_test_split(
        X, y, test_size=0.30, stratify=y, random_state=SEED
    )

    # Aday modelleri yalnızca eğitim verisi üzerinde 5-katlı CV ile karşılaştır
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    dummy_auc = float(
        cross_val_score(DummyClassifier(strategy="prior"), X_tr, y_tr, cv=cv, scoring="roc_auc").mean()
    )
    tree_auc = float(
        cross_val_score(
            DecisionTreeClassifier(max_depth=3, min_samples_leaf=5, random_state=SEED),
            X_tr,
            y_tr,
            cv=cv,
            scoring="roc_auc",
        ).mean()
    )

    model = Pipeline(
        [
            ("scaler", StandardScaler()),
            ("lr", LogisticRegression(C=1.0, solver="lbfgs", max_iter=500, random_state=SEED)),
        ]
    )
    lr_cv_auc = float(cross_val_score(model, X_tr, y_tr, cv=cv, scoring="roc_auc").mean())

    # Seçilen modeli eğitim verisinde eğit ve %30 hold-out test kümesinde değerlendir
    model.fit(X_tr, y_tr)
    p_te = model.predict_proba(X_te)[:, 1]
    y_hat = (p_te >= OPERATING_THRESHOLD).astype(int)

    tn, fp, fn, tp = confusion_matrix(y_te, y_hat).ravel()
    metrikler = {
        "auc": round(float(roc_auc_score(y_te, p_te)), 4),
        "f1": round(float(f1_score(y_te, y_hat)), 4),
        "accuracy": round(float(accuracy_score(y_te, y_hat)), 4),
        "precision": round(float(precision_score(y_te, y_hat, zero_division=0)), 4),
        "recall": round(float(recall_score(y_te, y_hat, zero_division=0)), 4),
        "tn": int(tn),
        "fp": int(fp),
        "fn": int(fn),
        "tp": int(tp),
    }

    print(f"• Hold-out test metrikleri (seed={SEED}, n_test={len(X_te)}): {metrikler}")

    # EVAL KAPISI (Altın Standart Kabul Kontrolü — başarısızsa artefakt YAYINLANMAZ!)
    hatalar: list[str] = []
    if metrikler["auc"] < args.min_auc:
        hatalar.append(f"ROC-AUC ({metrikler['auc']:.4f}) < kabul eşiği ({args.min_auc:.4f})")
    if metrikler["f1"] < args.min_f1:
        hatalar.append(f"F1 ({metrikler['f1']:.4f}) < kabul eşiği ({args.min_f1:.4f})")

    if hatalar:
        print("✗ EVAL KAPISI GEÇİLEMEDİ — Model artefaktları yayınlanmadı!", file=sys.stderr)
        for h in hatalar:
            print(f"  - {h}", file=sys.stderr)
        sys.exit(1)

    # Geçici dizinde üretip ONNX paritesini doğruladıktan sonra model/ klasörüne yaz
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    onnx_yolu = MODEL_DIR / "model.onnx"
    maks_onnx_fark = onnx_aktar_ve_dogrula(model, X_te, onnx_yolu)

    # Alt-dilim hata analizi (Model Kartı dürüst sınır raporu için)
    hizli_mask = X_te["ilk_etkilesim_sn"] < 3.0
    dilim_analizi = {
        "impulsive_accuracy": round(
            float(accuracy_score(y_te[hizli_mask], y_hat[hizli_mask])) if hizli_mask.any() else metrikler["accuracy"],
            4,
        ),
        "normal_accuracy": round(
            float(accuracy_score(y_te[~hizli_mask], y_hat[~hizli_mask])) if (~hizli_mask).any() else metrikler["accuracy"],
            4,
        ),
    }

    aday_karsilastirma = {
        "dummy_cv_auc": round(dummy_auc, 4),
        "tree_cv_auc": round(tree_auc, 4),
        "lr_cv_auc": round(lr_cv_auc, 4),
    }

    gercek_df = df[df["kaynak"] == "gercek"]
    sentetik_df = df[df["kaynak"] == "sentetik"]
    veri_ozeti = {
        "total_rows": int(len(df)),
        "train_rows": int(len(X_tr)),
        "test_rows": int(len(X_te)),
        "real_rows": int(len(gercek_df)),
        "real_sessions": int(gercek_df["oturum_id"].nunique()),
        "synthetic_rows": int(len(sentetik_df)),
        "synthetic_sessions": int(sentetik_df["oturum_id"].nunique()),
        "positive_rate": round(float(y.mean()), 4),
    }

    lr_coefs = model.named_steps["lr"].coef_[0]
    ogrenilen_agirliklar = {
        ad: round(float(k), 4) for ad, k in zip(FEATURE_NAMES, lr_coefs)
    }

    ornek_satir = X_te.iloc[0]
    features_contract = [
        {
            **meta,
            "example": round(float(ornek_satir[meta["name"]]), 2),
        }
        for meta in FEATURE_META
    ]

    config = {
        "title": "CloudQuest Primer v2 — Sokratik Müdahale Riski Modeli",
        "description": (
            "Bulut mimarisi kriz senaryolarında sahne içi davranışsal telemetriden "
            "Sokratik ön-müdahale ve süre baskısı azaltma ihtiyacını tahmin eden küçük dikey model."
        ),
        "version": "2.0.0",
        "target": TARGET_COL,
        "threshold": OPERATING_THRESHOLD,
        "eval_gates": {
            "min_auc": args.min_auc,
            "min_f1": args.min_f1,
            "max_onnx_diff": MAX_ONNX_DIFF,
        },
        "class_labels": {
            "0": "mudahale_yok",
            "1": "sokratik_mudahale",
        },
        "classes": [str(c) for c in model.classes_],
        "features": features_contract,
        "learned_weights": ogrenilen_agirliklar,
        "metrics": metrikler,
        "candidate_cv": aday_karsilastirma,
        "slice_metrics": dilim_analizi,
        "data_summary": veri_ozeti,
        "onnx_max_diff": round(maks_onnx_fark, 8),
        "seed": SEED,
        "sklearn_version": sklearn.__version__,
        "python_version": f"{sys.version_info.major}.{sys.version_info.minor}",
    }

    (MODEL_DIR / "config.json").write_text(
        json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (MODEL_DIR / "README.md").write_text(
        uret_model_karti(config, dilim_analizi, aday_karsilastirma), encoding="utf-8"
    )

    # Web istemcisinin yerel geliştirme / CI (çevrimdışı) yedeği için public/model/ senkronizasyonu
    PUBLIC_MODEL_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copy2(MODEL_DIR / "model.onnx", PUBLIC_MODEL_DIR / "model.onnx")
    shutil.copy2(MODEL_DIR / "config.json", PUBLIC_MODEL_DIR / "config.json")

    print(f"✓ Eval kapısı geçildi (AUC={metrikler['auc']:.4f} >= {args.min_auc}, F1={metrikler['f1']:.4f} >= {args.min_f1})")
    print(f"✓ ONNX parite doğrulandı (maks fark={maks_onnx_fark:.2e} <= {MAX_ONNX_DIFF:.0e})")
    print(f"✓ Artefaktlar yazıldı → {MODEL_DIR.relative_to(ROOT)}/ (model.onnx, config.json, README.md)")

    if args.push_hf:
        hf_yukle(args.push_hf)


if __name__ == "__main__":
    main()
