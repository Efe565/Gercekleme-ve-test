# CloudQuest (The Primer v2) — Sistem ve Göreve Özel Model Spesifikasyonu

> **Sürüm:** `v2.0-spec` (Model eğitiminden **ÖNCE** dondurulmuş kabul ölçütleri)  
> **Temel Alınan v1 Sistemi:** CloudQuest — Bulut Mimarisi ve Kriz Triyajı Öğrenme Platformu  
> **Uyarlama Hedefi:** Sokratik Müdahale ve Kavramsal Yanılgı Riski Tahmini (`sokratik_mudahale_gerekli`)

---

## 1. Vizyon Mühendisliği: Neden Sabit Kurallardan Küçük Dikey Modele Geçiyoruz?

### 1.1. v1 Sisteminin Özeti ve Sabit Kuralların Sınırı
**CloudQuest v1**, yazılım mühendisliği öğrencilerine bulut bilişim ve dağıtık sistem mimarisini pasif metinler yerine canlı olay triyajı (*Traffic Spike*, *Cloud Storage IAM Leak*, *Microservices Saga*, *Database Failover*), mimari ödünleşim (*trade-off*) analizi ve Sokratik takip sorularıyla öğreten interaktif bir Primer uygulamasıdır. Girişteki 3 soruluk tanı quizi başlangıç parkurunu deterministik kurallarla belirler.

Ancak v1'deki sahne içi uyum sabit kurallara dayanıyordu ve gerçek öğrenen davranışında üç temel kör nokta üretiyordu:
1. **Sessiz Kavramsal Tıkanma (*Analysis Paralysis*):** Öğrenci telemetri panosuna (`API CPU: %38` vs `DB IOPS: %98`) bakıp şıklar arasında defalarca gidip gelirken (`sik_degistirme_sayisi >= 2`) ve karar süresi uzarken (`karar_suresi_sn > 25 sn`), `-5 XP` puan cezası yüzünden manuel `Hint` butonuna basmaktan çekinir; sonunda yanlış mimari kalıbı (*anti-pattern*) onaylayarak kavram yanılgısını pekiştirir.
2. **Ezberci / Dürtüsel Seçim (*Shotgun Clicking*):** Önceki adımlarda üst üste hatalı dala sapan (`ardisik_yanlis_dal >= 1`) veya kendi seviyesinden zor bir senaryoya giren öğrenci, telemetriyi okumadan çok kısa sürede rastgele şık işaretler.
3. **Akış (*Flow*) Halindeki Öğrenciyi Bölme Riski:** Telemetriyi dengeli sürede inceleyip tek seferde doğru mimari kararı veren deneyimli bir öğrenciye gereksiz ipucu/uyarı göstermek bilişsel akışı bozar.

### 1.2. Neden Genel Amaçlı LLM Değil, Küçük Göreve Özel (Dikey) Model?
Bu problem serbest metin üretimi değil; sahne içi davranışsal telemetriden **anlık pedagojik müdahale kararı** verme problemidir:
- Çıkarım maliyetleri 2022–2024 arasında 300 kat düşmüş olsa da (Stanford HAI, *AI Index Report*, 2025), her şık değişiminde uzak bir LLM API'sine gitmek ağ gecikmesi, API anahtarı maliyeti ve veri gizliliği yükü doğurur.
- Gartner (2025) öngörüsüyle uyumlu biçimde, göreve özel küçük bir tabular model (`StandardScaler + LogisticRegression → ONNX`, `< 5 KB`), `onnxruntime-web` ile doğrudan tarayıcıda **< 2 ms** gecikmeyle, sunucusuz, ücretsiz ve çevrimdışı çalışır.

---

## 2. Model Gereksinimi ve Sözleşme (`model.onnx` + `config.json`)

### 2.1. Tahmin Görevi
- **Görev Tipi:** İkili sınıflandırma (*Binary Classification*, `sklearn` Pipeline → ONNX opset 17, `zipmap=False`)
- **Hedef Değişken (`target`):** `sokratik_mudahale_gerekli` $\in \{0, 1\}$
  - `0` (`"mudahale_yok"`): Öğrenci otonom akışta ilerleyebilir; standart SLA kriz simülasyonu korunur.
  - `1` (`"sokratik_mudahale"`): Öğrencinin kavramsal yanılgı veya kararsızlık riski yüksek; karar onaylanmadan önce **Sokratik Ön-Müdahale İskelesi** açılır ve **Süre Baskısı Kaldırılır**.
- **Karar Eşiği (Operating Threshold):** $\tau = 0.55$ (`P(y=1 | x) >= 0.55` ise müdahale tetiklenir).

### 2.2. Girdi Özellikleri (Sızıntısız / Pre-Decision Telemetri Vektörü)
Modelin tüm girdileri karar onaylanmadan **önce** gözlemlenebilir davranışsal ve bağlamsal sinyallerdir; mevcut adımın sonucu veya mevcut adımda açılan ipucu girdilere dahil edilmez (**hedef sızıntısı / target leakage önlemi**):

