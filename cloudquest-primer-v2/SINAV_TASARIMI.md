# Sizinle Uyumlanan Sınav Tasarımı (`SINAV_TASARIMI.md`)

> **Tasarım İlkesi:** Sabit tek soruluk klasik sınavlar tanım ezberini ödüllendirir. Tıpkı *The Primer*'ın oyuncunun karar profiline uyumlanması gibi, bu 1 sayfalık kapalı kitap klasik vize sorusu da öğrencinin **kendi seçtiği mimari karara göre dallanır**; seçtiği dalın doğurduğu mühendislik bedelini savunmasını ister.

---

## Kapalı Kitap Klasik Vize Sorusu (Süre: 35 dk · 100 Puan)

### Senaryo: "Acil Triyaj Primer'ı — `v1` Kuraldan `v2` ONNX Modele Geçiş"
Bir tıp fakültesi simülasyon uygulamasında (`v1`), öğrencinin vaka ekranında zorlandığına `karar_suresi > 30 sn VE yanlis_sayisi >= 2` sabit kuralıyla karar veriliyor ve ipucu açılıyordu. Ekip `v2` sürümünde 6 davranışsal özellikten olasılık üreten küçük bir `sklearn` lojistik regresyon modeli eğitti, `model.onnx` formatına çevirdi ve eğitim kümesinde **%96 doğruluk** raporlayarak modeli doğrudan `huggingface.co/ekip/triyaj/resolve/main/model.onnx` adresinden tüm öğrencilere açtı.

Sabah iki kriz patlak verdi:
1. Web arayüzündeki (`onnxruntime-web`) olasılıklar, veri bilimcinin Python betiğindeki olasılıklardan **0.18** kadar sapıyor; ancak geçen haftadan kalan 20 adımlık E2E test süiti **yeşil (PASS)** görünüyor.
2. İpucu açılan öğrenciler vaka sınavını daha hızlı bitiriyor ama gerçek klinik muhakeme puanları `v1`'e göre **%22 düşüyor**.

### Sorular (Önce Dalınızı Seçin, Sonra Yanıtlayın)

**Adım 0 — Uyarlamalı Mimari Dal Seçimi *(Puanlanmaz, aşağıdaki yanıtlarınızın bağlamını belirler)*:**
Sistemi kurtarmak için modeli nerede çalıştıracaksınız? **Birini seçin:** **(Dal A)** Tarayıcı içi `onnxruntime-web` · **(Dal B)** Kendi sunucunuzda Python API.

1. **Test Kahini, Diferansiyel Test ve Hata Toleransı (30p):**
   Python ile Web arasındaki `0.18` sapmayı yakalamak için **Test Kahini (*Test Oracle*)** olarak hangi ortamı seçersiniz, **300 girdilik diferansiyel testi** nasıl kurarsınız ve kabul koşulunu neden `p_web == p_python` yerine `|p_web - p_python| <= 1e-4` şeklinde yazarsınız? Sapmanın `1e-6` değil de `0.18` çıkmasının en olası sözleşme (*contract*) hatası nedir?
2. **Karakterizasyon Testi vs. Regresyon Testi (25p):**
   Geçen haftaki 20 adımlık E2E regresyon testi neden yeşil kaldı? `v1`'deki mevcut davranışı bozmadan `v2`'yi devreye alırken **karakterizasyon testi** ile **regresyon testi** arasındaki görev farkını bu senaryo üzerinden açıklayın.
3. **Doğrulama (*Verification*) vs. Geçerleme (*Validation*) (25p):**
   Modelin `%96` eğitim doğruluğu ve `<= 1e-4` ONNX paritesi sağlamasına rağmen öğrencilerin klinik muhakemesinin `%22` düşmesini *Verification* ve *Validation* ayrımıyla açıklayın. `resolve/main/` bağlantısının yarattığı üretim riskini ve seçtiğiniz **Dal (A veya B)** altında **Shadow → Canary → Rollback** akışını nasıl kuracağınızı yazın.
4. **Seçtiğiniz Dala Özel Ödünleşim (*Trade-off*) Savunması (20p):**
   Seçtiğiniz dalda *(Dal A veya Dal B)* **(i) ağ gecikmesi/çevrimdışı çalışma**, **(ii) KVKK/verinin cihazdan çıkması** ve **(iii) modelin gizliliği / tersine mühendislik (REA)** üçlüsünden hangisini feda ettiniz? Neden bu feragat bu problem için doğrudur?

---

## Beklenen Temel Kavramlar ve Çeldiriciler (Değerlendirme Anahtarı)

- **Beklenen Öz Kavramlar:**
  - *Diferansiyel Test & Oracle:* `sklearn`/`onnxruntime` Python çıktısının referans kahin (*oracle*) alınıp sabit sözleşmeli (`config.json` özellik sırası/ölçekleme) 300 sınır+rastgele girdi üzerinde karşılaştırılması; IEEE-754 `float64 → float32` yuvarlama farkı nedeniyle `1e-4` hata toleransı kullanılması; `0.18` gibi büyük farkın kayan nokta değil **özellik sırası kayması veya `StandardScaler` eksikliği** olduğunun tespiti.
  - *Karakterizasyon vs. Regresyon:* Karakterizasyon testinin dokümante edilmemiş mevcut `v1` davranışını kayıt altına alması; regresyon testinin ise bilinen işlevlerin (`v1` E2E akışının) yeni değişiklikte kırılmadığını denetlemesi (yeni olasılık çıktısını denetlemediği için yalancı yeşil vermesi).
  - *Verification vs. Validation:* *Verification* ("sistemi teknik sözleşmeye uygun kurduk mu?" — ONNX paritesi, E2E geçişi); *Validation* ("doğru pedagojik problemi çözdük mü?" — aşırı ipucunun öğrenmeyi baltalaması + eğitim kümesinde değerlendirme sızıntısı). `main` yerine commit SHA sabitleme.
- **Kasıtlı Çeldiriciler (Ezber Elemesi):**
  - *"%96 eğitim doğruluğu"* → Hold-out ayrımı olmadan raporlanan doğruluk ve veri sızıntısı tuzağı.
  - *"E2E testleri yeşil"* → Yüksek kapsama yanılsaması; sayısal model çıktısı için diferansiyel test şarttır.
  - *"Dal B seçersem modelim tamamen güvende"* → Sunucuda ağırlık dosyası gizli kalsa bile sorgu-olasılık çiftleriyle *model extraction* riskinin gözden kaçırılması.

