---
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

# CloudQuest Primer v2 — Sokratik Müdahale Riski Modeli

Bulut mimarisi kriz senaryolarında sahne içi davranışsal telemetriden Sokratik ön-müdahale ve süre baskısı azaltma ihtiyacını tahmin eden küçük dikey model.

## 1. Model Özeti ve Mimari
- **Mimari:** `sklearn.pipeline.Pipeline(StandardScaler -> LogisticRegression(C=1.0, random_state=13))`
- **Taşınabilir Artefakt:** `model.onnx` (ONNX opset 17, `zipmap=False`, boyut ~1–2 KB)
- **Çalışma Eşiği (Operating Threshold):** `τ = 0.55` (`P(sokratik_mudahale_gerekli=1) >= 0.55`)
- **Eğitim Ortamı:** Python `3.12`, scikit-learn `1.9.1`, sabit tohum `SEED=13`
- **ONNX ↔ scikit-learn Maksimum Sayısal Sapma:** `7.00e-08` (Kabul sınırı: `<= 1e-4`)

## 2. Kullanım Amacı (Intended Use)
- **Birincil Amaç:** CloudQuest bulut mimarisi kriz simülasyonlarında öğrencinin sahne içi etkileşim telemetrisinden (ilk tepki süresi, toplam düşünme süresi, şık değiştirme salınımı, seviye-zorluk farkı, ardışık yanlış dal serisi) kavramsal yanılgı veya kararsızlık yaşama olasılığını tahmin etmek.
- **Oyun İçi Etkisi:** Olasılık `0.55` eşiğini geçtiğinde arayüz **Sakin Triyaj Modu**na geçerek SLA süre baskısını kaldırır, ipucu XP cezasını sıfırlar ve karar onaylanmadan önce darboğaz metriğine işaret eden **Sokratik Ön-Müdahale** alt-sorusunu açar.

## 3. Eğitim Verisi ve KVKK Özeti
- **Kaynak Dosya:** `data/oturumlar.csv` (Şema: `data/SOZLUK.md`)
- **Toplam Karar Satırı:** `176` (`%70` eğitim = `123`, `%30` katmanlı hold-out test = `53`)
- **Veri Kökeni (`kaynak`):** Gerçek oturum: `0` oturum (`0` satır) · Sentetik oturum: `60` oturum (`176` satır)
- **Sınıf Dağılımı:** Pozitif (`1 - sokratik_mudahale`): `47.7%`
- **KVKK Güvencesi:** Veri setinde ad, e-posta, IP, cihaz parmak izi veya konum yer almaz; yalnızca rastgele oturum kimliği ve sahne içi süre/sayı sinyalleri bulunur.

## 4. Değerlendirme Metrikleri ve Kabul Kapısı (%30 Hold-out Test)

| Metrik | Hold-out Değer | `spec.md` Kabul Eşiği | Durum |
| :--- | :---: | :---: | :---: |
| **ROC-AUC** | `0.8457` | `>= 0.75` | ✅ Geçti |
| **F1 Skoru (`τ=0.55`)** | `0.8085` | `>= 0.70` | ✅ Geçti |
| **Accuracy (Doğruluk)** | `0.8302` | Bilgi amaçlı | — |
| **Precision (Kesinlik)** | `0.8636` | Bilgi amaçlı | — |
| **Recall (Duyarlılık)** | `0.7600` | Bilgi amaçlı | — |

### Aday Model Karşılaştırması (Yalnız Eğitim Kümesi 5-Katlı Çapraz Doğrulama ROC-AUC)
- Çoğunluk Sınıfı Tabanı (`DummyClassifier`): `0.5000`
- Küçük Karar Ağacı (`DecisionTreeClassifier(max_depth=3)`): `0.8161`
- **Seçilen Model (`StandardScaler + LogisticRegression`)**: `0.8862` (Daha iyi olasılık kalibrasyonu ve tekdüze yorumlanabilirlik nedeniyle seçildi.)

### Öğrenilen Standartlaştırılmış Lojistik Regresyon Ağırlıkları
| Özellik | Standart Katsayı |
| :--- | :---: |
| `sahne_no` | `+0.5106` |
| `kullanici_seviyesi` | `-0.7817` |
| `senaryo_zorlugu` | `+0.4102` |
| `ilk_etkilesim_sn` | `+0.1429` |
| `karar_suresi_sn` | `+0.1877` |
| `sik_degistirme_sayisi` | `+1.1488` |
| `ardisik_yanlis_dal` | `+0.6451` |
| `onceki_ipucu_sayisi` | `-0.5247` |

## 5. Alt-Dilim Hata Analizi, Sınırlar ve Kullanılmaması Gereken Durumlar
1. **Doğrusal Olmayan "Çok Hızlı Dürtüsel Tıklama" Sınırı (Bilinen Zayıf Dilim):**
   - `ilk_etkilesim_sn < 3.0` sn olan dürtüsel tıklama alt diliminde hold-out doğruluk `0.9000` iken, `ilk_etkilesim_sn >= 3.0` sn diliminde `0.8140` düzeyindedir. Lojistik regresyon doğrusal bir karar sınırı kurduğundan, geçmiş hatası (`ardisik_yanlis_dal = 0`) olmayan bir öğrencinin metni hiç okumadan 1 saniyede şık işaretlemesini "hızlı ve kendinden emin uzman" sinyaliyle karıştırabilir.
2. **Sekme Değiştirme / Arka Plan Bekleme Gürültüsü:**
   - Oyuncu tarayıcı sekmesini açık bırakıp başka bir işle ilgilendiğinde `karar_suresi_sn` yapay biçimde büyüyebilir ve model yanlış pozitif (*False Positive*) üreterek Sokratik kartı gereksiz açabilir (pedagojik zararı düşüktür; yalnızca süre baskısını kaldırır).
3. **Kapsam Dışı / Kullanılmaması Gereken Durumlar (Out-of-Scope):**
   - Bu model **resmî sınav notlandırması, işe alım elemesi, kopya tespiti veya öğrenci yeterlilik sertifikasyonu için KESİNLİKLE KULLANILAMAZ**. Yalnızca düşük riskli oyun içi pedagojik iskele (*scaffolding*) uyarlaması içindir.

## 6. ONNX Çıkarım Sözleşmesi (Python & Web)
- **Girdi Tensörü:** `input` — `float32 [n, 8]` (Sıra: `sahne_no, kullanici_seviyesi, senaryo_zorlugu, ilk_etkilesim_sn, karar_suresi_sn, sik_degistirme_sayisi, ardisik_yanlis_dal, onceki_ipucu_sayisi`)
- **Çıktı Tensörü:** `probabilities` — `float32 [n, 2]` (`probabilities[:, 1]` = `sokratik_mudahale` olasılığı)
- **Örnek Girdi:** `{"sahne_no": 1.0, "kullanici_seviyesi": 2.0, "senaryo_zorlugu": 3.0, "ilk_etkilesim_sn": 10.95, "karar_suresi_sn": 53.49, "sik_degistirme_sayisi": 6.0, "ardisik_yanlis_dal": 0.0, "onceki_ipucu_sayisi": 0.0}`
