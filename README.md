# CMD Assistant Pro 🚀

Profesyonel dark temalı, yapay zeka destekli CMD komut asistanı. Tüm Windows CMD komutlarını Türkçe ve İngilizce olarak listeler, açıklar ve kullanmanıza yardımcı olur.

## Özellikler ✨

- **150+ CMD Komutu**: Tüm önemli Windows CMD komutları
- **Çok Dilli Destek**: Türkçe ve İngilizce arayüz
- **🤖 Gelişmiş Yapay Zeka Asistan**: 
  - Akıllı intent detection (niyetini anlar)
  - Pattern matching algoritması
  - Opsiyonel OpenAI GPT entegrasyonu
  - Ne yapmak istediğinizi yazın, size uygun komutu önersin
- **Gelişmiş Arama**: Komut adı, açıklama ve kategoriye göre arama
- **Kopyalama Özelliği**: Tek tıkla komutları kopyalayın
- **BAT Dosyası İndirme**: Komutları .bat dosyası olarak indirin
- **Dark Tema**: Göz yormayan profesyonel tasarım
- **Kategori Filtreleme**: Dosya Yönetimi, Ağ, Sistem, vb.
- **Responsive Tasarım**: Her ekran boyutunda mükemmel görünüm

## Kurulum 📦

### Gereksinimler
- Node.js (v14 veya üzeri)
- npm
- (Opsiyonel) OpenAI API Key - Gelişmiş AI için

### Adımlar

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. **(Opsiyonel) OpenAI API Key Ayarlayın:**
   - [OpenAI Platform](https://platform.openai.com/api-keys) adresinden API key alın
   - `.env` dosyası oluşturun (`.env.example` dosyasından kopyalayın)
   - API key'inizi `.env` dosyasına ekleyin:
   ```
   OPENAI_API_KEY=your-api-key-here
   ```
   - **NOT**: API key olmadan da çalışır, local smart AI kullanır

3. Sunucuyu başlatın:
```bash
npm start
```

4. Tarayıcınızda açın:
```
http://localhost:3000
```

## Kullanım 💡

### Komut Arama
- Arama kutusuna komut adı veya ne yapmak istediğinizi yazın
- Sonuçlar anında filtrelenir

### AI Komut Önerisi
1. Arama kutusuna Türkçe veya İngilizce ne yapmak istediğinizi yazın
2. "Komut Öner" butonuna tıklayın
3. Size özel komut önerileri görün

**🤖 Yapay Zeka Özellikleri:**
- **Intent Detection**: "dosyaları listele" → Otomatik olarak `dir` komutunu anlar
- **Pattern Matching**: Farklı ifadeleri eşleştirir
- **Smart Scoring**: En uygun komutları önceliklendirir
- **OpenAI GPT (Opsiyonel)**: API key varsa GPT-3.5 kullanır

Örnekler:
- "dosya listele" → `dir` komutu önerilir
- "ip adresimi göster" → `ipconfig` önerilir
- "ağ bağlantısını test et" → `ping` önerilir
- "çalışan programları göster" → `tasklist` önerilir
- "sistem bilgilerini göster" → `systeminfo` önerilir

### Kategori Filtreleme
- Üstteki kategori butonlarını kullanarak komutları filtreleyin
- Tümü, Dosya Yönetimi, Ağ, Sistem, vb.

### Komut Detayları
- Bir komut kartına tıklayarak detaylı bilgi görün
- Söz dizimi, açıklama ve örnekleri inceleyin
- Örnekleri kopyalayın veya indirin

### BAT Dosyası İndirme
- Komut kartlarındaki "İndir" butonuna tıklayın
- Veya detay sayfasından "BAT Dosyası İndir"e tıklayın
- Komut otomatik olarak .bat dosyası olarak indirilir

## Klavye Kısayolları ⌨️

- `Ctrl + F` veya `/` - Arama kutusuna odaklan
- `ESC` - Modal'ı kapat

## Proje Yapısı 📁

```
CMD/
├── public/
│   ├── index.html      # Ana sayfa
│   ├── styles.css      # Dark tema stilleri
│   └── app.js          # Frontend JavaScript
├── server.js           # Express backend
├── commands.json       # CMD komutları veritabanı
├── package.json        # Node.js bağımlılıkları
└── README.md          # Bu dosya
```

## API Endpoints 🔌

### GET /api/commands
Tüm komutları döndürür

### GET /api/search?q=query&lang=tr
Komutları arar
- `q`: Arama sorgusu
- `lang`: Dil (tr/en)

### POST /api/suggest
Yapay zeka komut önerisi
```json
{
  "text": "dosya listele",
  "lang": "tr"
}
```

## Teknolojiler 🛠️

- **Backend**: Node.js, Express.js
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **İkonlar**: Font Awesome 6
- **Tasarım**: Custom Dark Theme

## Geliştirme 👨‍💻

Geliştirme modunda çalıştırmak için:

```bash
npm install -g nodemon
npm run dev
```

## Lisans 📄

MIT License

## Katkıda Bulunma 🤝

1. Fork edin
2. Feature branch oluşturun (`git checkout -b feature/amazing`)
3. Commit edin (`git commit -m 'Add amazing feature'`)
4. Push edin (`git push origin feature/amazing`)
5. Pull Request açın

## İletişim 📧

Sorularınız için issue açabilirsiniz.

---

**CMD Assistant Pro** ile Windows komut satırında uzman olun! 🎯
