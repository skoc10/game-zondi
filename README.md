# ZONDI

Basit, hızlı ve eğlenceli bir birinci şahıs zombi hayatta kalma oyunu. Grafikler Three.js ile kutu tarzında.

**Hemen oyna:** https://skoc10.github.io/game-zondi/ — bilgisayar (klavye/fare ya da oyun kolu), tablet ve telefonda (dokunmatik) çalışır.

Deposu boş bir arabanın yanında doğuyorsun. Elinde sadece **fener** ve **levye** var. Haritadaki 5 benzin bidonundan **3'ünü** bul ve bir kaçış aracına dök: arabaya, helikoptere, uçağa ya da göldeki tekneye. Her birinin kendi sonu var! Harita **her doğuşta farklı**: köy, benzinlik, askeri üs, tesis ve diğer yerler her oyunda başka yerde. Zombiler yeşil ve kafaları dikdörtgen. Silahlı zombileri öldürüp silahlarını alabilirsin. Variller, TNT ve C4 ile hepsini havaya uçurabilirsin.

## Bölümler

1. **Benzin Bitmeden:** Deposu boş arabanın yanında fener ve levyeyle başlarsın. 3 benzin bidonunu hangi araca dökersen onunla kaçarsın; dört farklı son:
   - **Araba:** benzini dök, bin ve otoyola kaç (yol sonu).
   - **Helikopter:** askeri üsteki helikopterin deposu boş; 3 bidon dök, bin ve 35 metrenin üstüne yüksel (gökyüzü sonu).
   - **Uçak:** pistteki uçağa 3 bidon dök, pistte hızlan ve havalan (uçuş sonu).
   - **Tekne:** göldeki iskelede duran tekneye 3 bidon dök ve tekneye bin (göl sonu).
2. **Mahsur Çocuklar:** Gece, benzini dolu mavi arabanın içinde başlarsın.
   - Üç çocuk saklanıyor: **Deniz** okulda, **Ela** çiftlik ambarında saman balyalarının arasında, **Can** benzinlik dükkânında. Kapılar tahtayla çakılı.
   - Tahtaları levyeyle (3 darbe) ya da silah/patlayıcıyla kır, çocuğa **E / X** ile "Benimle gel!" de.
   - Çocuklar sırayla seni takip eder ve araca biner. Koltuk sayısı araca göre değişir (sedan/cip/pikap/helikopter 3, tank 2, motosiklet 1, uçak 0).
   - Üçünü de kuzey barikatındaki **güvenli bölgeye** götür. Biri ölürse bölüm biter.
3. **Nükleer Tesis:** Salgın kuzeydoğudaki nükleer tesiste başladı.
   - Lazerli **bilim insanları** ve zehir şişesi atan **kimyagerler** tesisi koruyor.
   - Kontrol odasındaki **Dr. Kaos** kalkanlı: önce iki mor kalkan direğini yık. Canı azalınca zombi çağırır.
   - Dr. Kaos ölünce **özel C4**'ü düşer ve reaktör kapısı açılır. C4'ü al, çekirdeğe kur (**E basılı tut**) ve **120 saniyede** reaktörden 140 m uzaklaş!
4. **İnsan Birliği:** Kampta **Yüzbaşı Defne** ile tanış. Gizli laboratuvarlardaki **Mert** ve **Nil** de birliğine katılır; yanında savaşırlar, Nil seni iyileştirir. Üç laboratuvardan demir, buz ve Kaos **DNA**'sını al, kampa dön ve baskını birlikte püskürt. Yollarda Dr. Kaos'un zombileşmiş klonları pusu kurar.
5. **Yeraltı Laboratuvarı:** Birlikle klon tesisine in. Odalar temizlendikçe kapılar açılır: DNA tüplerini topla, klon üreten yeşil tankları kır, **Dev Kaos**'u yen.
6. **Roket Üssü:**
   - Güneybatıdaki roket üssünde konsoldan fırlatma sayımını başlat. Zombiler konsola saldırır; **50 saniye** savun.
   - Kuledeki sarı asansörle rokete bin ve fırlatmayı izle.
