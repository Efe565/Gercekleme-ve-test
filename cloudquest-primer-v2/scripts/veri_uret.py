"""CloudQuest (The Primer v2) — Sabit Tohumlu Sentetik Oturum Verisi Üreticisi.

Amaç:
  - Gerçek katılımcı oturumlarıyla (`kaynak = 'gercek'`) aynı 11 sütunlu şemada,
    tekrarlanabilir (`SEED = 13`) sentetik karar satırları (`kaynak = 'sentetik'`) üretir.
  - Eğer `data/oturumlar.csv` içinde halihazırda `kaynak == 'gercek'` olan satırlar varsa
    onları KORUR ve sentetik satırları yanına ekler.

Üretici Kuralı (README.md ve SOZLUK.md ile birebir uyumlu):
  - Tohum: SEED = 13 (numpy.random.default_rng(13))
  - 60 sentetik oturum (`syn_0001` .. `syn_0060`), her oturumda 3 karar sahnesi (toplam 180 satır).
  - Üç davranışsal arketip simüle edilir:
      1) Analiz Felci / Kararsız Öğrenci (uzun düşünme süresi + çoklu şık değiştirme)
      2) Dürtüsel / Ezberci Tıklayan Öğrenci (< 3 sn ilk tepki + okumadan işaretleme)
      3) Akışta (Flow) Kararlı Mühendis (dengeli okuma + 0-1 şık değişimi)
  - Etiket (`sokratik_mudahale_gerekli` in {0, 1}), zorluk farkı, şık değiştirme sayısı,
    karar süresi, ardışık yanlış dal serisi ve doğal insan varyansını temsil eden lojistik
    olasılık modelinden (`Bernoulli(sigmoid(z))`) örneklenir; böylece yapay %100 ayrılabilirlik
    yerine gerçekçi örtüşme (overlap) korunur.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
import pandas as pd

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")

SEED = 13
ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "oturumlar.csv"

COLUMNS = [
    "oturum_id",
    "kaynak",
    "sahne_no",
    "kullanici_seviyesi",
    "senaryo_zorlugu",
    "ilk_etkilesim_sn",
    "karar_suresi_sn",
    "sik_degistirme_sayisi",
    "ardisik_yanlis_dal",
    "onceki_ipucu_sayisi",
    "sokratik_mudahale_gerekli",
]


def sigmoid(z: float) -> float:
    return float(1.0 / (1.0 + np.exp(-z)))


def uret_sentetik_oturumlar(oturum_sayisi: int = 60, seed: int = SEED) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    satirlar: list[dict] = []

    for i in range(1, oturum_sayisi + 1):
        oturum_id = f"syn_{i:04d}"
        kullanici_seviyesi = int(rng.choice([1, 2, 3], p=[0.40, 0.38, 0.22]))
        sahne_adedi = int(rng.choice([2, 3, 4], p=[0.25, 0.50, 0.25]))

        ardisik_yanlis = 0
        onceki_ipucu = 0

        for sahne_no in range(1, sahne_adedi + 1):
            senaryo_zorlugu = int(rng.choice([1, 2, 3], p=[0.35, 0.40, 0.25]))
            zorluk_farki = senaryo_zorlugu - kullanici_seviyesi

            # Davranışsal arketip olasılıkları seviye ve zorluk farkına göre kayar
            if zorluk_farki >= 1 or ardisik_yanlis >= 1:
                arketip = rng.choice(["kararsiz", "durtusel", "akista"], p=[0.52, 0.23, 0.25])
            elif kullanici_seviyesi == 3 and zorluk_farki <= 0:
                arketip = rng.choice(["kararsiz", "durtusel", "akista"], p=[0.12, 0.10, 0.78])
            else:
                arketip = rng.choice(["kararsiz", "durtusel", "akista"], p=[0.30, 0.18, 0.52])

            if arketip == "kararsiz":
                ilk_sn = float(rng.uniform(8.5, 22.0))
                degisim = int(rng.poisson(2.3 + 0.5 * max(0, zorluk_farki)))
                ek_dusunme = float(rng.uniform(12.0, 28.0) + 3.2 * degisim)
            elif arketip == "durtusel":
                ilk_sn = float(rng.uniform(0.7, 2.9))
                degisim = int(rng.binomial(1, 0.20))
                ek_dusunme = float(rng.uniform(0.8, 3.8))
            else:
                ilk_sn = float(rng.uniform(4.2, 10.5))
                degisim = int(rng.binomial(2, 0.14))
                ek_dusunme = float(rng.uniform(3.8, 9.5) + 1.8 * degisim)

            degisim = int(np.clip(degisim, 0, 12))
            ilk_sn = round(float(np.clip(ilk_sn, 0.5, 60.0)), 2)
            karar_sn = round(float(np.clip(ilk_sn + ek_dusunme, ilk_sn + 0.4, 120.0)), 2)

            # Gizli (latent) kavramsal yanılgı / müdahale ihtiyacı log-odds skoru
            # Not: Çok hızlı dürtüsel tıklama (< 2.8 sn) doğrusal olmayan bir risk ekler;
            # bu da doğrusal model için model kartında dürüstçe raporlanacak gerçekçi bir sınır oluşturur.
            durtusel_ceza = 1.15 if ilk_sn < 2.8 else 0.0
            z = (
                -1.85
                + 0.85 * zorluk_farki
                + 0.78 * degisim
                + 0.055 * (karar_sn - 14.0)
                + 0.82 * ardisik_yanlis
                + 0.35 * onceki_ipucu
                + 0.12 * (sahne_no - 1)
                + durtusel_ceza
                + float(rng.normal(0.0, 0.55))
            )
            olasilik = sigmoid(z)
            mudahale_gerekli = int(rng.random() < olasilik)

            satirlar.append(
                {
                    "oturum_id": oturum_id,
                    "kaynak": "sentetik",
                    "sahne_no": sahne_no,
                    "kullanici_seviyesi": kullanici_seviyesi,
                    "senaryo_zorlugu": senaryo_zorlugu,
                    "ilk_etkilesim_sn": ilk_sn,
                    "karar_suresi_sn": karar_sn,
                    "sik_degistirme_sayisi": degisim,
                    "ardisik_yanlis_dal": ardisik_yanlis,
                    "onceki_ipucu_sayisi": onceki_ipucu,
                    "sokratik_mudahale_gerekli": mudahale_gerekli,
                }
            )

            # Sonraki sahne için oturum içi geçmiş güncellemesi (veri sızıntısız ardışık yapı)
            if mudahale_gerekli == 1:
                if rng.random() < 0.65:
                    ardisik_yanlis += 1
                if rng.random() < 0.45:
                    onceki_ipucu += 1
            else:
                ardisik_yanlis = 0

    return pd.DataFrame(satirlar, columns=COLUMNS)


def main() -> None:
    parser = argparse.ArgumentParser(description="Sabit tohumlu sentetik oturum verisi üretir.")
    parser.add_argument("--oturum-sayisi", type=int, default=60, help="Üretilecek sentetik oturum adedi")
    parser.add_argument("--seed", type=int, default=SEED, help="Rastgelelik tohumu (varsayılan: 13)")
    args = parser.parse_args()

    sentetik_df = uret_sentetik_oturumlar(oturum_sayisi=args.oturum_sayisi, seed=args.seed)

    # Mevcut gerçek oturum satırları varsa koru
    gercek_df = pd.DataFrame(columns=COLUMNS)
    if DATA_PATH.exists():
        mevcut = pd.read_csv(DATA_PATH)
        if not mevcut.empty and "kaynak" in mevcut.columns:
            gercek_df = mevcut[mevcut["kaynak"] == "gercek"].copy()

    birlesik = pd.concat([gercek_df, sentetik_df], ignore_index=True) if not gercek_df.empty else sentetik_df
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    birlesik.to_csv(DATA_PATH, index=False, float_format="%.2f")

    gercek_oturum = int(gercek_df["oturum_id"].nunique()) if not gercek_df.empty else 0
    sentetik_oturum = int(sentetik_df["oturum_id"].nunique())
    pozitif_oran = float(birlesik["sokratik_mudahale_gerekli"].mean())
    print(
        f"✓ {DATA_PATH.relative_to(ROOT)} güncellendi: toplam {len(birlesik)} satır "
        f"(gerçek oturum: {gercek_oturum}, sentetik oturum: {sentetik_oturum}, "
        f"pozitif sınıf oranı: {pozitif_oran:.1%}, seed={args.seed})"
    )


if __name__ == "__main__":
    main()
