# Açık Kitaplık

Türkçe kitapları tarayıcıda okumak ve EPUB olarak indirmek için statik bir site. Aynı depodaki editör PDF ve EPUB dosyalarını tarayıcıda işler. İki uygulama da yalnızca statik dosyalarla çalışır.

## Okur sitesi

Node.js 24 ve npm gerekir. İlk kurulumda `npm ci`, geliştirme sırasında `npm run dev` çalıştırın. [Geliştirme sunucusunu açın](http://127.0.0.1:5173/). Okur sitesi Python veya veritabanı gerektirmez.

Üretim çıktısını [yerelde önizlemek](http://127.0.0.1:8000/) için aşağıdaki komutları çalıştırın.

```sh
npm run build
npm run check:site
npm run preview
```

## GitHub Pages

1. GitHub deposunda **Settings → Pages → Build and deployment** altında **GitHub Actions** seçin.
2. Editörde onaylanan her kitap için `static/books/` altındaki `catalog.json`, sürümlü HTML ve EPUB dosyalarını birlikte Git’e ekleyin. Kaldırılan sürümlerin silinmesini de aynı değişikliğe dahil edin.
3. Varsayılan dala (`main` veya `master`) gönderildiğinde [Pages iş akışı](.github/workflows/pages.yml) okur sitesini derler, kataloğu denetler ve yalnızca kökteki `dist/` klasörünü yayımlar. Depo alt yolları desteklenir.

Herkese açık depoda editörün kaynak kodu da görünür. Özel belgeleri, erişim bilgilerini ve taslakları depoya eklemeyin. Bir kitabı katalogdan kaldırmak Git geçmişindeki kopyaları silmez.

## Tarayıcı editörü

`npm run build` okur sitesini `dist/`, editörü `dist/editor/` altında üretir. `npm run preview` ile [yayın atölyesini](http://127.0.0.1:8000/editor/) açın. Yalnızca editörü denemek için `npm run studio` kullanabilirsiniz. Bu komutun adresi [127.0.0.1:8001/editor/](http://127.0.0.1:8001/editor/).

PDF.js, Tesseract.js, Türkçe OCR modeli ve örnek PDF aynı statik pakettedir. Python, bir API sunucusu veya harici OCR servisi gerekmez. İlk açılışta HTTPS veya localhost üzerinden yükleyin. “Çevrimdışı kullanıma hazır” mesajından sonra bağlantıyı kesebilirsiniz. Kurulum destekleyen tarayıcılarda uygulamayı ana ekrana ekleyebilirsiniz.

## Lisans

Bu projenin yazılımı [GNU GPL sürüm 3](LICENSE) (`GPL-3.0-only`) kapsamında sunulur. Kitaplar, EPUB ve HTML metinleri, görseller, yazı tipleri ve üçüncü taraf bileşenler kendi hak ve lisans koşullarına tabidir.

## Bir kitabı hazırlama

Araştırma ve yayın için [ortak yayın kurallarını](AGENTS.md) izleyin.

1. **Editör masası** üzerinden [üç sayfalık örnek PDF](studio/public/sample.pdf) ile dene ya da bir PDF veya EPUB aç. Sınır 100 MB ve 1000 sayfadır. Metin katmanı olmayan sayfalarda Türkçe OCR otomatik çalışır. Bozuk bir metin katmanı varsa tüm sayfalarda OCR seçeneğini kullan.
2. **Temizlik** ekranında olası dipnotları, tekrar eden üst ve alt bilgileri, sayfa numaralarını ve önsözleri incele. Tek blok, kategori veya sayfa aralığı çıkarabilirsin. Birden çok sayfaya uzanan önsöz için ilk ve son PDF sayfa numarasını seç. Aralık işlemi içindeki her bloğu etkiler. Bul ve değiştir işlemi tüm kitapta birebir metin eşleştirir.
3. **Metin** ekranında PDF görüntüsü ile dizgiyi karşılaştır. Gözü kapatılan bloklar dışa aktarılmaz. Metinde imleci konumlandırıp makasla böl veya önceki blokla birleştir. Sayfa sonunda bölünen bir paragrafın ikinci parçasını "Önceki paragrafın devamı" olarak işaretleyebilirsin. Başlığı "Bölüm başlığı" yaparsan içindekilere girer. Şiirlerde dize sonlarını elle kontrol et.
4. **Dipnotlar** varsayılan olarak yalnızca taslakta kalır. Metin ekranında her dipnotu özgün baskıyla karşılaştır. Yazara aitse **Yazar** seç, baskı ve sayfa gibi bir dayanak gir ve doğrulama kutusunu işaretle. Metin, dayanak veya künye değişirse yeniden doğrula. Haklar ekranındaki genel karar tek başına dipnot eklemez. Çıkarılan dipnotun aynı sayfadaki eşleşen işareti de kaldırılır (`[1]` veya `¹`). Farklı sayfalardaki, yinelenen ve diğer biçimlerdeki işaretleri elle denetle.
5. **Dizgi ve önizleme** ekranında Açık Kitaplık kapağını ve kitap sayfalarını incele. Başlık, yazar ve tür bilgilerini Yayın sekmesinden değiştir. Editör her EPUB 3 dosyası için 1200 × 1800 piksel kapak, iç kapak ve bağlantılı içindekiler oluşturur. Ortak dizgide Source Serif 4, bölüm başlıkları, ilk paragraf, alıntı, şiir, ayraç ve dipnotlar için ortak stiller kullanılır. Kitaba özel değişiklikleri **Standart dizgiye dön** ile sıfırlayabilirsin. Okuyucular kendi yazı tipi ve boyut tercihlerini uygulayabilir. Kaynak baskının görselleri, tabloları ve sabit sayfa düzeni otomatik taşınmaz.
6. **EPUB indir** ile taslağı denetle. Her sayfayı inceledikten sonra **Yayın** ekranında kaynak baskıyı ve hak dayanağını yaz. Kaynak ve baskı bilgilerini editörde tut. Yayın paketinde kaynak künyesi bulunmadığını doğrula. Zorunlu bildirimlerle bağdaşmayan bir nüshayı yayımlama. Hak incelemesindeki her bölüm için kararını kaydet ve gerektiğinde dayanağını belirt. Özgün eser, çeviri, sadeleştirme ve sonradan eklenmiş içeriklerin haklarını ayrı incele. [Kültür ve Turizm Bakanlığı koruma sürelerini açıklıyor.](https://telifhaklari.ktb.gov.tr/TR-332373/telif-hakki-kac-yil-sureyle-korunur.html) Sistem hak doğrulamasını editör beyanına bırakır.
7. **Yayın paketini indir** ile onaylanan sürümün EPUB, HTML ve `entry.json` dosyalarını ZIP içinde indir. Yayınlamak için sürümlü iki dosyayı `static/books/` içine koy ve `entry.json` içindeki nesneyi `catalog.json` dizisine ekle. Aynı kimlikli eski kaydı ve dosyalarını kaldır. Taslaklar ve doğrulama notları pakete girmez.

[Dipnotu tutan EPUB](docs/sample-with-footnotes.epub) ve [dipnotu temizlenmiş EPUB](docs/sample.epub) deneme metniyle hazırlanmıştır.

## PDF metin denetimi

Yeni PDF aktarımında editör, kenardaki sayfa numaralarıyla tekrarlanan numaralı üst ve alt bilgileri paragraf birleştirmeden önce ayırır. Çıkarılan blokları **Temizlik** ekranından geri ekleyebilirsin. Büyük baş harfler metin katmanındaki konumlarına göre ilk satıra bağlanır. Yalnız duran `***` ve `⁂` işaretleri bölüm ayracı olarak korunur. Taranmış sayfalarda OCR metninin dizgisini ve özellikle bölüm başlangıçlarını gözden geçir. Mevcut taslaklara otomatik olarak yeniden aktarım uygulanmaz.

## Kayıt ve yedekleme

Taslaklar, PDF veya EPUB kaynak metni, ilk aktarım ve son 20 eski kayıt IndexedDB içinde saklanır. Otomatik kayıt yaklaşık bir saniye bekler. Kayıtlar tarayıcı profiline, alan adına ve porta bağlıdır. İki sekmede aynı projeyi düzenlerken eski sürümün üzerine yazılması engellenir.

Site verileri silinirse taslaklar da silinir. Özgün dosyaları saklayın ve EPUB çıktısını düzenli indirin. EPUB, proje geçmişini ve hak inceleme kayıtlarını içermez. Eski Python aracının SQLite verileri ayrı kalır ve tarayıcıya otomatik aktarılmaz.

## Doğrulama

```sh
npm ci
npm run build
npm run check:site
java -jar /path/to/epubcheck.jar docs/sample.epub
java -jar /path/to/epubcheck.jar docs/sample-with-footnotes.epub
```

[EPUBCheck](https://www.w3.org/publishing/epubcheck/) çıktı yapısını kontrol eder. Dizgi hataları ve metin doğruluğu için kaynak karşılaştırması gerekir. Denetleyici yayın sırasında kendiliğinden çalışmaz.

[Arayüz görselleri ve üretim istemleri](docs/artwork.md) ayrı dosyada yer alır. Örnek PDF’nin font lisansı [OFL](studio/public/OFL.txt) dosyasındadır.