| Sıra | Özellik Adı (`features[i].name`) | Tip (`float32` tensör karşılığı) | Birim / Aralık | Pedagojik Sinyal Anlamı |
| :---: | :--- | :--- | :--- | :--- |
| 0 | `sahne_no` | Tam sayı (`1..8`) | Adım no | Oturum içindeki karar adımı sırası (yorgunluk / ilerleme bağlamı) |
| 1 | `kullanici_seviyesi` | Tam sayı (`1..3`) | Seviye (`1`: Beginner, `2`: Intermediate, `3`: Advanced) | Tanı quizinden gelen başlangıç yetkinlik düzeyi |
| 2 | `senaryo_zorlugu` | Tam sayı (`1..3`) | Zorluk (`1`: Beginner, `2`: Intermediate, `3`: Advanced) | Mevcut kriz senaryosunun zorluk derecesi |
| 3 | `ilk_etkilesim_sn` | Ondalıklı (`>= 0.2`) | Saniye (`sn`) | Sahne açılışından ilk şık seçimine kadar geçen okuma/bekleme süresi |
| 4 | `karar_suresi_sn` | Ondalıklı (`>= 0.2`) | Saniye (`sn`) | Sahne açılışından değerlendirme/karar anına kadar geçen toplam süre |
| 5 | `sik_degistirme_sayisi` | Tam sayı (`>= 0`) | Adet | Karar öncesi şıklar arasında fikir değiştirme (geri dönme / salınım) sayısı |
| 6 | `ardisik_yanlis_dal` | Tam sayı (`>= 0`) | Adet | Oturumda bu sahneden **önce** üst üste yapılan optimal-olmayan seçim serisi |
| 7 | `onceki_ipucu_sayisi` | Tam sayı (`>= 0`) | Adet | Oturumda bu sahneden **önceki** sahnelerde kullanılmış toplam ipucu sayısı |

### 2.3. Model Kararının Oyun Davranışına Etkisi
Model çıktısı `p = probabilities[1]` (`data-cy="p"` alanında 4+ ondalık hassasiyetle izlenebilir) oyunun mekaniğini doğrudan değiştirir:
1. **`p >= 0.55` (Sokratik Müdahale & Sakin Triyaj Modu):**
   - **Süre Baskısı Kaldırılır:** Canlı kriz SLA sayacı duraklatılarak rozet **"Sakin Triyaj Modu (Süre Baskısı Kaldırıldı)"** (`data-cy="calm-mode-badge"`) durumuna geçer ve bu sahnedeki manuel ipucu `-5 XP` puan cezası sıfırlanır.
   - **Doğrudan Cevap Yerine Sokratik Alt-Soru Açılır:** Cevabı açıkça söyleyen klasik ipucu yerine, `Execute Decision` butonunun hemen üstünde oyuncuyu darboğaz telemetrisini sorgulamaya yönelten **Sokratik Ön-Müdahale Kartı** (`data-cy="socratic-intervention-card"`) belirir.
2. **`p < 0.55` (Otonom Kriz Modu):**
   - **Akış Korunur:** Sokratik ön-müdahale kartı açılmaz, **"Otonom Kriz Modu (Standart SLA)"** (`data-cy="standard-mode-badge"`) aktif kalır ve öğrenci kesintisiz karar verir.

---

## 3. Değerlendirme Metriği ve Kabul Eşiği — Altın Standart (Eğitimden ÖNCE)

Sommerville (*Software Engineering*, 10. baskı, Bl. 8) çerçevesinde **Doğrulama (*Verification*: modeli ve ONNX dönüşümünü sözleşmeye uygun kurduk mu?)** ile **Geçerleme (*Validation*: model pedagojik olarak doğru öğrenciye müdahale ediyor mu?)** katmanlarını ayırarak, model eğitilmeden önce aşağıdaki **üçlü kabul kapısını (Eval Gate)** altın standart olarak tanımlıyoruz:

1. **Birincil Geçerleme Kapısı — Hold-out Test `ROC-AUC >= 0.75`:**
   - Sınıf dağılımı dengesiz olsa bile modelin müdahale gerektiren (`1`) ve gerektirmeyen (`0`) karar anlarını eşikten bağımsız ayırt etme gücünü ölçer (`%30` katmanlı / *stratified* test ayrımı, `random_state=13`).