7. **Uzay İstasyonu:**
   - Uzay istasyonunda yerçekimi düşük, pencerede Dünya görünür. Mor **uzaylılar** lazerle ateş eder, uçan **droneler** yaklaşınca patlar.
   - Her bölme temizlenince enerji kapısı açılır. Çekirdek odasındaki **Uzaylı Kraliçe** üç aşamalı: pembe kristaller kalkanını besler.
   - **Büyük final, üç son:**
     - **Zafer:** Kraliçe'yi öldür → DÜNYA KURTARILDI!
     - **Kahraman:** çekirdek odasındaki kırmızı **İMHA** konsolunda E'yi basılı tut; 45 saniyede yanaşma bölmesindeki **kaçış kapsülüne** koş. Yetişemezsen istasyonla birlikte yanarsın.
     - **Barış:** Kraliçe'nin canı çok azalınca **teslim olur**; yanına gidip E'yi basılı tutarsan anlaşırsın. İstersen işini bitirebilirsin.
8. **Ay Yüzeyi:** Düşük yerçekiminde **Ay arabasıyla** beş kraterden Ay kristali topla, üssün jeneratörünü çalıştır ve mağarayı aç. Canlıların bir kısmı dost (deniz yıldızı, hava solucanı, yavru ahtapot: E ile sevince hediye verirler), bir kısmı düşman (Ay akrebi, ruh kemirgesi).
9. **Ay Mağarası:** **Silikon Ahtapot**'u Kaos'un çipi yönetiyor. Pembe kristalleri kır, sonra çipe ateş et: ahtapot özgür kalır ve **Kozmik Kaos**'a karşı sana yardım eder (**Ay Dostluğu** sonu).

Bölüm sonundaki ekranda kaç sonu bulduğun yazar (8 son).

### Hayatta Kal (bağımsız, sonsuz mod)

Ana menüdeki **HAYATTA KAL** her zaman açıktır, bölüm sırasından bağımsızdır. Amaç olabildiğince uzun hayatta kalmak; en uzun süre rekor olarak saklanır.

- **Açlık ve susuzluk** sürekli düşer (koşarken daha hızlı). Biri sıfırlanınca can gider; 25'in altında dayanıklılık yavaş dolar.
- **Avlan:** Meralarda geyik sürüleri otlar. Yaklaşınca, koşunca ya da silah sesi duyunca kaçarlar; sessizce yaklaş. Gövdeden 2, kafadan 1 vuruş. Vurulan geyikten 2 çiğ et düşer.
- **Pişir ve ye:** Çiğ eti kamp ateşinde **E basılı tutarak** pişir, **H** (kolda D-pad ◄) ile ye. Pişmiş et iyi doyurur; çiğ et az doyurur ve midene dokunur.
- **Su:** Kuzeybatıdaki göl, köy kuyusu, çiftlik pompası ve askeri üsteki su tankında **E basılı tutarak** iç. Matarayı doldur (3 yudum), **J** (kolda D-pad ►) ile yolda iç.
- **Tehlike:** Zombiler her gün artar. Gece kamp ateşlerinin ışığı zombileri çeker. Mermi azdır.

**Kayıt:** Bölüm içinde istediğin yerde **K** (kolda Back / Share) ya da duraklat menüsündeki **KAYDET** ile kaydedebilirsin. Ölürsen **KAYITTAN DEVAM** ile kaydettiğin yerden doğarsın: konumun, eşyaların, zombiler, araçlar, kırdığın kapılar ve kurtardığın çocuklar kayıttaki gibi gelir (can en az 50). Her bölümün başında otomatik kayıt alınır. Bomba geri sayımında, konsol savunmasında ve havadayken kaydedilemez.

İlerleme tarayıcıda kaydedilir. Bölüm sonundaki **"N. BÖLÜME DEVAM"** ya da ana menüdeki **"DEVAM ET"** ile eşyalarınla sonraki bölüme geçersin.

**Bölüm seçimi:** Bölümler sırayla açılır. Ana menüdeki **BÖLÜM SEÇ** ile bitirdiğin bölümleri (ve fırlatmadan sonra uzay istasyonunu) hazır eşyalarla yeniden oynayabilirsin; henüz açılmamış bölümler kilitlidir.

