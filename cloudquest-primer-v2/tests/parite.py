"""CloudQuest (The Primer v2) — Python ONNX Test Kahini (Oracle) ve Diferansiyel Parite Betiği.

Amaç:
  - `model/model.onnx` ve `model/config.json` sözleşmesini Python `onnxruntime` ile çalıştırır.
  - 5 referans girdi vektörü için beklenen olasılıkları (`oracle_probability`) `tests/parite.json`
    dosyasına yazar veya `--check` bayrağıyla mevcut `tests/parite.json` ile `< 1e-4` hata
    toleransı dahilinde birebir uyuştuğunu doğrular.

Kullanım:
  python tests/parite.py          # tests/parite.json üretir/günceller
  python tests/parite.py --check  # mevcut tests/parite.json ile pariteyi doğrular
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "model"
PARITE_JSON = ROOT / "tests" / "parite.json"
TOLERANCE = 1e-4

# spec.md içindeki Kabul Örneklerini ve sınır bölgelerini kapsayan 5 referans girdi:
REFERANS_SENARYOLAR = [
    {
        "id": "ornek_1_kararsiz_tikanma",
        "aciklama": "Kabul Örneği 1 — Beginner oyuncu Intermediate senaryoda kararsız kalır (Sokratik müdahale beklenir)",
        "inputs": {
            "sahne_no": 2,
            "kullanici_seviyesi": 1,
            "senaryo_zorlugu": 2,
            "ilk_etkilesim_sn": 12.4,
            "karar_suresi_sn": 34.0,
            "sik_degistirme_sayisi": 3,
            "ardisik_yanlis_dal": 1,
            "onceki_ipucu_sayisi": 1,
        },
    },
    {
        "id": "ornek_2_akista_uzman",
        "aciklama": "Kabul Örneği 2 — Advanced oyuncu Beginner senaryoda akışta ilerler (Müdahale olmamalı)",
        "inputs": {
            "sahne_no": 2,
            "kullanici_seviyesi": 3,
            "senaryo_zorlugu": 1,
            "ilk_etkilesim_sn": 6.2,
            "karar_suresi_sn": 10.5,
            "sik_degistirme_sayisi": 0,
            "ardisik_yanlis_dal": 0,
            "onceki_ipucu_sayisi": 0,
        },
    },
    {
        "id": "ornek_3_esik_sinir_bolgesi",
        "aciklama": "Sınır durumu (τ=0.55 çevresi) — Orta seviye oyuncu zor senaryoda 2 şık değişimiyle karar verir",
        "inputs": {
            "sahne_no": 2,
            "kullanici_seviyesi": 2,
            "senaryo_zorlugu": 3,
            "ilk_etkilesim_sn": 9.5,
            "karar_suresi_sn": 22.0,
            "sik_degistirme_sayisi": 2,
            "ardisik_yanlis_dal": 0,
            "onceki_ipucu_sayisi": 1,
        },
    },
    {
        "id": "ornek_4_yuksek_risk_seri_hata",
        "aciklama": "Uç durum — Üst üste 2 yanlış dal + Advanced senaryo + 4 şık değişimi",
        "inputs": {
            "sahne_no": 3,
            "kullanici_seviyesi": 1,
            "senaryo_zorlugu": 3,
            "ilk_etkilesim_sn": 15.0,
            "karar_suresi_sn": 42.5,
            "sik_degistirme_sayisi": 4,
            "ardisik_yanlis_dal": 2,
            "onceki_ipucu_sayisi": 2,
        },
    },
    {
        "id": "ornek_5_ilk_sahne_dengeli",
        "aciklama": "İlk sahne açılışı — Orta seviye oyuncu hızlı ve kararlı okuma ile ilk adımı geçer",
        "inputs": {
            "sahne_no": 1,
            "kullanici_seviyesi": 2,
            "senaryo_zorlugu": 1,
            "ilk_etkilesim_sn": 4.8,
            "karar_suresi_sn": 8.2,
            "sik_degistirme_sayisi": 0,
            "ardisik_yanlis_dal": 0,
            "onceki_ipucu_sayisi": 0,
        },
    },
]


def calistir_kahin() -> dict:
    config_path = MODEL_DIR / "config.json"
    onnx_path = MODEL_DIR / "model.onnx"
    if not config_path.exists() or not onnx_path.exists():
        sys.exit("✗ model/model.onnx veya model/config.json bulunamadı. Önce: python train.py")

    config = json.loads(config_path.read_text(encoding="utf-8"))
    feature_order = [f["name"] for f in config["features"]]
    threshold = float(config["threshold"])

    oturum = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])

    sonuclar = []
    for vaka in REFERANS_SENARYOLAR:
        x = np.array([[float(vaka["inputs"][ad]) for ad in feature_order]], dtype=np.float32)
        probs = oturum.run(["probabilities"], {"input": x})[0][0]
        p_mudahale = round(float(probs[1]), 6)
        sonuclar.append(
            {
                "id": vaka["id"],
                "description": vaka["aciklama"],
                "inputs": vaka["inputs"],
                "oracle_probability": p_mudahale,
                "expected_intervention": bool(p_mudahale >= threshold),
            }
        )

    return {
        "model_version": config.get("version", "2.0.0"),
        "threshold": threshold,
        "tolerance": TOLERANCE,
        "feature_order": feature_order,
        "cases": sonuclar,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Python ONNX referans kahini (Oracle)")
    parser.add_argument("--check", action="store_true", help="Mevcut tests/parite.json ile <= 1e-4 uyumu doğrular")
    args = parser.parse_args()

    guncel = calistir_kahin()

    if args.check:
        if not PARITE_JSON.exists():
            sys.exit(f"✗ {PARITE_JSON} bulunamadı.")
        kayitli = json.loads(PARITE_JSON.read_text(encoding="utf-8"))
        maks_fark = 0.0
        for g_vaka, k_vaka in zip(guncel["cases"], kayitli["cases"]):
            fark = abs(float(g_vaka["oracle_probability"]) - float(k_vaka["oracle_probability"]))
            maks_fark = max(maks_fark, fark)
            if fark >= TOLERANCE:
                sys.exit(
                    f"✗ Parite hatası ({g_vaka['id']}): Python={g_vaka['oracle_probability']} "
                    f"vs Kayıtlı={k_vaka['oracle_probability']} (fark={fark:.2e} >= {TOLERANCE:.0e})"
                )
        print(f"✓ Python Kahini parite doğrulaması başarılı (5/5 vaka, maks fark={maks_fark:.2e} < 1e-4)")
        return

    PARITE_JSON.parent.mkdir(parents=True, exist_ok=True)
    PARITE_JSON.write_text(json.dumps(guncel, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"✓ {PARITE_JSON.relative_to(ROOT)} üretildi (5 referans girdi, tolerans={TOLERANCE:.0e}):")
    for c in guncel["cases"]:
        etiket = "MÜDAHALE (1)" if c["expected_intervention"] else "AKIŞTA (0)"
        print(f"  - {c['id']}: p={c['oracle_probability']:.6f} → {etiket}")


if __name__ == "__main__":
    main()
