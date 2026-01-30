# 🛠️ Discord Server Cloner (v2.0)

**Discord Server Cloner**, Manifest V3 mimarisi kullanılarak geliştirilmiş, bir Discord sunucusunun tüm yapısını (kanallar, roller, izinler) başka bir sunucuya kopyalamanızı sağlayan gelişmiş bir tarayıcı eklentisidir.

---

## ✨ Özellikler / Features

* **Tam Yapı Kopyalama:** Roller, kategoriler ve kanallar (metin, ses, duyuru vb.) tüm hiyerarşisiyle aktarılır.
* **Gelişmiş İzin Eşleştirme:** Rollerin kanal bazlı özel izinleri (permission overwrites) otomatik olarak hedef sunucuya uyarlanır.
* **Akıllı Temizlik:** "Delete Target First" seçeneğiyle, klonlama başlamadan önce hedef sunucudaki tüm mevcut kanalları ve rolleri temizler.
* **Otomatik Kimlik Doğrulama:** `content.js` aracılığıyla aktif Discord sekmenizden token bilginizi otomatik olarak çekebilir.
* **Rate Limit Yönetimi:** Discord API sınırlarına takılmamak ve ban riskini azaltmak için ayarlanabilir milisaniye (ms) gecikmesi sunar.
* **Çift Dil Desteği:** Türkçe ve İngilizce arayüz seçeneği mevcuttur.

---

## ⚠️ Önemli Uyarı / Disclaimer

> **Türkçe:** Bu eklenti Discord'un Hizmet Şartlarına (ToS) aykırı olabilir. Self-bot benzeri işlemler yaptığı için hesabınızın askıya alınma riski bulunmaktadır. Bu aracın kullanımından doğacak tüm sorumluluk kullanıcıya aittir.
> **English:** This extension may violate Discord's Terms of Service. Using this tool involves risks such as account suspension. The user assumes all responsibility for any consequences arising from its use.

---

## 🚀 Kurulum / Installation

1. Repoyu bilgisayarınıza indirin ve klasöre çıkartın.
2. Tarayıcınızda (Chrome/Brave/Edge) `chrome://extensions/` sayfasını açın.
3. **Geliştirici Modu (Developer Mode)** seçeneğini aktif hale getirin.
4. **Paketlenmemiş öğe yükle (Load unpacked)** butonuna basarak projenin bulunduğu klasörü seçin.

---

## 🛠️ Teknik Detaylar / Technical Details

* **Model:** Manifest V3
* **İzinler:** `activeTab`, `storage`, `scripting`, `cookies`
* **Dosya Yapısı:**
* `background.js`: Klonlama işleminin arka plan mantığını (fetch döngüleri, gecikmeler) yönetir.
* `content.js`: Discord sekmesinden token yakalama işlemini yapar.
* `popup.html/js`: Kullanıcı arayüzünü ve risk onay mekanizmalarını kontrol eder.



---

## ⚖️ Lisans / License

Bu proje **GNU General Public License v3.0** ile lisanslanmıştır. Daha fazla bilgi için `LICENSE` dosyasına göz atabilirsiniz.

---

## 👨‍💻 Geliştiriciler / Credits

* **Zywexx** - [GitHub](https://github.com/Zywexx)
* **Team 787**