## Çalıştırma

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ klasörüne yayınlanabilir sürüm
npm test         # birim testleri (vitest)
```

### GitHub Pages

`.github/workflows/pages.yml` her push'ta testleri çalıştırır, oyunu derler ve GitHub Pages'e yayınlar. İlk seferde depoda bir kez **Settings → Pages → Build and deployment → Source: GitHub Actions** seçilmelidir. Derleme göreli yollar kullandığı için (`base: './'`) depo adı değişse de çalışır.

### Tablet ve telefon

Dokunmatik ekranda kontroller kendiliğinden açılır. Oyun yatay oynanır; dokunarak başlatılınca tam ekrana geçer (iPhone Safari'de tam ekran yok, adres çubuğu kalır). Telefonda daha akıcı olsun diye gölgeler ve kenar yumuşatma kapalıdır.

| Eylem | Dokunmatik |
|---|---|
| Hareket | Ekranın sol yarısında parmağını kaydır (sanal çubuk; sonuna kadar itersen koşarsın) |
| Bakış | Sağ yarıda parmağını kaydır (ATEŞ'e basılıyken de döner) |
| Ateş, nişan, zıpla, E, şarjör, silah, fener | Sağ alttaki butonlar (NİŞAN aç/kapa) |
| Silah seç | Alttaki eşya çubuğuna dokun |
| Araçta | Çubukla sür; helikopterde YÜKSEL/ALÇAL, uçakta GAZ/FREN, BOMBA |
| Hayatta Kal | YE ve İÇ butonları |
| Duraklat / kaydet | Üstteki II butonu → KAYDET |

## Kontroller

| Eylem | Klavye / Fare | Oyun kolu (Xbox / PlayStation) |
|---|---|---|
| Hareket | W A S D | Sol çubuk |
| Bakış | Fare | Sağ çubuk |
| Koşu | Shift | L3 (sol çubuğa bas) |
| Zıplama | Space | A / ✕ |
| Ateş / kullan | Sol tık | RT / R2 |
| Nişan (yakınlaştırma, daha isabetli) | Sağ tık (basılı tut) | LT / L2 (nişan yardımıyla) |
| Al / etkileşim | E | X / □ |
| Eğil / kalk (sessiz, zor görünür, siper alır) | C | Dururken L3 |
| Susturucu tak / çıkar | B | Envanterde |
| Telsiz: birliğe komut ver | M (1–8 komut, ← → kişi, tekerlek ve tık) | D-pad ▲ (kurulu C4 yokken), A gönder, B kapat |
| Şarjör | R | B / ○ |
| Fener | F | Y / △ |
| Eşya seç | 1–9 ve 0, tekerlek, Q (aynı tuşa tekrar basınca gruptaki sıradaki silah: 1 levye/bıçak/balta, 2 tabanca/Deagle, 4 makineli/AK-47/M4/ağır makineli, 5 roket/bombaatar, 0 sniper/AWM/arbalet) | RB / LB |
| Eldeki silahı yere bırak (E ile geri alınır) | L | Envanterde "Bırak" |
| C4 patlat | G (C4 eldeyken sağ tık) | D-pad ▲ |
| Duraklat | Esc, P | Start / Options |
| Kaydet | K | Back / View · Share / Create |
| Ye (Hayatta Kal) | H | D-pad ◄ |
| Mataradan iç (Hayatta Kal) | J | D-pad ► |
| Envanter (kıyafet, kafa feneri) | I ya da Tab | D-pad ▼ |
| Eşya kaldır / bırak | E (kutu, lastik, sandalye, palet, bariyer, varil) | X / □ |
| Eldeki eşyayı fırlat | Sol tık | RT / R2 |
| Kol saati: güvenlik kameraları | T (fare: kamerayı çevir · ← → ya da tekerlek: kamera değiştir) | R3 (sağ çubuk: çevir · D-pad ◄ ►: değiştir) |
| Yatakta uyu (akşam/gece) | E | X / □ |

### Araçlar

Binmek ve inmek için E tuşu (kolda X / □) kullanılır. Araçtayken kamera arkadan takip eder.

| Araç | Klavye / Fare | Oyun kolu |
|---|---|---|
| Kara aracı (motosiklet, cip, pikap, tank) | W/S gaz-geri, A/D direksiyon, Space el freni | RT gaz, LT fren/geri, sol çubuk |
| Tank topu | Sol tık (fareyle nişan) | RB (sağ çubukla nişan) |
| Helikopter | W/S ileri-geri, A/D dönüş, Space yüksel, C alçal, sol tık makineli, sağ tık bomba | Sol çubuk, RT yüksel, LT alçal, RB makineli, LB bomba |
| Uçak | W/S gaz, fare ile yönlendirme, sol tık bomba | RT/LT gaz, sol çubuk, RB bomba |

- **Hasar yavaşlatır:** araç hasar aldıkça azami hızı ve ivmesi düşer (kara aracı en kötü durumda %35, helikopter ve uçak %70 hıza iner). Patlayıp yanan araç tamir edilemez.
- **Tamir:** araba parçalarını topla (benzinlikte, hasarlı araçların yanında, sandıklarda ve haritada; en çok 6 tane, envanterde görünür). Hasarlı aracın yanında E'ye (X / □) basılı tut: kaporta parçası +%20, yedek tekerlek +%30, akü +%40, motor +%70. E'ye kısa basınca araca binilir. Çiftlikteki pikap ile köydeki cip hasarlı başlar.
- **Ses ve susturucu:** ateş sesi silaha göre 24–90 m uzaktan duyulur; zombiler sesin geldiği yere yürür. Susturucu (tabanca, pompalı, makineli, sniper, AWM) sesi 6 metreye indirir, hasarı %15 azaltır (`src/weapons/noise.js`).
- **Telsiz:** 4, 5, 8 ve 9. bölümlerde birliğe tek tek ya da toplu komut verilir: A/B/C bölgesine git, takip et, burada bekle, saldır, ateşi kes / serbest, durum bildir. Bölgeler görevin `zones()` işlevinden gelir (`src/entities/squadOrders.js`, `src/ui/RadioPanel.js`).
- **Fener:** nişan alınca odaklanır (dar, uzak, güçlü) ve gece yakındaki zombiyi kamaştırıp yavaşlatır (`src/player/FlashBeam.js`).
- Oyun kolu tarayıcının Gamepad API'si ile çalışır. Kolu bağlayıp herhangi bir tuşa basman yeterli.
- Menüler de kolla gezilebilir.
- Ekrandaki tuş ipuçları son kullandığın cihaza göre değişir.
- Ayarlardan şunlar değiştirilebilir: fare ve kol hassasiyeti, Y eksenini ters çevirme, titreşim, nişan yardımı, ses ve müzik.
- Touchpad kullanıyorsan ayarlardan **"Nişan: sağ tıkla aç/kapa"** seçeneğini aç. Böylece sağ tık bir kez basınca nişan açılır, tekrar basınca kapanır; basılı tutman gerekmez.

## Oyun içeriği

- **Zombiler** (hepsi yeşil, kafaları dikdörtgen, gözleri parlar; kansız ve eğlenceli kutu görünüm, bazıları komik topallar):
  - Küçük: hızlı, sürü halinde gelir
  - Normal
  - Büyük: yavaş, dayanıklı, oyuncuyu geri iter
  - Silahlı: tabanca, pompalı, makineli veya roketatar kullanır. Ölünce silahını ve biraz mermi düşürür
  - Zırhlı: kask ve yelek takar
  - Kovalı: kafasına kova geçirmiş, elinde kürek; kova iki kafa vuruşu yutar, kürek geri iter
  - Hunili: kafasında trafik hunisi (bir kafa vuruşu yutar)
  - Sürünen: bacakları yok, yerde sürünür; alçakta olduğu için fark etmesi zor
  - Kolsuz: kolları yok, ısırarak saldırır, daha hızlı
  - Patlayan: koca göbekli, damarları parlar; yanına gelip patlar. Kafasından vurulursa yerinde patlar, gövdesinden öldürülürse kafası düşer
  - Demir: çok sağlam, yavaş · Buz: dokununca yavaşlatır · Ateş: dokununca yakar · Elektrikli: çarpar · Yaylı: zıplayarak gelir
  - Kaos klonu: Dr. Kaos'un zombileşmiş yardımcısı, lazer atar
- **İnsanlar ve uzaylılar** (yeşil değil): bilim insanı (lazer), kimyager (zehir bulutu), Dr. Kaos; uzaylı (lazer), drone (uçar, patlar), Uzaylı Kraliçe
- **Vuruş kuralı** (tabanca, levye ve makinelide bir mermi ya da darbe = 1 vuruş):

  | Zombi | Gövde | Kafa |
  |---|---|---|
  | Küçük | 1 | 1 |
  | Normal, silahlı, patlayan | 2 | 1 |
  | Büyük | 3 | 2 |
  | Zırhlı, asker | 3 | 2 |

  Zırhlı ve askerlerde kask ilk kafa vuruşunu, yelek ilk gövde vuruşunu yutar. Pompalı yakından tek atışta normal zombiyi öldürür.
- **Yeni silahlar:** Deagle, AK-47, M4, ağır makineli, arbalet (sessiz) ve bombaatar. Deagle 1., arbalet 2., AK-47 ve M4 3., ağır makineli ve bombaatar 4. bölümden itibaren başlangıçta yerde durur; sandıklardan ve silahlı zombilerden de çıkar.
- **Mermi türleri:** her silahın kendi mermisi ve kutusu var (`AMMO`, `src/weapons/weaponData.js`); bir silahın mermisi başkasına takılmaz. Silahı olmayan mermi de toplanır.
- **Yapılar:** hastane, karakol, market, tamirhane, telsiz kulesi ve itfaiye (`src/world/places.js`). Şimdilik görevleri yok; `PLACES` konumları ileride görevler için hazır. Kol saati kameralarından da görünürler.
- **Silahlar:** Levye, tabanca, pompalı, makineli, roketatar, lazer (bilim insanlarından ve uzaylılardan düşer), sniper, AWM, bıçak ve balta. Balta her bölümün, sniper 2. bölümden, AWM 4. bölümden itibaren başlangıç noktasının yanında yerde durur (Hayatta Kal'da sadece balta); askeri sandıklardan da çıkarlar.
  - **Sniper ve AWM:** nişan alınca dürbün açılır; mermi zombinin içinden geçip arkadakine de vurur. Patronlara tek mermide sınırlı hasar verirler.
  - **Bıçak:** çok hızlı; arkadan vurunca dört kat hasar.
  - **Balta:** ağaçları devirir; çitleri, mobilyaları, enkazları, araçları kırar, ev duvarlarında ve çatılarda geçit açar. Tesis, roket üssü ve istasyon duvarları kırılmaz. Kırdıkların kayıtta saklanır.
- **Silah desenleri:** ana menüdeki (ya da envanterdeki) ekrandan her silaha kamuflaj, alev, ejderha, buz, neon, galaksi, kaplan, altın, zombi ya da şeker deseni seç; istersen 16×16 kareye kendi çizimini yap.
- **Silah görünümü:** Silahlar ayrıntılı (nişangah, şarjör, namlu altı fener); birinci şahıs elleri görünür, tek elli silahta sol elinde fener tutarsın.
- **Nişangah:** ortada nokta; hedefin üstündeyken kırmızı, kafadayken sarı; ateşli silahla nişan alınca kırmızı nokta ve halka.
- **Fener:** fener (48 m), güçlü fener (74 m), projektör fener (100 m). Daha iyisini haritada ve sandıklarda bulursun.
- **Envanter ve kıyafetler** (I): kafa, üst, alt ve ayakkabı yuvaları, 8 yerlik çanta.
  - Kafa: **kafa feneri** (başından geniş ışık), **trafik hunisi**, **kova** (iyi korur ama görüşü daraltır), asker kaskı
  - Üst: kapüşonlu (dayanıklılık), deri ceket, askeri ceket · Alt: kot, kargo, askeri pantolon · Ayakkabı: spor ayakkabı (hız), bot, askeri bot
  - Kıyafetler hasarı azaltır, hızı ve dayanıklılığı artırır. Haritada, sandıklarda ve zombilerin üstünde bulunur (kovalının kovası, hunilinin hunisi).
- **Kol saati (T; kolda R3, dokunmatikte SAAT):** saate bakınca bölgelerdeki güvenlik kameralarını izlersin (başlangıç, benzinlik, çiftlik, köy, okul, askeri üs, pist, güvenli kamp, nükleer tesis, roket üssü, göl). ← → ya da fare tekerleğiyle kamera değiştirilir; fare, sağ çubuk ya da ekranın sağ yarısında kaydırma kamerayı çevirir (tam tur döner, bıraktığın yönde kalır); görüntüdeki zombiler kırmızı çerçeveyle işaretlenir, gece gece görüşüne geçer.
- **Evler:** dört büyük, iki odalı ev (koltuk, berjer, TV, kitaplık, mutfak, masa, çift kişilik yatak, gardırop); köy evlerinde de yatak ve koltuk var.
- **Uyku:** akşam ya da gece yatağa yaklaşıp E'ye basınca sabaha kadar uyursun: +40 can, oyun kaydedilir. Yakında zombi varsa uyuyamazsın; hayatta kalda uyku acıktırır ve susatır.
- **Eşya taşıma:** karton kutu, lastik, sandalye, palet, bariyer ve kırmızı varilleri kaldırıp taşıyabilirsin. Bıraktığın eşya zombileri durdurur (barikat kur), fırlattığın eşya zombiye hasar verir; fırlatılan varil çarpınca patlar.
- **Patlayıcılar:**
  - Bomba
  - TNT (3 saniyelik fitil)
  - C4 (uzaktan patlatılır)
  - Kırmızı variller (birbirini zincirleme patlatır)
  - Zombi kafası
- **Eşyalar:**
  - Mermi kutusu, zırh, ilk yardım çantası
  - Levyeyle kırılan sandıklardan rastgele eşya çıkar
- **Harita** (~450×450 m, **her doğuşta rastgele**: bölgeler başka yerlere kurulur ve yeni yollarla bağlanır; kayıttan dönünce aynı harita gelir):
  - Başlangıç bölgesi: araba, benzinlik, çiftlik, evler, göl ve iskele
  - Köy ve okul
  - Barikatlı güvenli kamp
  - Terk edilmiş askeri üs: duvarlar, gözetleme kuleleri, koğuşlar, hangar, helikopter pisti, yakıt deposu
  - Uçak pisti
  - Askeri üste asker zombiler ve iyi eşya çıkan yeşil askeri sandıklar var
- **Araçlar:**
  - Motosiklet, askeri cip, pikap, tank, helikopter, uçak
  - Hızlı giden araç zombileri ezer, sandıkları parçalar, varillere çarpınca patlatır
  - Yakıt sınırlı. Benzinlik pompasında ya da askeri üsteki yakıt deposunda durunca dolar
  - Zombiler araca saldırır. Canı biten araç patlar
  - Benzin bidonları sadece 1. bölümün kaçış araçları içindir (araba, helikopter, uçak, tekne)
- **Siper:** Duvarın arkasındayken zombiler vuramaz, mermiler duvarı delmez, patlamalar çok az hasar verir.
- **Gece-gündüz döngüsü:** Bir tam döngü yaklaşık 6 dakika. Gece:
  - Ekran kararır, sadece fener ve patlamalar aydınlatır
  - Zombiler iki kat sık gelir ve fenerin ışığına yönelir
- **Pusula:** Ekranın üstünde arabanın ve benzin bidonlarının yönü ile uzaklığı gösterilir.
- **Ses:** Tüm sesler ve müzik WebAudio ile kodda üretilir, ses dosyası kullanılmaz.
  - Zombiler yaklaştıkça daha sık inler, seni fark edince kükrer.
  - Her aracın motor sesi farklıdır.

## Kod yapısı

```
src/core/      Oyun döngüsü (Game), girdi (klavye/fare + kol), çarpışma, hasar kuralları, ayarlar
src/world/     Harita, bölgeler, rastgele yerleşim (layout), küp modeller (voxels), uzay istasyonu, gece-gündüz
src/player/    Birinci şahıs oyuncu, envanter, giyilebilir ekipman (gear)
src/weapons/   Silah tablosu (weaponData), ateş/levye/fırlatma, elde tutulan silah görünümü
src/entities/  Zombiler (tür tablosu, ayrıntılı model, yapay zeka), doğurucu, yerdeki eşyalar, taşınan eşyalar, patlayıcılar, geyikler
src/vehicles/  Araç tablosu, saf araç fiziği (test edilir), araç modelleri, sürüş/ezme/kamera
src/fx/        Parçacıklar, mermi izleri, yer lekeleri
src/audio/     Kodla üretilen ses efektleri ve müzik
src/ui/        HUD, menüler, telsiz
src/levels/    Bölüm görevleri (kurtarma, reaktör, roket, istasyon, hayatta kal) ve saf kuralları, hazır eşyalar
tests/         Birim testleri (vitest); tests/e2e/smoke.cjs tarayıcıda tüm bölümleri yoklayan duman testi
```

Yeni bir zombi türü için `src/entities/zombieTypes.js`, yeni bir silah için `src/weapons/weaponData.js`, yeni bir araç için `src/vehicles/vehicleTypes.js` tablosuna bir satır eklemek yeterli.
