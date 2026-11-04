# CloudQuest — The Primer v2 (Dikey ONNX Modeli ile Uyarlamalı Bulut Mimarisi Eğitmeni)

> *"Yazılım mühendisi olmak isteyen bir insanla maksimum uyumlanan yapay zekâ destekli bir Primer nasıl olurdu?"*

Geçen hafta geliştirdiğimiz **CloudQuest (`v1.0`)**, girişteki 3 soruluk tanı sınavına ve sabit puan kurallarına göre senaryo öneren kural tabanlı bir bulut mimarisi simülatörüydü. **`v2.0`** sürümünde bu statik kuralları, oyuncunun sahne içindeki mikro-davranışlarından (*ilk etkileşim tereddüdü, toplam karar süresi, şıklar arası kararsız salınım, ardışık yanlış dal serisi*) **kavramsal yanılgı riskini** gerçek zamanlı tahmin eden **küçük, göreve özel (dikey) bir `sklearn → ONNX` modeline** bağladık.

Modelin olasılık tahmini `P(sokratik_mudahale) >= 0.55` eşiğini geçtiğinde oyun davranışı **karar verilmeden önce** somut biçimde değişir:
1. **Sakin Triyaj Modu:** Kriz sahnesindeki SLA geri sayım baskısı otomatik durdurulur (`⏸ Sakin Triyaj`).
2. **Sokratik Ön-Müdahale İskelesi:** Doğru cevabı açık etmeden darboğazı sorgulatan pedagojik teşhis kartı açılır.
3. **Ceza Muafiyeti:** İpucu açma bedeli olan `-5 XP` cezası bu sahne için **`0 XP`** olarak sıfırlanır.

---

## Hızlı Kurulum (3 Komut)

```bash
pip install -r requirements.txt
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:5173` adresinde açılır (`/?parite=1` parametresi veya üst menüdeki **`Parite`** sekmesi doğrudan Diferansiyel Parite Laboratuvarını açar).

---

## Teslim Linkleri

| Teslim Kalemi | Bağlantı |
| :--- | :--- |
| **1. GitHub Repo** | https://github.com/Efe565/Gercekleme-ve-test/tree/main/cloudquest-primer-v2 |
| **2. Hugging Face Model (Commit-Pinned)** | `https://huggingface.co/efe565/cloudquest-socratic-onnx/resolve/<commit_sha>/model.onnx` *(HF yüklemesi sonrası sabitleyin)* |
| **3. Canlı Web Uygulaması (GitHub Pages)** | https://efe565.github.io/Gercekleme-ve-test/ |
| **4. Demo Video (60–90 sn)** | *(Aynı sahnede iki farklı oyuncu davranışı ekran kaydı linki)* |

---

## Depo Yapısı ve Uçtan Uca ML Yaşam Döngüsü (Development · Deployment · Inference)

```text
├── spec.md                              # Adım 1: Eğitimden ÖNCE dondurulmuş kabul eşikleri ve 3 kabul örneği
├── data/
│   ├── oturumlar.csv                    # Adım 2: Karar başına 1 satır, sıfır-PII (KVKK), kaynak=gercek|sentetik
│   └── SOZLUK.md                        # Adım 2: 11 sütunluk veri sözlüğü, birimler ve sızıntısızlık kuralı
├── scripts/veri_uret.py                 # Sabit tohumlu (SEED=13) sentetik oturum üreticisi (gercek satırları korur)
├── train.py                             # Adım 3 & 4: Tek komut eğitim, Eval Kapısı ve ONNX paketleyici
├── model/
│   ├── model.onnx                       # Adım 4: Taşınabilir StandardScaler + LogisticRegression ONNX grafı
│   ├── config.json                      # Adım 4: İstemci/Oracle sözleşmesi (özellik sırası, eşik, metrikler)
│   └── README.md                        # Adım 4: Model Kartı (amaç, veri, alt-dilim sınırları, kapsam dışı)
├── RELEASE.md                           # Adım 5: Commit-pinning, Rollback, Shadow→Canary→Rollout ve Ödünleşim Matrisi
├── tests/
│   ├── parite.py                        # Adım 6: İkinci tüketici (Python ONNX Test Kahini / Oracle)
│   └── parite.json                      # Adım 6: 5 referans girdi vektörü ve Python Oracle olasılıkları
├── cypress/e2e/
│   ├── parite_ve_uyum.cy.js             # Adım 6a: Web vs Python < 1e-4 diferansiyel parite & iki oyuncu E2E testi
│   └── cloudquest_learning_journey.cy.js# Adım 6b: Geçen haftanın v1 E2E regresyon testi (kırılmadan geçer)
├── SINAV_TASARIMI.md                    # Adım 7: "Sizinle Uyumlanan Sınav Tasarımı" (<= 1 sayfa klasik vize sorusu)
└── src/
    ├── services/onnxModelService.ts     # Tarayıcı içi onnxruntime-web WASM çıkarımı (HF commit-pinned + yerel yedek)
    ├── services/telemetryService.ts     # KVKK uyumlu anonim Veri Toplama Modu ve CSV birleştirici
    └── components/screens/Screen7_ParityLab.tsx # data-cy="p" sunan canlı Diferansiyel Parite Laboratuvarı
```

