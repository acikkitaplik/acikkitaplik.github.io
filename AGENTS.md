# Açık Kitaplık yayın kuralları

Bu depoda kitap araştıran, hazırlayan, inceleyen veya yayımlayan her ajan ve katkıcı bu kuralları uygular. Yayın dili Türkçedir. Kod, betik ve teknik dosya adları İngilizcedir. Eser ve yazar adlarında özgün Türkçe yazım korunur.

## 1. Adayı seç

- Mevcut katalogda ve bekleyen işlerde yazar, alternatif ad, yazım ve başlık varyantlarını kontrol et. Aynı kitabı ikinci kez ekleme. Aynı adlı tek öyküyü kitapla karıştırma.
- Metni bağımsız arşivlerden ara.
- Yalnızca Latin harfli, özgün dili korunmuş, eksiksiz Türkçe kitapları kabul et. Bağımsız kitap olarak yayımlanmış tiyatro eserleri ve bütün şiir veya öykü kitapları uygundur.
- Tek öykü, tek şiir, alıntı, örnek bölüm, eksik cilt, yarım tefrika, sonradan oluşturulmuş seçki, özet, kısaltma, uyarlama, sadeleştirme ve günümüz Türkçesiyle yeniden yazım yayımlama. Tıpkıbasımları ve eski harfli taramaları ayrı araştırma listesinde tut.
- Kararı eser adına göre değil, incelenen nüshaya göre ver. Sadeleştirilmiş bir baskıyı ayırdıktan sonra aynı eserin özgün dilli başka bir nüshasını araştır.

## 2. Hakları ve baskıyı doğrula

- Yazarı, eser adını, ilk yayım tarihini, kullanılan nüshayı, varsa çevirmeni ve editör katkılarını doğrula. ISBN varsa rakamlarını, baskı yılını ve kitap eşleşmesini denetle. Başka bir baskının ISBN’sini dijital kitaba verme. ISBN öncesi baskılara numara uydurma.
- Özgün metnin, çevirinin, çevriyazının, notların, görsellerin ve yazı tiplerinin yeniden dağıtım koşullarını ayrı ayrı incele. Türkiye ve barındırmanın gerçekleştiği ülkedeki durumu hesaba kat. İnternette okunabilmesi veya indirilebilmesi izin kanıtı sayılmaz. Yazılımın GPL lisansı kitapları kapsamaz.
- Kaynak URL’si, kurum, yayınevi, ISBN, hak dayanağı, karşılaştırılan sayfalar, düzeltmeler ve açık sorular editörde veya Git dışında özel araştırma kaydında kalır. Ham taramaları, kontrol tablolarını ve taslakları depoya ekleme.
- Zorunlu atıf ya da lisans bildirimini silme. Koşulları bu yayın biçimiyle bağdaşmayan nüshayı beklet ve uygun başka nüsha ara. Mevcut yasal bildirimleri koru.

## 3. Metni hazırla

- İçindekileri, ilk ve son satırları, bölüm ve cilt sırasını, geçişleri, şiir dizelerini ve sahneleri güvenilir nüshayla karşılaştır. Atlanmış, yinelenmiş veya başka bölüme karışmış parçaları kontrol et. Aynı eserin farklı sürümlerini gelişigüzel birleştirme.
- OCR çıktısını her sayfanın görüntüsüyle denetle. Üst ve alt bilgiler, sayfa numaraları, yinelenen başlıklar ve satır sonu tirelerini ayıkla. Tarihî imlayı, tamlamaları, diyalogları, paragraf ve kıta düzenini koru. Eksik sözcük veya dizeleri tahminle tamamlama.
- Yazara ait önsöz, ithaf, son söz ve doğrulanmış dipnotları koru. Sonradan eklenmiş editör önsözü, sözlük, açıklama, reklam, filigran ve baskı künyesini taşıma. Çıkarılan notun metindeki işaretini de kontrol et.
- Bir yayınevi veya kurum adının yazarın kendi anlatısında geçmesi, o cümleyi silme gerekçesi değildir.

## 4. Okura sunulan dosyaları denetle

- Yazar ve eser adını göster. Kapakta, iç kapakta, künyede, içindekilerde, dipnotlarda, EPUB üstverisinde, çevrimiçi okuma metninde, katalogda ve kitap sayfasında kaynak baskı, referans baskı, yayınevi, ISBN, arşiv adı, indirme adresi veya “şuradan alınmıştır” türü ek açıklama kullanma. EPUB içindeki OPF, XHTML ve varsa NCX dosyalarını da denetle.
- Kitap sayfasında yalnızca **Oku** ve **EPUB indir** seçeneklerini sun. PDF araştırma içindir. Kitap PDF’sini yayımlama veya indirme düğmesi ekleme.
- Aynı düzeltilmiş metinden akışkan EPUB 3 ve çevrimiçi HTML üret. Ortak kapak şablonunu kullan. Dil, başlık, yazar, benzersiz kimlik, sürüm, kelime sayısı, içindekiler ve iç bağlantıları kontrol et.
- Yayın dosyaları `static/books/<id>-<rev>.epub`, `static/books/<id>-<rev>.html`, `static/covers/<id>.jpg` ve `static/books/catalog.json` kaydıdır. Güncellemede kimliği koru, sürümü artır ve eski sürümün dosyalarını kaldır.

## 5. Yayımla ve doğrula

1. Haklar, metin bütünlüğü, temizlik ve EPUB denetimlerinde açık sorun varsa yayını beklet. Diğer uygun kitaplarla devam et.
2. Her yeni veya değişen EPUB’u EPUBCheck ile doğrula. Hata ve uyarıları gider. EPUBCheck metnin doğruluğunu veya tamlığını kanıtlamaz.
3. `npm run build` ve ardından `npm run check:site` çalıştır. Kapak, bölüm geçişleri, içindekiler, dipnotlar, ilk ve son sayfaları hem EPUB hem okur görünümünde denetle.
4. Yayın yetkisi verildiğinde doğrulanan kitapları hazır oldukça gönder. Yalnızca ilgili dosyaları işleme al. Paralel çalışanların değişikliklerini koru. Geçmişi yeniden yazma.
5. GitHub Pages dağıtımının başarılı olduğunu, canlı katalog kaydını, kitap sayfasını, kapağı, HTML ve EPUB erişimini kontrol et. İndirilen EPUB’u doğrulanan yerel dosyayla karşılaştır. Canlı kontrol tamamlanmadan “yayında” deme.
6. Sonuçta kitap bağlantısını, yapılan düzeltmeleri ve doğrulamanın sınırlarını bildir. İncelemede kalanları ve nedenlerini özel araştırma kaydına işle.
