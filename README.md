# Gerçekleme ve Test

Bu repository, Gerçekleme ve Test çalışmaları kapsamında geliştirilen projeleri ve test modüllerini içermektedir.

## 📁 Projeler

### 🧠 [Lumina Brain Lab](./lumina-brain-lab)
Bilişsel nörobilim testlerine dayalı; Hafıza, İşlem Hızı, Dikkat, Bilişsel Esneklik ve Problem Çözme becerilerini ölçen ve geliştiren, 9 bilimsel oyundan oluşan interaktif web platformu.

- **Dizin:** `lumina-brain-lab/`
- **Teknolojiler:** React, Vite, Web Audio API, CSS3
- **Çalıştırma:**
  ```bash
  cd lumina-brain-lab
  npm install
  npm run dev
  ```

### 🛡️ [ToS-Agent TR - Chrome Uzantısı](./tos-agent-extension)
Alibaba `page-agent` mimarisine dayalı, kullanım koşulları ve gizlilik politikalarını DOM seviyesinde okuyup Türk Hukukuna göre yapılandırılmış risk analizi çıkaran Manifest V3 Chrome uzantısı.

- **Dizin:** `tos-agent-extension/`
- **Temel Özellikler:**
  - Alibaba `page-agent` DOM çıkarımı ve sayfa içi sarı vurgulama (Visual Grounding)
  - Deterministik alıntı doğrulama (Alıntısı olmayan iddialar geçersiz sayılır)
  - JSON şema doğrulama (Serbest metin reddi)
  - Prompt Injection savunması (Adversarial saldırı tespiti ve güvenlik alarmı)
  - Dürüst belirsizlik anı (Hukuken muğlak maddelerde güven skorunu düşürme)
  - 5 Gerçek ToS + 1 Adversarial test setiyle Mini-Eval (24/24 TP, 0 FN, 0 FP)
  - Cypress E2E demo videosu (≤ 90 sn, 47 sn yüksek çözünürlüklü kayıt)
- **Çalıştırma & Test:**
  ```bash
  cd tos-agent-extension
  npm install
  npm test          # Mini-eval testlerini koşar
  npm run cypress   # Cypress E2E testlerini ve videosunu koşar
  ```

### 🔬 [G*Power Matched Pairs t-Test - Teardown Sprint](./gpower-paired-t)
G*Power biyoistatistiksel güç analizi aracının (Means: Difference between two dependent means / matched pairs) REA (Reverse Engineer Anything) ile temiz oda tersine mühendisliği; klinik tansiyon modülü (önce/sonra), CLI, MCP Sunucusu ve AI Ajanı.

- **Dizin:** `gpower-paired-t/`
- **Temel Özellikler:**
  - REA kanıt tabanlı temiz oda spesifikasyonu (`SPEC.md` — [REA-EV-001] ... [REA-EV-006])
  - G*Power referans vektörlerinde %100 tam eşleşme (N doğruluk kapısı)
  - Tek çekirdek matematiksel motor (`src/engine.js`)
  - Renkli ve tablolu CLI arayüzü (`src/cli.js`)
  - Model Context Protocol (MCP) stdio sunucusu (`src/mcp-server.js` - 5 araç)
  - Doğal dille klinik araştırma protokolü oluşturan AI Klinik Danışman Ajanı (`src/agent.js`)
- **Çalıştırma & Test:**
  ```bash
  cd gpower-paired-t
  npm install
  npm test          # 21/21 birim ve G*Power vektör testlerini koşar
  npm run cli -- --effect-size 0.5 --power 0.80
  npm run agent -- "Tansiyon ilacı için öncesi 155, sonrası 142, r=0.6, %85 güçle kaç hasta gerekir?"
  ```


### ☁️ CloudQuest — Personalized Cloud Computing Learning Platform
- **Dizin:** [`cloudquest/`](./cloudquest)
- **Açıklama:** Senaryo tabanlı, Sokratik geri bildirimli ve canlı telemetrili mobil öncelikli bulut bilişim eğitim platformu.
- **Test:** Cypress ile 12 E2E kullanıcı yolculuğu testi ve video kaydı.


### 🎯 [CloudQuest — The Primer v2 (Dikey ONNX Modeli ile Uyarlamalı Bulut Mimarisi Eğitmeni)](./cloudquest-primer-v2)
Sabit kurallı CloudQuest `v1.0` mimarisini, sahne içi 8 davranışsal telemetri sinyalinden kavramsal yanılgı riskini tahmin eden göreve özel (`sklearn → ONNX`) lojistik regresyon modeline bağlayan uçtan uca ML yaşam döngüsü (**Development · Deployment · Inference**) projesi.

- **Dizin:** [`cloudquest-primer-v2/`](./cloudquest-primer-v2)
- **Temel Özellikler:**
  - Eğitim öncesi dondurulmuş kabul eşikleri (`spec.md`: `ROC-AUC >= 0.75`, `F1 >= 0.70`, `ONNX maks fark <= 1e-4`)
  - KVKK uyumlu sıfır-PII Veri Toplama Modu (`data/oturumlar.csv`, `data/SOZLUK.md`) ve `SEED = 13` tekrarlanabilir eğitim kapısı (`train.py`)
  - Taşınabilir ONNX artefaktı (`model/model.onnx`), istemci şema sözleşmesi (`model/config.json`), Model Kartı (`model/README.md`) ve güvenli geçiş planı (`RELEASE.md`)
  - Python Test Kahini (`tests/parite.py`, `tests/parite.json`) ile tarayıcı içi `onnxruntime-web` arasında `< 1e-4` diferansiyel parite doğrulaması (`/?parite=1`) ve regresyon testleri
  - Uyarlamalı kapalı kitap klasik vize tasarımı (`SINAV_TASARIMI.md`)
- **Kurulum (3 Komut):**
  ```bash
  cd cloudquest-primer-v2
  pip install -r requirements.txt && npm install
  npm run dev
  ```

### 🚑 [Kemal Abi'ye Sor — İlk Yardım Klip Rehberi (repli-qa)](./repli-qa)
YZM301 `repli-qa` ödevi: Kullanıcının doğal dille anlattığı acil durumu JEV System One hızıyla (deterministik kurallar + isteğe bağlı hafif LLM + güvenli fallback) en uygun ilk yardım klibine yönlendiren, paramedik karakter "Kemal Abi" ile oyunlaştırılmış web uygulaması.

- **Dizin:** `repli-qa/`
- **Temel Özellikler:**
  - Kesin JSON sözleşmesi ve geliştirme öncesi kabul eşikleri (`SPEC.md`), hayati durumda 112 yönlendirme recall = %100
  - 25 klip, 18'inde Türk Kızılay / Kızılay Akademi resmi videoları (YouTube gömme), CPR metronomu, sesli okuma
  - 49 soruluk altın eval seti, `eval_report.md`, 18 birim testi (katalog dışı ID, zaman aşımı → fallback)
  - Oyun modları: Sor, Görev Modu (22 senaryo), Ritim Testi (kalp masajı ritmi); XP, rütbe ve rozetler
  - Diferansiyel eval (`--compare`) ile iki LLM'i aynı sette kıyaslama
- **Kurulum (3 Komut):**
  ```bash
  cd repli-qa
  python src/server.py                     # http://127.0.0.1:8000
  python src/eval.py --strict              # altın set → eval_report.md
  ```