---

## Eğitim, Parite Doğrulama ve Yayınlama Komutları

```bash
# 1) Tekrarlanabilir eğitim + Eval Kapısı (AUC >= 0.75, F1 >= 0.70, ONNX fark <= 1e-4)
python train.py

# 2) Eval kapısının eşik altında artefakt yayınlamadan durduğunu kanıtlama (exit code 1)
python train.py --min-auc 0.99

# 3) Python Test Kahini (Oracle) parite kontrolü (< 1e-4)
python tests/parite.py --check

# 4) Birim testleri + Node üzerinde onnxruntime-web vs Python Oracle (< 1e-4) diferansiyel testi
npm run test:unit

# 5) Hugging Face Hub'a yükleme ve dönen commit SHA'yı public/site.json'a otomatik sabitleme
hf auth login
python train.py --push-hf <hf_kullanici_adiniz>/cloudquest-socratic-onnx
```

---

## Veri Toplama Modu, KVKK ve Sentetik Veri Üretici Kuralı (`SEED = 13`)

### KVKK ve Sıfır Kişisel Veri İlkesi
Uygulamanın üst menüsündeki **`Veri Toplama`** çekmecesi, gerçek oyunculardan anonim davranışsal karar verisi toplamak için tasarlanmıştır. Ad, e-posta, IP adresi, cihaz kimliği veya konum **kesinlikle toplanmaz**; her oturuma yalnızca rastgele `ses_<8-hex>` kimliği atanır ve satırlar `kaynak = gercek` etiketiyle `oturumlar.csv` şemasında dışa aktarılır. Farklı arkadaşlardan gelen CSV dosyaları çekmecedeki **CSV Birleştir** aracıyla tek tıkla birleştirilebilir.

### Sentetik Veri Üretici Kuralı ve Tohumu
Boru hattının uçtan uca doğrulanması için [scripts/veri_uret.py](./scripts/veri_uret.py) betiği **`SEED = 13`** sabit tohumuyla çalıştırılarak 4 gerçekçi yazılım mühendisliği öğrenci arketipi üzerinden `60` oturum (`176` sahne kararı, pozitif sınıf oranı `%47.7`) üretilmiş ve akademik şeffaflık gereği tamamı `kaynak = sentetik` olarak etiketlenmiştir:

1. **Arketip 1 — Akışta Deneyimli Mimar (`%25`):** Düşük ilk etkileşim süresi (`~3.8 sn`), kararlı tek seçim (`sik_degistirme_sayisi ~ Poisson(0.25)`), düşük müdahale ihtiyacı.
2. **Arketip 2 — Analiz Felci Yaşayan Yeni Başlayan (`%30`):** Yüksek ilk tereddüt (`~11.5 sn`), uzun okuma/bekleme (`~31 sn`), şıklar arası yoğun kararsızlık (`Poisson(2.4)`).
3. **Arketip 3 — Dürtüsel Deneme-Yanılmacı (`%20`):** Çok hızlı ilk tıklama (`~1.9 sn`) ancak yüksek `ardisik_yanlis_dal` birikimi (doğrusal modeller için gerçekçi zorlayıcı sınır vakası).
4. **Arketip 4 — Gelişen Orta Seviye Mühendis (`%25`):** Senaryo zorluğu (`senaryo_zorlugu`) kendi seviyesini (`kullanici_seviyesi`) aştığında tereddüt ve hata olasılığı artan profil.

Etiket (`sokratik_mudahale_gerekli`), özelliklerin doğrusal olmayan etkileşimlerini ve $\mathcal{N}(0, 0.72^2)$ gözlem gürültüsünü içeren lojistik olasılıktan (`p = σ(z)`) Bernoulli örneklemesiyle üretilmiştir; böylece model %100 yapay ezber yerine gerçekçi örtüşmeli bir dağılım öğrenir (**Hold-out Test ROC-AUC: `0.8457`**, **F1: `0.8085`**, **ONNX Maks Fark: `7.34e-08`**). Gerçek arkadaş oturumları eklendiğinde `python scripts/veri_uret.py` mevcut `gercek` satırları korur ve `python train.py` modeli hibrit veriyle yeniden eğitir.

---

## Coding Agent Yönetim Beyanı ("AI Slop" Önleme ve Mühendislik Düzeltmeleri)

Bu projede kodlama ajanı (**Antigravity**) mimari eş-programlama (*pair programming*) aracı olarak yönlendirilmiş; üretilen kod, veri şeması ve testler doğrudan kabul edilmeyip aşağıdaki **5 somut mühendislik hatası/riski** tespit edilerek düzeltilmiştir:

