# Veri Sözlüğü (`data/oturumlar.csv`)

Bu belge, **CloudQuest (The Primer v2)** kapsamında gerçek kullanıcı oturumlarından (**Veri Toplama Modu**) ve tohumlu sentetik üreticiden elde edilen `data/oturumlar.csv` veri setinin şemasını, birimlerini ve gizlilik kurallarını tanımlar.

## 1. Gözlem Birimi (Granularity)
- **Her satır tek bir sahne kararını** (senaryo adımındaki karar ve Sokratik kavram kontrolü tamamlandığında oluşan gözlemi) temsil eder.
- Bir `oturum_id` altında oyuncunun o oturumda tamamladığı ardışık sahneler (`sahne_no = 1, 2, ...`) yer alır.

## 2. Sütun Tanımları

| Sütun Adı | Veri Tipi | Birim | Geçerli Aralık / Değerler | Rolü | Açıklama |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `oturum_id` | Metin (`string`) | — | `ses_<8_hex>` veya `syn_<4_rakam>` | Kimlik (Eğitim dışı) | Rastgele üretilen anonim oturum tanımlayıcısı. Kişisel veri barındırmaz; eğitimde özellik olarak **kullanılmaz**. |
| `kaynak` | Kategorik (`string`) | — | `gercek` \| `sentetik` | Köken (Zorunlu) | Satırın gerçek insan oturumundan mı (`gercek`) yoksa kurallı sentetik üreticiden mi (`sentetik`) geldiğini belirtir. Eğitimde özellik olarak **kullanılmaz**. |
| `sahne_no` | Tam sayı (`int`) | Adım | `1 .. 8` | Girdi Özelliği (`X[0]`) | Oturum içindeki kaçıncı karar sahnesi olduğu (`1` tabanlı). |
| `kullanici_seviyesi` | Tam sayı (`int`) | Seviye | `1`, `2`, `3` | Girdi Özelliği (`X[1]`) | Giriş tanı quizinden belirlenen öğrenci yetkinlik seviyesi (`1`: Beginner, `2`: Intermediate, `3`: Advanced). |
| `senaryo_zorlugu` | Tam sayı (`int`) | Zorluk | `1`, `2`, `3` | Girdi Özelliği (`X[2]`) | Oynanan kriz senaryosunun zorluk düzeyi (`1`: Beginner, `2`: Intermediate, `3`: Advanced). |
| `ilk_etkilesim_sn` | Ondalıklı (`float`) | Saniye (`sn`) | `0.20 .. 180.00` | Girdi Özelliği (`X[3]`) | Sahne yüklendiği andan oyuncunun ilk kez bir karar şıkkına tıkladığı ana kadar geçen okuma ve ilk tepki süresi. |
| `karar_suresi_sn` | Ondalıklı (`float`) | Saniye (`sn`) | `0.20 .. 300.00` (`>= ilk_etkilesim_sn`) | Girdi Özelliği (`X[4]`) | Sahne yüklendiği andan `Execute Decision` butonuna basıldığı ana kadar geçen toplam düşünme/bekleme süresi. |
| `sik_degistirme_sayisi` | Tam sayı (`int`) | Adet | `0 .. 20` | Girdi Özelliği (`X[5]`) | Karar onaylanmadan önce şıklar arasında yapılan fikir değiştirme (geri dönme / salınım) sayısı. İlk şık seçimi `0` kabul edilir; farklı bir şıkka her geçiş `+1` ekler. |
| `ardisik_yanlis_dal` | Tam sayı (`int`) | Adet | `0 .. 10` | Girdi Özelliği (`X[6]`) | Bu sahneden **önceki** adımlarda kesintisiz süregelen optimal-olmayan mimari karar serisi. İlk sahnede `0` başlar; doğru kararda `0`'a sıfırlanır. |
| `onceki_ipucu_sayisi` | Tam sayı (`int`) | Adet | `0 .. 20` | Girdi Özelliği (`X[7]`) | Bu sahneye gelene kadar oturumdaki **önceki** sahnelerde açılmış toplam manuel ipucu sayısı (mevcut sahnenin ipucunu içermez; veri sızıntısını önler). |
| `sokratik_mudahale_gerekli` | İkili tam sayı (`int`) | Sınıf etiketi | `0` \| `1` | Hedef (`y`) | `1`: Oyuncu bu sahnede optimal olmayan dal seçti **veya** Sokratik kavram sorusunu yanlış yanıtladı **veya** manuel ipucu açmak zorunda kaldı. `0`: Oyuncu ipucu almadan hem optimal mimari kararı verdi hem Sokratik kavram sorusunu doğru yanıtladı. |

## 3. KVKK ve Veri Gizliliği İlkeleri
1. **Sıfır Kişisel Veri (Zero-PII):** Ad, soyad, takma ad (`callsign`), e-posta, IP adresi, tarayıcı parmak izi (`User-Agent`), cihaz kimliği veya coğrafi konum **kesinlikle toplanmaz ve dışa aktarılmaz**.
2. **Rastgele Oturum Kimliği:** `oturum_id` alanı istemci tarafında kriptografik rastgele baytlardan (`ses_a1b2c3d4`) üretilir; gerçek kişiye geri döndürülemez (*irreversible anonymization*).
3. **Veri Sızıntısı (Target Leakage) Koruması:** Girdi sütunlarının (`X[0]..X[7]`) tamamı `Execute Decision` öncesinde oluşan sinyallerdir; hedef etiket (`sokratik_mudahale_gerekli`) ise adım tamamlandığında gözlenen ampirik öğrenme çıktısıdır.