2. **İkincil Geçerleme Kapısı — Hold-out Test `F1 >= 0.70` (eşik $\tau = 0.55$'te):**
   - Hem gereksiz müdahaleyi (*False Positive* — akıştaki öğrenciyi bölme) hem kaçırılan kavramsal yanılgıyı (*False Negative* — tıkanan öğrenciyi yalnız bırakma) birlikte cezalandırır.
3. **Teknik Doğrulama (Parite) Kapısı — `max(|p_sklearn - p_onnx|) <= 1e-4` ($10^{-4}$):**
   - Eğitim betiği (`train.py`) ve çapraz ortam parite testleri (`tests/parite.py` ↔ `onnxruntime-web`), kayan nokta (`float64` → `float32`) dönüşüm sapmasının `1e-4` hata toleransını aşmadığını kanıtlar.

> **Yayın Engeli Kuralı:** `train.py` koşulduğunda `test_auc < 0.75`, `test_f1 < 0.70` veya `onnx_max_diff > 1e-4` ise betik sıfırdan farklı çıkış koduyla (`sys.exit(1)`) durur ve `model/` dizinine yayınlanabilir artefakt üretmez.

---

## 4. Yeni Kabul Örnekleri (Acceptance Examples — v2.0)

### Kabul Örneği 1: Kararsızlık ve Seviye Uyuşmazlığında Sokratik Müdahale Tetiklenmesi
- **Önkoşul (Given):** Tanı quizinden `kullanici_seviyesi = 1` (*Beginner*) olarak başlayan bir öğrenci, `senaryo_zorlugu = 2` (*Intermediate*) olan *Cloud Storage Security & IAM* senaryosunun `sahne_no = 2` adımındadır; bir önceki adımda hatalı dal seçmiş (`ardisik_yanlis_dal = 1`) ve `onceki_ipucu_sayisi = 1` ipucu kullanmıştır.
- **Eylem (When):** Öğrenci sahnedeki ilk şıkka `ilk_etkilesim_sn = 12.4` saniyede tıklar, şıklar arasında `sik_degistirme_sayisi = 3` kez geri dönüp fikir değiştirir ve toplam düşünme süresi `karar_suresi_sn = 34.0` saniyeye ulaşır.
- **Beklenen Sonuç (Then):**
  1. Tarayıcı içi `onnxruntime-web` çıkarımı `p >= 0.55` olasılık hesaplar (`data-cy="p"`).
  2. Uygulama **Sakin Triyaj Modu**na (`data-cy="calm-mode-badge"`) geçerek SLA süre baskısını kaldırır ve ipucu XP cezasını devre dışı bırakır.
  3. Karar onaylanmadan önce **Sokratik Ön-Müdahale Kartı** (`data-cy="socratic-intervention-card"`) görünür hale gelir.

### Kabul Örneği 2: Akış Halindeki Deneyimli Öğrencide Müdahalesiz Otonom İlerleme
- **Önkoşul (Given):** `kullanici_seviyesi = 3` (*Advanced*) düzeyindeki bir öğrenci, `senaryo_zorlugu = 1` (*Beginner*) olan *Traffic Spike* senaryosunun `sahne_no = 2` adımındadır; önceki adımı tek seferde doğru çözmüş (`ardisik_yanlis_dal = 0`) ve hiç ipucu almamıştır (`onceki_ipucu_sayisi = 0`).
- **Eylem (When):** Öğrenci mimari diyagramı ve telemetriyi inceleyip `ilk_etkilesim_sn = 6.2` saniyede optimal şıkkı seçer, şık değiştirmez (`sik_degistirme_sayisi = 0`) ve `karar_suresi_sn = 10.5` saniyede kararlı biçimde onay aşamasına gelir.
- **Beklenen Sonuç (Then):**
  1. Model `p < 0.55` olasılık üretir (`data-cy="p"`).
  2. `data-cy="socratic-intervention-card"` DOM'da açılmaz; **Otonom Kriz Modu** (`data-cy="standard-mode-badge"`) korunur ve öğrencinin akışı bölünmez.

### Kabul Örneği 3: Python Kahini (Oracle) ↔ Web Çıkarımı Diferansiyel Parite ve v1 Regresyon Koruması
- **Önkoşul (Given):** Aynı commit'e sabitlenmiş `model.onnx` ve `config.json` sözleşmesi hem Python referans tüketicisinde (`tests/parite.py`) hem web arayüzünün parite/çıkarım katmanında yüklüdür.
- **Eylem (When):**
  1. `tests/parite.json` içindeki 5 referans girdi vektörü (düşük risk, yüksek kararsızlık, dürtüsel tıklama, sınır eşik bölgesi, maksimum zorluk) web arayüzüne uygulanıp `data-cy="p"` değerleri okunduğunda;
  2. Geçen haftanın 12 aşamalı uçtan uca yolculuk testi (`cypress/e2e/cloudquest_learning_journey.cy.js`) koşulduğunda;
- **Beklenen Sonuç (Then):**
  1. 5 referans girdinin tamamında $|p_{\text{web}} - p_{\text{python}}| < 10^{-4}$ (`1e-4`) diferansiyel parite koşulu sağlanır.
  2. Geçen haftaki E2E regresyon süitinin tüm adımları (Onboarding → Diagnostic Quiz → Dashboard → Scenario Workspace → Hint → Trade-off → Socratic Reflection → Branching Step 2 → Skill Map → Persistence → Usability Lab) kırılmadan geçer.
