# CloudQuest — Personalized Cloud Computing Learning Platform

> **Mobile-First Interactive Educational Platform for Cloud Computing, Backend Engineering, and System Architecture**  
> *Developed as an Individual Software Engineering Course Project*

[![React](https://img.shields.io/badge/React-19.3-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-blue?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Cypress](https://img.shields.io/badge/Cypress-E2E%20Passed-17202c?logo=cypress&logoColor=white)](https://www.cypress.io/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 📌 1. Proje Özeti ve Amacı (Project Overview)

**CloudQuest**, yazılım mühendisliği öğrencilerine ve yeni başlayan geliştiricilere dağıtık sistemler, bulut mimarisi ve arka uç mühendisliğini **pasif video izletmek yerine interaktif kriz yönetimi (Incident Triage), mimari trade-off analizi ve Sokratik sorgulama** metodolojileriyle öğreten kişiselleştirilmiş bir eğitim platformudur.

Platform, statik dökümantasyonlar yerine öğrencinin doğrudan bir **Cloud Reliability Engineer / Solutions Architect** rolünü üstlenerek canlı telemetri verileri üzerinden karar vermesini sağlar.

---

## 🎮 2. Temel Fonksiyonel Özellikler

### 1. Seviye Tespit & Kişiselleştirilmiş Parkur (Onboarding & Diagnostic Quiz)
- Kullanıcı hedeflerini (Cloud Computing, Backend Engineering, System Design, DevOps) ve günlük çalışma süresini belirler.
- 3 soruluk seviye tespit quizi ile öğrencinin başlangıç seviyesini (Beginner, Intermediate, Advanced) tespit eder.
- Deterministik kurallarla dinamik bir öğrenme parkuru haritası üretir.

### 2. Canlı Olay Yönetimi Senaryoları (Incident Triage Scenarios)
1. **Realistic Traffic Spike (15x Trafik Patlaması):**
   - Senaryo: E-ticaret platformunda %1500 trafik artışı, p99 gecikmesi 4200ms, CPU %94.
   - Karar A: Hızlı yatay ölçekleme (Horizontal scaling).
   - Karar B: Statik varlıklar ve API için CDN + Redis önbellekleme (Optimal yol).
   - Karar C: Rate limiting / Graceful degradation.
   - Karar D: Veri tabanı dikey ölçekleme (Anti-pattern).
2. **Cloud Storage Security & IAM:**
   - Senaryo: Public erişime açık bucket ihlali, sızan müşteri faturaları ve IAM least-privilege yetkilendirme.
3. **Monolith to Microservices Decomposition:**
   - Senaryo: Strangler Fig Pattern ile monolitik ödeme servisinin mikroservise taşınması ve Saga/CQRS desenleri.
4. **Database Failover & High Availability:**
   - Senaryo: Connection pool tükenmesi, read-replica yönlendirmesi ve Circuit Breaker mekanizması.

### 3. Sokratik Düşünme & Trade-off Analizi
- Seçilen her opsiyonda **Latency (Gecikme), Cost (Maliyet), Consistency (Tutarlılık)** ve **Operational Burden (Operasyonel Yük)** trade-off'ları görselleştirilir.
- Kullanıcıya anında cevap vermek yerine *"Önbellek süresini (TTL) 1 saate çıkarırsan kullanıcı profil güncellemelerinde ne gibi tutarsızlıklar yaşanır?"* gibi Sokratik sorularla mimari düşünme pratiği yaptırılır.

### 4. Dinamik Beceri Haritası (Skill Map & Knowledge Gap Tracker)
- Kategori bazında ustalık yüzdeleri (Mastery Score).
- Doğruluk oranı ve ipucu kullanım metrikleri.
- Tespit edilen bilgi açıklarını (Knowledge Gaps) listeleyen ve doğrudan eksik alana yönlendiren *"Review Weak Areas"* butonu.

### 5. Kullanılabilirlik Laboratuvarı (Usability Lab & SUS)
- System Usability Scale (SUS) standartlarına uygun 5 soruluk kullanılabilirlik testi.
- Senaryo deneyim geribildirimi ve tam JSON çıktısı alma imkanı.

---

## 🏗️ 3. Mimari ve Teknoloji Yığını

| Katman | Teknoloji / Kütüphane | Amaç |
| :--- | :--- | :--- |
| **Frontend** | React 19 + TypeScript | Reaktif bileşenler, katı tip güvenliği |
| **Build & Tooling** | Vite 8 + ESNext | Hızlı HMR ve optimize üretim paketi |
| **Görselleştirme** | Pure SVG Architecture Engine | Canlı veri akış animasyonlu mimari diyagramı |
| **Durum & Saklama** | LocalStorage Service | Oturum devamlılığı ve sıfırlanabilir öğrenci profili |
| **Test Otomasyonu** | Cypress 13+ (E2E) | 12 aşamalı kullanıcı yolculuğunun uçtan uca testi |
| **Tasarım Dili** | Custom Modern Dark CSS | Mobil öncelikli, cam morfizmli (glassmorphism) koyu tema |

---

## 🧪 4. Cypress E2E Test Kapsamı

`cypress/e2e/cloudquest_learning_journey.cy.js` dosyasında tanımlı test senaryosu aşağıdaki 12 adımı doğrular:
1. `onboarding-screen` görünürlüğü ve form girdileri.
2. 3 aşamalı Seviye Tespit Quiz yanıtlaması.
3. Kişiselleştirilmiş öneri parkurunun yüklenmesi.
4. Dashboard kontrol paneli ve önerilen senaryoya geçiş.
5. Senaryo çalışma alanı ve telemetri metrikleri.
6. Sokratik ipucu çekmecesinin açılıp ipucu sayacının artması.
7. Doğru mimari kararın (CDN + Cache) seçimi ve trade-off paneli.
8. Sokratik düşünme sorusunun cevaplanması.
9. Beceri Haritası (Skill Map) ustalık oranlarının güncellenmesi.
10. Senaryo kütüphanesinde filtreleme yapılması.
11. Kullanılabilirlik Laboratuvarı form doldurma ve JSON export.
12. Dashboard'a dönüş ve kalıcı skor durumunun doğrulanması.

---

## 💻 5. Yerel Kurulum ve Çalıştırma

### Gereksinimler
- Node.js >= 18.0.0
- npm >= 9.0.0

### Adımlar

```bash
# 1. Projeyi klonlayın
git clone https://github.com/Efe565/Gercekleme-ve-test.git
cd Gercekleme-ve-test/cloudquest

# 2. Bağımlılıkları yükleyin
npm install

# 3. Geliştirme sunucusunu başlatın
npm run dev

# 4. Cypress E2E testlerini ve video kaydını çalıştırın
npm run cypress:run
```

---

## 📸 6. Ekran Görüntüleri ve Video

Test koşusuna ait 14 aşamalı sunum ekran görüntüleri `CloudQuest_Screenshots/` klasöründe yer almaktadır:
- **01_onboarding_welcome.png**: Profil oluşturma ve hedef seçimi
- **02_diagnostic_quiz.png**: Seviye tespit quizi
- **05_personalized_track.png**: Kişiselleştirilmiş parkur
- **07_scenario_workspace.png**: Canlı topoloji ve telemetri
- **09_decision_feedback.png**: Mimari trade-off analizi
- **11_skillmap_view.png**: Beceri haritası ve bilgi açıkları

Canlı test koşusu kaydı [CloudQuest_Cypress_Test_Run.mp4](./CloudQuest_Cypress_Test_Run.mp4) dosyasında mevcuttur.
