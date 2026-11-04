# Sürüm, Devreye Alma ve Mimari Ödünleşim Belgesi (`RELEASE.md`)

## 1. Sürüm Özeti: `v1.0` → `v2.0`

| Boyut | `v1.0` (Sabit Kurallı CloudQuest) | `v2.0` (Dikey Model Destekli CloudQuest Primer) |
| :--- | :--- | :--- |
| **Uyarlama Mekanizması** | Yalnızca senaryo sonu puanına ve oyuncunun elle `"Need a Hint?"` tıklamasına dayalı statik kurallar | Sahne içi 8 davranışsal telemetri sinyalinden (`ilk_etkilesim_sn`, `karar_suresi_sn`, `sik_degistirme_sayisi`, `ardisik_yanlis_dal` vb.) anlık olasılık üreten `StandardScaler + LogisticRegression` ONNX modeli |
| **Oyun İçi Etkisi** | İpucu yalnızca manuel açılır ve `-5 XP` ceza keser; süre baskısı sabittir | `P(sokratik_mudahale) >= 0.55` olduğunda **Sakin Triyaj Modu** devreye girer (süre baskısı kalkar), **Sokratik Ön-Müdahale Kartı** açılır ve ipucu cezası **`0 XP`** olur |
| **Sözleşme ve Doğrulama** | Yalnızca birim testleri + Cypress E2E | Eğitim öncesi dondurulmuş `spec.md` eşiği (`AUC >= 0.75`, `F1 >= 0.70`), `model/config.json` şema sözleşmesi ve Python Oracle ↔ Web WASM `1e-4` diferansiyel parite testi |

---

## 2. Commit'e Sabitlenmiş Sürümleme (Immutable Artifact Pinning) ve Rollback Planı

### Neden `main` Dalı Değil Commit SHA?
Üretimdeki istemciler modeli asla değişken `resolve/main/model.onnx` adresinden çekmez; model reposuna yapılan hatalı bir yükleme tüm canlı istemcileri sessizce bozar (*silent model drift / breaking contract*). Bunun yerine [public/site.json](./public/site.json) içinde değişmez (*immutable*) commit özeti tutulur:

```text
https://huggingface.co/<kullanici>/cloudquest-socratic-onnx/resolve/<40-karakter-commit-sha>/model.onnx
https://huggingface.co/<kullanici>/cloudquest-socratic-onnx/resolve/<40-karakter-commit-sha>/config.json
```

`python train.py --push-hf <kullanici>/cloudquest-socratic-onnx` çalıştırıldığında betik yalnızca eval kapısını (`AUC >= 0.75`, `F1 >= 0.70`) ve ONNX paritesini (`<= 1e-4`) geçen artefaktları yükler ve dönen commit SHA değerini otomatik olarak `public/site.json` dosyasına yazar.

### Geri Alma (Rollback) Prosedürü
Canlı ortamda beklenmedik yanlış pozitif artışı, şema uyumsuzluğu veya gecikme gözlenirse **yeniden model eğitmeye gerek kalmadan** iki kademeli geri alma uygulanır:

1. **Kademe 1 — Önceki Commit SHA'ya Sabitleme (< 60 saniye):**
   - `public/site.json` dosyasındaki `hf_commit` alanı bir önceki çalışan Hugging Face commit özetine (ör. `v1.9` SHA) döndürülür ve GitHub Pages dağıtımı tetiklenir (`git revert HEAD && git push`).
   - Canlı teşhis sırasında dağıtım beklemeden doğrulamak için URL parametresiyle anlık yönlendirme desteklenir:
     - Belirli bir commit'i test etme: `?model_base=https://huggingface.co/<kullanici>/<repo>/resolve/<eski_commit>/`
     - Yerel gömülü yedeğe zorlama: `?local_model=1`