1. **Hedef Sızıntısı (*Target Leakage*) Engeli (`ipucu_sayisi` → `onceki_ipucu_sayisi`):**
   İlk şema taslağında mevcut sahnede açılan ipucu sayısının hem model girdisi (`X`) hem de hedef etiket (`y`) tanımında yer alması nedensel sızıntı yaratıyordu. Girdi özelliği kesin olarak **önceki sahnelerin** kümülatif ipucu sayısıyla (`onceki_ipucu_sayisi`) sınırlandırıldı; mevcut sahnedeki ipucu kullanımı yalnızca sahne sonu gerçek etiket (`sokratik_mudahale_gerekli`) üretiminde kullanıldı.
2. **GitHub Pages `SharedArrayBuffer` Kısıtı ve 87 MB WASM Şişmesi:**
   `onnxruntime-web` varsayılan paketi çok iş parçacıklı JSEP/WebGPU `.wasm` dosyalarıyla birlikte ~87 MB statik dosya üretti ve COOP/COEP HTTP başlığı sunmayan GitHub Pages'te `SharedArrayBuffer` hatası riski doğurdu. İçe aktarım [onnxModelService.ts](./src/services/onnxModelService.ts) içinde `onnxruntime-web/wasm` alt paketine daraltıldı ve `ort.env.wasm.numThreads = 1` sabitlendi.
3. **Windows `cp1252` Konsol Kodlaması ve UTF-16LE `requirements.txt` Hatası:**
   Windows terminalinde Python betiklerinin Unicode çıktıları (`✓`, `•`) `UnicodeEncodeError` ile kırıldı ve PowerShell `>` yönlendirmesi [requirements.txt](./requirements.txt) dosyasını UTF-16LE BOM ile yazarak Linux CI uyumluluğunu bozdu. Tüm Python betiklerine UTF-8 akış yeniden yapılandırması eklendi ve bağımlılık dosyası BOM'suz UTF-8 olarak üretildi.
4. **Diferansiyel Parite Arayüzünde Asenkron Eski Durum (*Stale DOM*) Yarış Koşulu:**
   [Screen7_ParityLab.tsx](./src/components/screens/Screen7_ParityLab.tsx) ekranında Cypress ardışık 5 referans girdiyi döngüyle test ederken, önceki test vakasının `[data-cy="p"]` olasılık değerinin birkaç milisaniye DOM'da kalması yanlış okuma riski taşıyordu. Girdi değişiminde ve çıkarım tetiklendiğinde `setResult(null)` uygulanarak DOM'un yalnızca yeni ONNX sonucu hazır olduğunda render edilmesi sağlandı.
5. **Eğitim Öncesi Kabul Eşiği Dondurma (*Pre-Training Gate Discipline*):**
   Model metriklerini gördükten sonra eşik belirleme (*post-hoc threshold shopping*) tuzağına düşmemek için [spec.md](./spec.md) dosyası eğitim kodu yazılmadan önce ayrı bir git commit'i (`de9264a`) ile kayıt altına alındı ve `python train.py --min-auc 0.99` komutuyla kabul kapısının başarısız modeli yayınlamadan `sys.exit(1)` ile durdurduğu doğrulandı.

---

## Özgün Kaynakça

1. Amershi, S., Begel, A., Bird, C., DeLine, R., Gall, H., Kamar, E., Nagappan, N., Nushi, B., & Zimmermann, T. (2019). *Software Engineering for Machine Learning: A Case Study*. IEEE/ACM 41st International Conference on Software Engineering: Software Engineering in Practice (ICSE-SEIP), 291–300.
2. Sculley, D., Holt, G., Golovin, D., Davydov, E., Phillips, T., Ebner, D., Chaudhary, V., Young, M., Crespo, J.-F., & Dennison, D. (2015). *Hidden Technical Debt in Machine Learning Systems*. Advances in Neural Information Processing Systems (NeurIPS), 28.
3. Breck, E., Cai, S., Nielsen, E., Salib, M., & Sculley, D. (2017). *The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction*. IEEE International Conference on Big Data, 1123–1132.
4. Mitchell, M., Wu, S., Zaldivar, A., Barnes, P., Vasserman, L., Hutchinson, B., Spitzer, E., Raji, I. D., & Gebru, T. (2019). *Model Cards for Model Reporting*. ACM Conference on Fairness, Accountability, and Transparency (FAT*), 220–229.
5. Shankar, S., Garcia, R., Hellerstein, J. M., & Parameswaran, A. G. (2022). *Operationalizing Machine Learning: An Interview Study*. arXiv:2209.09125.
6. Sommerville, I. (2015). *Software Engineering* (10th ed., Ch. 8: Software Testing; Ch. 17–18: Distributed & Service-Oriented Architecture; Ch. 25: Configuration Management). Pearson.
7. Maslej, N., et al. (2025). *Artificial Intelligence Index Report 2025*. Stanford Institute for Human-Centered AI (HAI).
8. Gartner (2025). *Predicts 2025: Small, Task-Specific AI Models Surpass General-Purpose LLM Usage in Enterprise Workflows*.