2. **Kademe 2 — Zarif Düşüş (*Graceful Degradation* / `v1.0` Kural Yedeği):**
   - Hugging Face CDN erişilemezse [OnnxModelService](./src/services/onnxModelService.ts) otomatik olarak uygulama paketindeki `public/model/model.onnx` yedeğine düşer; WASM başlatılamazsa [Screen3_ScenarioWorkspace](./src/components/screens/Screen3_ScenarioWorkspace.tsx) oyunu durdurmaz ve `v1.0` sabit kurallı akışta kesintisiz devam eder.

---

## 3. Yeni Sürümü Güvenle Devreye Alma: Shadow → Canary → Progressive Rollout

Yeni bir model sürümü (`v2.1`) eval kapısını geçse bile çevrimdışı veri dağılımı ile canlı oyuncu davranışı farklılaşabilir (Amershi vd., 2019; Shankar vd., 2022). Bu nedenle devreye alma üç aşamada yürütülür:

### Aşama 1: Shadow Deployment (Gölge Dağıtım — %0 Kullanıcı Etkisi)
- **Nasıl İşler:** `v2.1` modeli gerçek oyuncu oturumlarında arka planda sessizce çalıştırılır; ürettiği olasılık (`probability`), çıkarım süresi (`latencyMs`) ve `v1.0` sabit kuralıyla uyuşmazlık bayrağı ([`shadowRuleDisagreed`](./src/services/onnxModelService.ts#L166-L167)) kaydedilir, ancak oyuncuya Sokratik kart **açılmaz**.
- **Çıkış Kriteri:** En az 100 gerçek sahne kararında (a) `p95` çıkarım süresi `< 15 ms`, (b) şema/NaN hatası `%0`, (c) sahne sonunda gerçekleşen gerçek hata/ipucu etiketiyle hesaplanan gölge ROC-AUC `>= 0.75`.

### Aşama 2: Canary Deployment (Kanarya Dağıtımı — %5 Trafik)
- **Nasıl İşler:** Rastgele oturum kimliği üzerinden deterministik özetleme (`crc32(oturum_id) % 100 < 5`) yapılarak oturumların yalnızca **%5**'inde `v2.1` modelinin Sokratik müdahalesi aktif edilir. Birim olarak *istek* değil *oturum* seçildiği için oyuncu aynı senaryonun ortasında tutarsız davranış görmez.
- **Bekçi Metrikleri (*Guardrail Metrics*):**
  - Müdahale tetiklenme oranı `%20 – %65` bandında kalmalı (`> %80` ise eşik çok düşük / özellik ölçeği kaymış demektir → otomatik Rollback).
  - Kanarya grubunda optimal mimari karar oranı kontrol grubunun gerisine düşmemeli.

### Aşama 3: Progressive Rollout (Aşamalı Geçiş — `%25 → %50 → %100`)
- Kanarya aşamasında 24 saat boyunca bekçi ihlali görülmezse trafik sırasıyla **%25 → %50 → %100** dilimlerine çıkarılır. Her kademede hem teknik sağlık (`latencyMs`, WASM bellek kullanımı) hem de pedagojik geçerleme metriği (müdahale sonrası ilk denemede doğru karar oranı) izlenir.

---

## 4. Mimari Dağıtım Kararı ve Ödünleşim (Trade-off / Feragat) Matrisi

CloudQuest Primer v2 için **Tarayıcı İçi Çıkarım (`onnxruntime-web` WASM + GitHub Pages + Hugging Face Commit-Pinned CDN)** mimarisi seçilmiştir. Dersteki 3 temel mühendislik sorusuna göre alternatiflerle ödünleşim analizi aşağıdadır:

| Değerlendirme Sorusu | Seçenek A: Tarayıcı İçi (`onnxruntime-web` WASM) **[SEÇİLEN]** | Seçenek B: Cihaz İçi Mobil (`React Native / Expo` Gömülü ONNX) | Seçenek C: Kendi Sunucumuz (`Render.com / Rails veya FastAPI`) |
| :--- | :--- | :--- | :--- |
| **1. İnternet/ağ zorunlu mu ve gecikme (*latency*) nasıl davranır?** | **İlk açılışta** sayfa, WASM çalışma zamanı ve `model.onnx` (~1 KB) için internet gerekir (Tarayıcı önbelleğine alındıktan sonra çevrimdışı çalışabilir). Çıkarım başladığında her 2 saniyelik telemetri değerlendirmesi **cihaz içinde `< 1 ms`** sürer; **ağ gidiş-dönüş (*RTT*) gecikmesi sıfırdır**. | Model uygulama paketine (`.apk`/`.ipa`) gömüldüğünde **ilk açılış dahil tamamen internetsiz (offline-first)** çalışır. Çıkarım gecikmesi yerel CPU/NPU üzerinde `< 1 ms` ve deterministiktir; model güncellemesi OTA veya mağaza yayını gerektirir. | **Her çıkarım isteğinde aktif internet zorunludur.** Her 2 saniyede sunucuya HTTP isteği atılması `50–250 ms` ağ RTT gecikmesi yaratır; ayrıca ücretsiz bulut katmanında (*Render free tier*) uyku modundan uyanma (**15–50 sn cold start**) sahne içi anlık pedagojik müdahaleyi kullanılamaz hale getirir. |
| **2. Veri cihazdan çıkar mı? (Gizlilik / KVKK)** | **Hayır — veri cihazdan çıkmaz.** Oyuncunun tereddüt süresi, şık değiştirme sayısı ve hata serisi tarayıcı belleğinde işlenir; hiçbir sunucuya gönderilmez. KVKK Madde 4 (*veri minimizasyonu*) tasarım gereği (*Privacy by Design*) sağlanır. | **Hayır — veri cihazdan çıkmaz.** Tüm davranışsal sinyaller telefonun yerel belleğinde kalır; KVKK ve uygulama mağazası gizlilik beyanları açısından en yüksek korumayı sunar. | **Evet — veri her tahminde cihazdan çıkar.** Davranışsal telemetri JSON yükü ağ üzerinden sunucuya iletilir; IP maskeleme, TLS zorunluluğu, sunucu erişim loglarının temizlenmesi ve KVKK aydınlatma/aktarım yükümlülüğü doğar. |
| **3. Model gizli kalır mı? (Fikri Mülkiyet vs REA Riski)** | **Hayır — açık iner.** İstemci `model.onnx` ve `config.json` dosyalarını doğrudan indirdiği için tarayıcı DevTools *Network* sekmesinden ağırlıklar ve özellik katsayıları 10 saniyede incelenebilir. | **Hayır — paketten çıkarılabilir.** Model ağda açık akmasa da saldırgan uygulama paketini (`APK`/`IPA`) indirip tersine mühendislik araçlarıyla (*apktool / REA*) gömülü `model.onnx` dosyasını çıkarabilir. | **Dosya gizli kalır, ancak davranışsal kopyalama (*Model Extraction*) riski sürer.** Ağırlık dosyası sunucudadır; fakat saldırgan API'ye sistematik girdi vektörleri gönderip olasılık yanıtlarını toplayarak (*query-based model stealing / equation solving*) özellikle 8 özellikli bir lojistik regresyonu 9 sorguda matematiksel olarak geri çözebilir. |

### Mühendislik Karar Gerekçesi (Neden Neden Feragat Ettik?)
CloudQuest'teki dikey modelin amacı ticari bir kredi skoru veya güvenlik duvarı kuralı saklamak değil, yazılım mühendisliği öğrencisine **2 saniyelik karar penceresi içinde gecikmesiz pedagojik destek** vermektir. Dolayısıyla **model ağırlıklarının gizliliğinden bilinçli olarak feragat edilmiş**, karşılığında **(1) `< 1 ms` sıfır ağ gecikmesi, (2) sıfır sunucu barındırma maliyeti (ücretsiz GitHub Pages + HF Hub) ve (3) kullanıcı verisinin cihazdan hiç çıkmaması (tam KVKK uyumu)** kazanılmıştır (Sommerville, Bölüm 8 & 17).

