import { Dialect, UsageContext, WordEntry, WordPos } from '../types/dictionary';
import { FASIH_CORE_WORDS } from './fasihCoreWords';
import { FASIH_BRIDGE_WORDS } from './fasihBridgeWords';
import { VERB_FORMS_MAP } from './verbForms';
import { PDF_COMMON_VERBS } from './pdfCommonVerbs';
import { YDS_WORDS } from './ydsWords';
import {
  YDS_PDF_MEANING_MERGES,
  YDS_PDF_NEW_ENTRIES,
  YDS_PDF_PLURAL_LINKS,
  YDS_PDF_PREPOSITIONS,
  YDS_PDF_ROOT_LINKS,
} from './ydsPdfExtra';

type RawTuple = [
  id: string,
  arabic: string,
  translit: string,
  root: string,
  pos: WordPos,
  dialect: Dialect,
  meaning: string,
  note: string,
  exAr: string,
  exTr: string,
  exCtx: UsageContext,
  votes: number,
  verified: boolean,
];

const AUTHORS = [
  'Zeynep A.',
  'Kerem T.',
  'Meryem S.',
  'Ahmet G.',
  'Ömer F.',
  'Elif Ş.',
  'Sema T.',
  'Yusuf D.',
  'Tarık H.',
  'Rana M.',
  'Halid N.',
  'Yasin L.',
];

const RAW_WORDS: RawTuple[] = [
  // === SELAMLAŞMA & GÜNLÜK KALIPLAR (FASİH) ===
  ['w_marhaba', 'مَرْحَبًا', 'merhaben', 'ر-ح-ب', 'İsim', 'Fasih', 'Merhaba, hoş geldiniz', 'Her ortamda rahatlıkla kullanılan selamlama.', 'مَرْحَبًا بِكَ فِي مَدِينَتِنَا.', 'Şehrimize hoş geldin.', 'Günlük', 58, true],
  ['w_ahlan', 'أَهْلًا وَسَهْلًا', 'ehlen ve sehlen', 'أ-ه-ل', 'İsim', 'Fasih', 'Hoş geldiniz, sefalar getirdiniz', 'Cevap olarak أَهْلًا بِكَ (ehlen bike) denir.', 'أَهْلًا وَسَهْلًا، تَفَضَّلْ بِالْجُلُوسِ.', 'Hoş geldiniz, buyurun oturun.', 'Günlük', 52, true],
  ['w_salam_alaykum', 'اَلسَّلَامُ عَلَيْكُمْ', 'es-selâmü aleyküm', 'س-ل-م', 'İsim', 'Fasih', 'Selamün aleyküm, esenlik üzerinize olsun', 'Cevabı: وَعَلَيْكُمُ السَّلَامُ.', 'السَّلَامُ عَلَيْكُمْ، كَيْفَ حَالُكُمْ؟', 'Selamün aleyküm, nasılsınız?', 'Günlük', 67, true],
  ['w_shukran', 'شُكْرًا', 'şükran', 'ش-ك-ر', 'İsim', 'Fasih', 'Teşekkürler, sağ olun', 'Çok teşekkürler için شُكْرًا جَزِيلًا denir.', 'شُكْرًا جَزِيلًا عَلَى مُسَاعَدَتِكَ.', 'Yardımın için çok teşekkür ederim.', 'Günlük', 64, true],
  ['w_afwan', 'عَفْوًا', 'afven', 'ع-ف-و', 'İsim', 'Fasih', 'Rica ederim, bir şey değil, affedersiniz', 'Hem teşekkür cevabı hem özür için kullanılır.', 'عَفْوًا، هَلْ يُمْكِنُنِي السُّؤَالُ؟', 'Affedersiniz, bir soru sorabilir miyim?', 'Günlük', 49, true],
  ['w_min_fadlik', 'مِنْ فَضْلِكَ', 'min fadlike', 'ف-ض-ل', 'İsim', 'Fasih', 'Lütfen, rica etsem', 'Kadın için مِنْ فَضْلِكِ (min fadliki).', 'كُوبُ مَاءٍ مِنْ فَضْلِكَ.', 'Lütfen bir bardak su.', 'Günlük', 45, true],
  ['w_law_samaht', 'لَوْ سَمَحْتَ', 'lev semahte', 'س-م-ح', 'İsim', 'Fasih', 'Müsaadenizle, affedersiniz, lütfen', 'Nazikçe dikkat çekmek veya izin istemek için.', 'لَوْ سَمَحْتَ، أَيْنَ الْمَحَطَّةُ؟', 'Affedersiniz, istasyon nerede?', 'Günlük', 38, true],
  ['w_naam', 'نَعَمْ', 'neam', 'ن-ع-م', 'Harf', 'Fasih', 'Evet, doğru', 'Resmi ve standart onay kelimesidir.', 'نَعَمْ، فَهِمْتُ الدَّرْسَ جَيِّدًا.', 'Evet, dersi iyi anladım.', 'Günlük', 41, true],
  ['w_la', 'لَا', 'lâ', '—', 'Harf', 'Fasih', 'Hayır, değil, yok', 'Olumsuzluk bildirir.', 'لَا، لَمْ أَرَهُ الْيَوْمَ.', 'Hayır, bugün onu görmedim.', 'Günlük', 40, true],
  ['w_rubbama', 'رُبَّمَا', 'rubbemâ', 'ر-ب-ب', 'Harf', 'Fasih', 'Belki, muhtemelen, ola ki', 'İhtimal bildirir.', 'رُبَّمَا نُسَافِرُ غَدًا.', 'Belki yarın seyahat ederiz.', 'Günlük', 28, true],
  ['w_maa_salamah', 'مَعَ السَّلَامَةِ', 'meas-selâme', 'س-ل-م', 'İsim', 'Fasih', 'Hoşça kalın, güle güle, selametle', 'Ayrılırken en yaygın veda ifadesi.', 'مَعَ السَّلَامَةِ، أَرَاكَ قَرِيبًا.', 'Hoşça kal, yakında görüşürüz.', 'Günlük', 46, true],
  ['w_ila_liqa', 'إِلَى اللِّقَاءِ', 'ilel-likâ', 'ل-ق-ي', 'İsim', 'Fasih', 'Görüşmek üzere', 'Tekrar buluşma temennisi.', 'إِلَى اللِّقَاءِ فِي الْأُسْبُوعِ الْقَادِمِ.', 'Gelecek hafta görüşmek üzere.', 'Günlük', 34, true],
  ['w_sabah_khayr', 'صَبَاحُ الْخَيْرِ', 'sabâhul-hayr', 'ص-ب-ح', 'İsim', 'Fasih', 'Günaydın, hayırlı sabahlar', 'Cevabı: صَبَاحُ النُّورِ (sabâhun-nûr).', 'صَبَاحُ الْخَيْرِ يَا صَدِيقِي.', 'Günaydın arkadaşım.', 'Günlük', 47, true],
  ['w_masa_khayr', 'مَسَاءُ الْخَيْرِ', 'mesâul-hayr', 'م-س-و', 'İsim', 'Fasih', 'İyi akşamlar, hayırlı akşamlar', 'Cevabı: مَسَاءُ النُّورِ (mesâun-nûr).', 'مَسَاءُ الْخَيْرِ جَمِيعًا.', 'Herkese iyi akşamlar.', 'Günlük', 42, true],
  ['w_aasif', 'آسِفٌ', 'âsif', 'أ-س-ف', 'İsim', 'Fasih', 'Üzgün, özür dilerim, kusura bakma', 'Müennesi: آسِفَةٌ (âsife).', 'أَنَا آسِفٌ عَلَى التَّأْخِيرِ.', 'Gecikme için özür dilerim.', 'Günlük', 39, true],
  ['w_mubarak', 'مُبَارَكٌ', 'mübârek', 'ب-ر-ك', 'İsim', 'Fasih', 'Kutlu, tebrikler, mübarek olsun', 'Başarı, bayram ve kutlamalarda kullanılır.', 'عِيدُكُمْ مُبَارَكٌ.', 'Bayramınız mübarek olsun.', 'Günlük', 36, true],
  ['w_mumtaz', 'مُمْتَازٌ', 'mümtâz', 'م-ي-ز', 'İsim', 'Fasih', 'Harika, mükemmel, üstün', 'Beğeni ve onay belirtir.', 'عَمَلٌ مُمْتَازٌ، أَحْسَنْتَ!', 'Harika iş, tebrikler!', 'Günlük', 33, true],
  ['w_tabaan', 'طَبْعًا', 'tab‘an', 'ط-ب-ع', 'İsim', 'Fasih', 'Tabii ki, elbette', 'Güçlü onay verir.', 'طَبْعًا، يُمْكِنُكَ الْقُدُومُ مَعَنَا.', 'Elbette bizimle gelebilirsin.', 'Günlük', 31, true],

  // === SORU KELİMELERİ, BAĞLAÇLAR & YÖN ===
  ['w_kayfa', 'كَيْفَ', 'keyfe', 'ك-ي-ف', 'İsim', 'Fasih', 'Nasıl?', 'Hal ve yöntem sormak için.', 'كَيْفَ حَالُكَ الْيَوْمَ؟', 'Bugün nasılsın?', 'Günlük', 53, true],
  ['w_ayna', 'أَيْنَ', 'eyne', '—', 'İsim', 'Fasih', 'Nerede? Nereye?', 'Yer ve yön sorar.', 'أَيْنَ تَسْكُنُ؟', 'Nerede oturuyorsun?', 'Günlük', 48, true],
  ['w_mata', 'مَتَى', 'metâ', '—', 'İsim', 'Fasih', 'Ne zaman?', 'Zaman sorar.', 'مَتَى يَبْدَأُ الدَّرْسُ؟', 'Ders ne zaman başlıyor?', 'Günlük', 44, true],
  ['w_madha', 'مَاذَا', 'mâzâ', '—', 'İsim', 'Fasih', 'Ne? Neyi?', 'Fiil cümlelerinde nesne/eylem sorar.', 'مَاذَا تَفْعَلُ الْآنَ؟', 'Şimdi ne yapıyorsun?', 'Günlük', 46, true],
  ['w_man', 'مَنْ', 'men', '—', 'İsim', 'Fasih', 'Kim? Kimi?', 'Kişi sorar.', 'مَنْ هٰذَا الرَّجُلُ؟', 'Bu adam kim?', 'Günlük', 43, true],
  ['w_limadha', 'لِمَاذَا', 'limâzâ', '—', 'İsim', 'Fasih', 'Neden? Niçin?', 'Sebep sorar.', 'لِمَاذَا تَتَعَلَّمُ الْعَرَبِيَّةَ؟', 'Neden Arapça öğreniyorsun?', 'Günlük', 45, true],
  ['w_kam', 'كَمْ', 'kem', '—', 'İsim', 'Fasih', 'Kaç? Ne kadar?', 'Sayı, yaş ve fiyat sorar.', 'كَمْ سِعْرُ هٰذَا الْكِتَابِ؟', 'Bu kitabın fiyatı ne kadar?', 'Ticari', 42, true],
  ['w_hal', 'هَلْ', 'hel', '—', 'Harf', 'Fasih', 'Mi? Mı? (soru edatı)', 'Evet/hayır soruları kurar.', 'هَلْ تَتَكَلَّمُ التُّرْكِيَّةَ؟', 'Türkçe konuşuyor musun?', 'Günlük', 39, true],
  ['w_lianna', 'لِأَنَّ', 'lienne', '—', 'Harf', 'Fasih', 'Çünkü, -dığı için', 'Gerekçe bağlacıdır.', 'تَأَخَّرْتُ لِأَنَّ الطَّرِيقَ مُزْدَحِمٌ.', 'Yol kalabalık olduğu için geciktim.', 'Günlük', 30, true],
  ['w_lakin', 'لٰكِنْ', 'lâkin', '—', 'Harf', 'Fasih', 'Ama, fakat, ancak', 'Karşıtlık bağlacı.', 'الْمَكَانُ بَعِيدٌ لٰكِنْ جَمِيلٌ.', 'Yer uzak ama güzel.', 'Günlük', 29, true],
  ['w_maa', 'مَعَ', 'mea', '—', 'İsim', 'Fasih', 'İle, birlikte', 'Eşlik bildirir.', 'ذَهَبْتُ مَعَ أُسْرَتِي.', 'Ailemle birlikte gittim.', 'Günlük', 35, true],
  ['w_bidun', 'بِدُونِ', 'bidûni', 'د-و-ن', 'İsim', 'Fasih', '-siz, olmadan', 'Eksiklik bildirir.', 'شَايٌ بِدُونِ سُكَّرٍ.', 'Şekersiz çay.', 'Günlük', 33, true],
  ['w_qabla', 'قَبْلَ', 'kable', 'ق-ب-ل', 'İsim', 'Fasih', 'Önce, -den önce', 'Zaman veya sıra bildirir.', 'سَأَصِلُ قَبْلَ السَّاعَةِ الثَّامِنَةِ.', 'Saat sekizden önce varacağım.', 'Günlük', 31, true],
  ['w_bada', 'بَعْدَ', 'ba‘de', 'ب-ع-د', 'İsim', 'Fasih', 'Sonra, -den sonra', 'Zaman veya sıra bildirir.', 'نَلْتَقِي بَعْدَ الْعَمَلِ.', 'İşten sonra buluşuruz.', 'Günlük', 32, true],
  ['w_fawqa', 'فَوْقَ', 'fevka', 'ف-و-ق', 'İsim', 'Fasih', 'Üstünde, yukarıda', 'Konum zarfıdır.', 'الْكِتَابُ فَوْقَ الطَّاوِلَةِ.', 'Kitap masanın üstünde.', 'Günlük', 25, true],
  ['w_tahta', 'تَحْتَ', 'tahte', 'ت-ح-ت', 'İsim', 'Fasih', 'Altında, aşağıda', 'Konum zarfıdır.', 'الْقِطَّةُ تَحْتَ الْكُرْسِيِّ.', 'Kedi sandalyenin altında.', 'Günlük', 24, true],
  ['w_huna', 'هُنَا', 'hunâ', '—', 'İsim', 'Fasih', 'Burada, buraya', 'Yakın yer işaret eder.', 'اِجْلِسْ هُنَا مِنْ فَضْلِكَ.', 'Lütfen buraya otur.', 'Günlük', 34, true],
  ['w_hunaka', 'هُنَاكَ', 'hunâke', '—', 'İsim', 'Fasih', 'Orada, oraya, var', 'Hem uzak yer hem "var" anlamında kullanılır.', 'هُنَاكَ مَكْتَبَةٌ قَرِيبَةٌ.', 'Orada yakın bir kütüphane var.', 'Günlük', 36, true],
  ['w_alan', 'الْآنَ', 'el-ân', 'أ-و-ن', 'İsim', 'Fasih', 'Şimdi, şu an', 'Fasih karşılığıdır; Şam: هَلَّق, Mısır: دِلْوَقْتِي.', 'أَنَا مَشْغُولٌ الْآنَ.', 'Şu an meşgulüm.', 'Günlük', 44, true],
  ['w_daiman', 'دَائِمًا', 'dâimen', 'د-و-م', 'İsim', 'Fasih', 'Daima, her zaman, sürekli', 'Sıklık zarfı.', 'أَقْرَأُ دَائِمًا قَبْلَ النَّوْمِ.', 'Uyumadan önce her zaman okurum.', 'Günlük', 29, true],
  ['w_jiddan', 'جِدًّا', 'cidden', 'ج-د-د', 'İsim', 'Fasih', 'Çok, gerçekten, oldukça', 'Sıfat ve fiilleri pekiştirir.', 'هٰذَا مَفِيدٌ جِدًّا.', 'Bu gerçekten çok faydalı.', 'Günlük', 37, true],
  ['w_faqat', 'فَقَطْ', 'fakat', '—', 'Harf', 'Fasih', 'Sadece, yalnızca', 'Türkçedeki "fakat" değil, "yalnızca" demektir!', 'عِنْدِي دَقِيقَتَانِ فَقَطْ.', 'Sadece iki dakikam var.', 'Günlük', 38, true],
  ['w_aydan', 'أَيْضًا', 'eydan', 'أ-ي-ض', 'İsim', 'Fasih', 'Da, de, ayrıca, hem de', 'Ek bilgi bağlar.', 'أَنَا أَيْضًا أُحِبُّ الْقَهْوَةَ.', 'Ben de kahveyi severim.', 'Günlük', 30, true],

  // === TEMEL İSİMLER: EĞİTİM, EV, ŞEHİR, SEYAHAT ===
  ['w_kitab', 'كِتَابٌ', 'kitâb', 'ك-ت-ب', 'İsim', 'Fasih', 'Kitap, yazılı eser', 'Çoğulu: كُتُبٌ (kütüb). Resmi belge anlamında da kullanılır.', 'قَرَأْتُ كِتَابًا مُفِيدًا هٰذَا الْأُسْبُوعَ.', 'Bu hafta faydalı bir kitap okudum.', 'Günlük', 56, true],
  ['w_qalam', 'قَلَمٌ', 'kalem', 'ق-ل-م', 'İsim', 'Fasih', 'Kalem', 'Çoğulu: أَقْلَامٌ (aklâm).', 'هَلْ عِنْدَكَ قَلَمٌ أَزْرَقُ؟', 'Mavi bir kalemin var mı?', 'Günlük', 37, true],
  ['w_daftar', 'دَفْتَرٌ', 'defter', '—', 'İsim', 'Fasih', 'Defter, not defteri', 'Çoğulu: دَفَاتِرُ (defâtir).', 'سَجَّلْتُ الْكَلِمَاتِ فِي دَفْتَرِي.', 'Kelimeleri defterime kaydettim.', 'Akademik', 29, true],
  ['w_madrasah', 'مَدْرَسَةٌ', 'medrese', 'د-ر-س', 'İsim', 'Fasih', 'Okul, mektep', 'Çoğulu: مَدَارِسُ (medâris).', 'الْمَدْرَسَةُ قَرِيبَةٌ مِنَ الْبَيْتِ.', 'Okul eve yakındır.', 'Günlük', 43, true],
  ['w_jamiah', 'جَامِعَةٌ', 'câmia', 'ج-م-ع', 'İsim', 'Fasih', 'Üniversite', 'Çoğulu: جَامِعَاتٌ.', 'أَدْرُسُ الْأَدَبَ فِي الْجَامِعَةِ.', 'Üniversitede edebiyat okuyorum.', 'Akademik', 38, true],
  ['w_maktab', 'مَكْتَبٌ', 'mekteb', 'ك-ت-ب', 'İsim', 'Fasih', 'Ofis, çalışma masası, büro', 'Çoğulu: مَكَاتِبُ (mekâtib).', 'أَعْمَلُ فِي مَكْتَبٍ وَاسِعٍ.', 'Geniş bir ofiste çalışıyorum.', 'Ticari', 32, true],
  ['w_maktabah', 'مَكْتَبَةٌ', 'mektebe', 'ك-ت-ب', 'İsim', 'Fasih', 'Kütüphane, kitapçı', 'Çoğulu: مَكْتَبَاتٌ.', 'الْمَكْتَبَةُ مَفْتُوحَةٌ حَتَّى الْمَسَاءِ.', 'Kütüphane akşama kadar açık.', 'Akademik', 35, true],
  ['w_dars', 'دَرْسٌ', 'ders', 'د-ر-س', 'İsim', 'Fasih', 'Ders, konu, öğreti', 'Çoğulu: دُرُوسٌ (durûs).', 'الدَّرْسُ الْيَوْمَ سَهْلٌ وَمُمْتِعٌ.', 'Bugünkü ders kolay ve keyifli.', 'Akademik', 33, true],
  ['w_imtihan', 'اِمْتِحَانٌ', 'imtihân', 'م-ح-ن', 'İsim', 'Fasih', 'Sınav, test, imtihan', 'Çoğulu: اِمْتِحَانَاتٌ.', 'لَدَيَّ اِمْتِحَانٌ مُهِمٌّ غَدًا.', 'Yarın önemli bir sınavım var.', 'Akademik', 31, true],
  ['w_sual', 'سُؤَالٌ', 'suâl', 'س-أ-ل', 'İsim', 'Fasih', 'Soru, sual', 'Çoğulu: أَسْئِلَةٌ (es’ile).', 'عِنْدِي سُؤَالٌ وَاحِدٌ فَقَطْ.', 'Sadece bir sorum var.', 'Akademik', 36, true],
  ['w_jawab', 'جَوَابٌ', 'cevâb', 'ج-و-ب', 'İsim', 'Fasih', 'Cevap, yanıt', 'Çoğulu: أَجْوِبَةٌ (ecvibe).', 'هٰذَا جَوَابٌ صَحِيحٌ.', 'Bu doğru bir cevap.', 'Akademik', 34, true],
  ['w_bayt', 'بَيْتٌ', 'beyt', 'ب-ي-ت', 'İsim', 'Fasih', 'Ev, hane, konut', 'Çoğulu: بُيُوتٌ (buyût). Eş anlamlısı: مَنْزِلٌ.', 'بَيْتُنَا فِي وَسَطِ الْمَدِينَةِ.', 'Evimiz şehir merkezindedir.', 'Günlük', 48, true],
  ['w_ghurfah', 'غُرْفَةٌ', 'gurfe', 'غ-ر-ف', 'İsim', 'Fasih', 'Oda', 'Çoğulu: غُرَفٌ (guref).', 'أُرِيدُ غُرْفَةً هَادِئَةً.', 'Sakin bir oda istiyorum.', 'Günlük', 30, true],
  ['w_bab', 'بَابٌ', 'bâb', 'ب-و-ب', 'İsim', 'Fasih', 'Kapı, giriş, bölüm', 'Çoğulu: أَبْوَابٌ (ebvâb).', 'أَغْلِقِ الْبَابَ مِنْ فَضْلِكَ.', 'Lütfen kapıyı kapat.', 'Günlük', 35, true],
  ['w_nafidhah', 'نَافِذَةٌ', 'nâfize', 'ن-ف-ذ', 'İsim', 'Fasih', 'Pencere', 'Çoğulu: نَوَافِذُ. Günlükte شُبَّاكٌ da denir.', 'اِفْتَحِ النَّافِذَةَ لِلْهَوَاءِ.', 'Hava için pencereyi aç.', 'Günlük', 26, true],
  ['w_kursi', 'كُرْسِيٌّ', 'kürsî', 'ك-ر-س', 'İsim', 'Fasih', 'Sandalye, koltuk', 'Çoğulu: كَرَاسِيُّ.', 'هٰذَا الْكُرْسِيُّ مُرِيحٌ.', 'Bu sandalye rahat.', 'Günlük', 27, true],
  ['w_tawilah', 'طَاوِلَةٌ', 'tâvile', 'ط-و-ل', 'İsim', 'Fasih', 'Masa', 'Çoğulu: طَاوِلَاتٌ.', 'حَجَزْنَا طَاوِلَةً لِأَرْبَعَةِ أَشْخَاصٍ.', 'Dört kişilik masa ayırttık.', 'Günlük', 28, true],
  ['w_miftah', 'مِفْتَاحٌ', 'miftâh', 'ف-ت-ح', 'İsim', 'Fasih', 'Anahtar', 'Çoğulu: مَفَاتِيحُ.', 'نَسِيتُ مِفْتَاحَ الْبَيْتِ.', 'Evin anahtarını unuttum.', 'Günlük', 29, true],
  ['w_hatif', 'هَاتِفٌ', 'hâtif', 'ه-ت-ف', 'İsim', 'Fasih', 'Telefon', 'Çoğulu: هَوَاتِفُ. Cep telefonu: جَوَّالٌ.', 'أَيْنَ وَضَعْتُ هَاتِفِي؟', 'Telefonumu nereye koydum?', 'Günlük', 38, true],
  ['w_hasub', 'حَاسُوبٌ', 'hâsûb', 'ح-س-ب', 'İsim', 'Fasih', 'Bilgisayar', 'Çoğulu: حَوَاسِيبُ. كُمْبِيُوتَر da kullanılır.', 'أَسْتَخْدِمُ الْحَاسُوبَ لِلْعَمَلِ.', 'İş için bilgisayar kullanıyorum.', 'Ticari', 31, true],
  ['w_madinah', 'مَدِينَةٌ', 'medîne', 'م-د-ن', 'İsim', 'Fasih', 'Şehir, kent', 'Çoğulu: مُدُنٌ (müdün).', 'إِسْطَنْبُولُ مَدِينَةٌ تَارِيخِيَّةٌ.', 'İstanbul tarihi bir şehirdir.', 'Günlük', 41, true],
  ['w_qaryah', 'قَرْيَةٌ', 'karye', 'ق-ر-ي', 'İsim', 'Fasih', 'Köy, kasaba', 'Çoğulu: قُرًى (kurâ).', 'جَدِّي يَعِيشُ فِي قَرْيَةٍ هَادِئَةٍ.', 'Dedem sakin bir köyde yaşıyor.', 'Günlük', 25, true],
  ['w_shari', 'شَارِعٌ', 'şâri', 'ش-ر-ع', 'İsim', 'Fasih', 'Cadde, sokak', 'Çoğulu: شَوَارِعُ.', 'الشَّارِعُ نَظِيفٌ وَوَاسِعٌ.', 'Cadde temiz ve geniş.', 'Günlük', 29, true],
  ['w_suq', 'سُوقٌ', 'sûk', 'س-و-ق', 'İsim', 'Fasih', 'Çarşı, pazar, piyasa', 'Çoğulu: أَسْوَاقٌ.', 'ذَهَبْنَا إِلَى السُّوقِ الْقَدِيمِ.', 'Eski çarşıya gittik.', 'Ticari', 33, true],
  ['w_matam', 'مَطْعَمٌ', 'mat‘am', 'ط-ع-م', 'İsim', 'Fasih', 'Restoran, lokanta', 'Çoğulu: مَطَاعِمُ.', 'نَتَغَدَّى فِي مَطْعَمٍ تَقْلِيدِيٍّ.', 'Geleneksel bir lokantada öğle yemeği yiyoruz.', 'Günlük', 34, true],
  ['w_funduq', 'فُنْدُقٌ', 'funduk', '—', 'İsim', 'Fasih', 'Otel', 'Çoğulu: فَنَادِقُ.', 'الْفُنْدُقُ قَرِيبٌ مِنَ الْبَحْرِ.', 'Otel denize yakın.', 'Günlük', 30, true],
  ['w_matar', 'مَطَارٌ', 'matâr', 'ط-ي-ر', 'İsim', 'Fasih', 'Havalimanı, havaalanı', 'Çoğulu: مَطَارَاتٌ.', 'نَصِلُ إِلَى الْمَطَارِ بَعْدَ سَاعَةٍ.', 'Bir saat sonra havalimanına varıyoruz.', 'Günlük', 35, true],
  ['w_sayyarah', 'سَيَّارَةٌ', 'seyyâre', 'س-ي-ر', 'İsim', 'Fasih', 'Araba, otomobil', 'Çoğulu: سَيَّارَاتٌ. Mısır: عَرَبِيَّة.', 'اِشْتَرَى سَيَّارَةً جَدِيدَةً.', 'Yeni bir araba satın aldı.', 'Günlük', 45, true],
  ['w_hafilah', 'حَافِلَةٌ', 'hâfile', 'ح-ف-ل', 'İsim', 'Fasih', 'Otobüs', 'Çoğulu: حَافِلَاتٌ. Günlükte بَاص da denir.', 'تَأَخَّرَتِ الْحَافِلَةُ عَشْرَ دَقَائِقَ.', 'Otobüs on dakika gecikti.', 'Günlük', 26, true],
  ['w_qitar', 'قِطَارٌ', 'kitâr', 'ق-ط-ر', 'İsim', 'Fasih', 'Tren', 'Çoğulu: قِطَارَاتٌ.', 'الْقِطَارُ أَسْرَعُ مِنَ الْحَافِلَةِ.', 'Tren otobüsten daha hızlı.', 'Günlük', 27, true],
  ['w_tairah', 'طَائِرَةٌ', 'tâire', 'ط-ي-ر', 'İsim', 'Fasih', 'Uçak', 'Çoğulu: طَائِرَاتٌ.', 'أَقْلَعَتِ الطَّائِرَةُ فِي مَوْعِدِهَا.', 'Uçak vaktinde kalktı.', 'Günlük', 32, true],
  ['w_mustashfa', 'مُسْتَشْفًى', 'müsteşfâ', 'ش-ف-ي', 'İsim', 'Fasih', 'Hastane', 'Çoğulu: مُسْتَشْفَيَاتٌ.', 'يَعْمَلُ أَخِي فِي الْمُسْتَشْفَى.', 'Kardeşim hastanede çalışıyor.', 'Günlük', 31, true],
  ['w_saydaliyah', 'صَيْدَلِيَّةٌ', 'saydeliyye', 'ص-د-ل', 'İsim', 'Fasih', 'Eczane', 'Çoğulu: صَيْدَلِيَّاتٌ.', 'أَيْنَ أَقْرَبُ صَيْدَلِيَّةٍ؟', 'En yakın eczane nerede?', 'Günlük', 28, true],
  ['w_masjid', 'مَسْجِدٌ', 'mescid', 'س-ج-د', 'İsim', 'Fasih', 'Cami, mescit', 'Çoğulu: مَسَاجِدُ (mesâcid).', 'الْمَسْجِدُ مُمْتَلِئٌ يَوْمَ الْجُمُعَةِ.', 'Cuma günü cami dolu.', 'Günlük', 40, true],
  ['w_jawaz', 'جَوَازُ سَفَرٍ', 'cevâzu sefer', 'ج-و-ز', 'İsim', 'Fasih', 'Pasaport', 'Çoğulu: جَوَازَاتُ سَفَرٍ.', 'لَا تَنْسَ جَوَازَ سَفَرِكَ.', 'Pasaportunu unutma.', 'Günlük', 29, true],
  ['w_tadhkirah', 'تَذْكِرَةٌ', 'tezkire', 'ذ-ك-ر', 'İsim', 'Fasih', 'Bilet', 'Çoğulu: تَذَاكِرُ.', 'حَجَزْتُ تَذْكِرَةَ السَّفَرِ.', 'Seyahat biletini ayırttım.', 'Günlük', 28, true],
  ['w_haqibah', 'حَقِيبَةٌ', 'hakîbe', 'ح-ق-ب', 'İsim', 'Fasih', 'Çanta, bavul', 'Çoğulu: حَقَائِبُ.', 'هٰذِهِ الْحَقِيبَةُ ثَقِيلَةٌ.', 'Bu çanta ağır.', 'Günlük', 27, true],
  ['w_mal', 'مَالٌ', 'mâl', 'م-و-ل', 'İsim', 'Fasih', 'Para, servet, mal', 'Çoğulu: أَمْوَالٌ. Günlükte فُلُوسٌ da denir.', 'الْوَقْتُ أَثْمَنُ مِنَ الْمَالِ.', 'Zaman paradan daha değerlidir.', 'Ticari', 34, true],
  ['w_amal', 'عَمَلٌ', 'amel', 'ع-م-ل', 'İsim', 'Fasih', 'İş, çalışma, eylem', 'Çoğulu: أَعْمَالٌ.', 'بَدَأْتُ عَمَلِي الْجَدِيدَ.', 'Yeni işime başladım.', 'Ticari', 39, true],
  ['w_sharikah', 'شَرِكَةٌ', 'şerike', 'ش-ر-ك', 'İsim', 'Fasih', 'Şirket, firma', 'Çoğulu: شَرِكَاتٌ.', 'تُوَظِّفُ الشَّرِكَةُ مُهَنْدِسِينَ.', 'Şirket mühendisler işe alıyor.', 'Ticari', 30, true],

  // === İNSANLAR & AİLE ===
  ['w_insan', 'إِنْسَانٌ', 'insân', 'أ-ن-س', 'İsim', 'Fasih', 'İnsan, kişi', 'Çoğulu: نَاسٌ (nâs).', 'كُلُّ إِنْسَانٍ يَحْتَاجُ إِلَى التَّقْدِيرِ.', 'Her insan takdir edilmeye ihtiyaç duyar.', 'Günlük', 36, true],
  ['w_rajul', 'رَجُلٌ', 'recul', 'ر-ج-ل', 'İsim', 'Fasih', 'Adam, erkek', 'Çoğulu: رِجَالٌ (ricâl).', 'هٰذَا الرَّجُلُ طَيِّبُ الْقَلْبِ.', 'Bu adam iyi kalpli.', 'Günlük', 32, true],
  ['w_imraah', 'اِمْرَأَةٌ', 'imree', 'م-ر-أ', 'İsim', 'Fasih', 'Kadın', 'Çoğulu: نِسَاءٌ (nisâ).', 'اِمْرَأَةٌ ذَكِيَّةٌ وَنَشِيطَةٌ.', 'Zeki ve çalışkan bir kadın.', 'Günlük', 33, true],
  ['w_tifl', 'طِفْلٌ', 'tıfl', 'ط-ف-ل', 'İsim', 'Fasih', 'Çocuk, bebek', 'Çoğulu: أَطْفَالٌ (etfâl).', 'يَلْعَبُ الْأَطْفَالُ فِي الْحَدِيقَةِ.', 'Çocuklar bahçede oynuyor.', 'Günlük', 34, true],
  ['w_ailah', 'عَائِلَةٌ', 'âile', 'ع-و-ل', 'İsim', 'Fasih', 'Aile', 'Çoğulu: عَائِلَاتٌ. Eş anlamlısı: أُسْرَةٌ.', 'أُحِبُّ عَائِلَتِي كَثِيرًا.', 'Ailemi çok seviyorum.', 'Günlük', 41, true],
  ['w_ab', 'أَبٌ', 'eb', 'أ-ب-و', 'İsim', 'Fasih', 'Baba', 'Çoğulu: آبَاءٌ (âbâ).', 'أَبِي مُعَلِّمٌ مُخْلِصٌ.', 'Babam özverili bir öğretmen.', 'Günlük', 39, true],
  ['w_umm', 'أُمٌّ', 'ümm', 'أ-م-م', 'İsim', 'Fasih', 'Anne', 'Çoğulu: أُمَّهَاتٌ (ümmehât).', 'أُمِّي تَطْبُخُ طَعَامًا لَذِيذًا.', 'Annem lezzetli yemek pişirir.', 'Günlük', 43, true],
  ['w_akh', 'أَخٌ', 'eh', 'أ-خ-و', 'İsim', 'Fasih', 'Erkek kardeş, ağabey', 'Çoğulu: إِخْوَةٌ / إِخْوَانٌ.', 'أَخِي الْكَبِيرُ طَبِيبٌ.', 'Ağabeyim doktordur.', 'Günlük', 35, true],
  ['w_ukht', 'أُخْتٌ', 'uht', 'أ-خ-و', 'İsim', 'Fasih', 'Kız kardeş, abla', 'Çoğulu: أَخَوَاتٌ.', 'تَدْرُسُ أُخْتِي فِي الْخَارِجِ.', 'Kız kardeşim yurt dışında okuyor.', 'Günlük', 34, true],
  ['w_ibn', 'اِبْنٌ', 'ibn', 'ب-ن-ي', 'İsim', 'Fasih', 'Oğul, erkek evlat', 'Çoğulu: أَبْنَاءٌ (ebnâ).', 'اِبْنُهُ يُحِبُّ الْقِرَاءَةَ.', 'Oğlu okumayı seviyor.', 'Günlük', 31, true],
  ['w_bint', 'بِنْتٌ', 'bint', 'ب-ن-ي', 'İsim', 'Fasih', 'Kız, kız evlat', 'Çoğulu: بَنَاتٌ (benât).', 'بِنْتِي تَتَعَلَّمُ الرَّسْمَ.', 'Kızım resim öğreniyor.', 'Günlük', 32, true],
  ['w_sadiq', 'صَدِيقٌ', 'sadîk', 'ص-د-ق', 'İsim', 'Fasih', 'Arkadaş, dost', 'Çoğulu: أَصْدِقَاءُ. Müennesi: صَدِيقَةٌ.', 'هُوَ صَدِيقِي مُنْذُ الطُّفُولَةِ.', 'O çocukluğumdan beri dostum.', 'Günlük', 44, true],
  ['w_jar', 'جَارٌ', 'câr', 'ج-و-ر', 'İsim', 'Fasih', 'Komşu', 'Çoğulu: جِيرَانٌ (cîrân).', 'جَارُنَا شَخْصٌ كَرِيمٌ.', 'Komşumuz cömert bir insan.', 'Günlük', 26, true],
  ['w_muallim', 'مُعَلِّمٌ', 'muallim', 'ع-ل-م', 'İsim', 'Fasih', 'Öğretmen, hoca', 'Çoğulu: مُعَلِّمُونَ. Eş anlamlısı: أُسْتَاذٌ.', 'شَرَحَ الْمُعَلِّمُ الْقَاعِدَةَ بِوُضُوحٍ.', 'Öğretmen kuralı açıkça anlattı.', 'Akademik', 35, true],
  ['w_talib', 'طَالِبٌ', 'tâlib', 'ط-ل-ب', 'İsim', 'Fasih', 'Öğrenci, talebe', 'Çoğulu: طُلَّابٌ (tullâb).', 'الطُّلَّابُ مُسْتَعِدُّونَ لِلِامْتِحَانِ.', 'Öğrenciler sınava hazır.', 'Akademik', 37, true],
  ['w_tabib', 'طَبِيبٌ', 'tabîb', 'ط-ب-ب', 'İsim', 'Fasih', 'Doktor, hekim', 'Çoğulu: أَطِبَّاءُ (etıbbâ).', 'زُرْتُ الطَّبِيبَ صَبَاحًا.', 'Sabah doktora gittim.', 'Günlük', 34, true],
  ['w_muhandis', 'مُهَنْدِسٌ', 'mühendis', 'ه-ن-د-س', 'İsim', 'Fasih', 'Mühendis', 'Çoğulu: مُهَنْدِسُونَ.', 'أُخْتِي مُهَنْدِسَةُ بَرْمَجِيَّاتٍ.', 'Kız kardeşim yazılım mühendisi.', 'Ticari', 31, true],
  ['w_dayf', 'ضَيْفٌ', 'dayf', 'ض-ي-ف', 'İsim', 'Fasih', 'Misafir, konuk', 'Çoğulu: ضُيُوفٌ (duyûf).', 'لَدَيْنَا ضُيُوفٌ هٰذَا الْمَسَاءَ.', 'Bu akşam misafirlerimiz var.', 'Günlük', 28, true],

  // === DOĞA, VÜCUT & ZAMAN ===
  ['w_shams', 'شَمْسٌ', 'şems', 'ش-م-س', 'İsim', 'Fasih', 'Güneş', 'Çoğulu: شُمُوسٌ. Müennes isimdir.', 'الشَّمْسُ سَاطِعَةٌ الْيَوْمَ.', 'Güneş bugün parlak.', 'Günlük', 40, true],
  ['w_qamar', 'قَمَرٌ', 'kamer', 'ق-م-ر', 'İsim', 'Fasih', 'Ay (gök cismi)', 'Çoğulu: أَقْمَارٌ.', 'الْقَمَرُ مُنِيرٌ فِي السَّمَاءِ.', 'Ay gökyüzünde aydınlık.', 'Günlük', 36, true],
  ['w_sama', 'سَمَاءٌ', 'semâ', 'س-م-و', 'İsim', 'Fasih', 'Gökyüzü, sema', 'Çoğulu: سَمَاوَاتٌ.', 'السَّمَاءُ صَافِيَةٌ وَزَرْقَاءُ.', 'Gökyüzü berrak ve mavi.', 'Günlük', 34, true],
  ['w_ard', 'أَرْضٌ', 'ard', 'أ-ر-ض', 'İsim', 'Fasih', 'Yer, toprak, dünya, yeryüzü', 'Çoğulu: أَرَاضٍ.', 'الْأَرْضُ رَطْبَةٌ بَعْدَ الْمَطَرِ.', 'Yağmurdan sonra toprak ıslak.', 'Günlük', 33, true],
  ['w_ma', 'مَاءٌ', 'mâ', 'م-و-ه', 'İsim', 'Fasih', 'Su', 'Çoğulu: مِيَاهٌ (miyâh).', 'أُرِيدُ زُجَاجَةَ مَاءٍ بَارِدٍ.', 'Soğuk bir şişe su istiyorum.', 'Günlük', 52, true],
  ['w_nar', 'نَارٌ', 'nâr', 'ن-و-ر', 'İsim', 'Fasih', 'Ateş', 'Çoğulu: نِيرَانٌ.', 'اِحْتَرِسْ، النَّارُ حَارَّةٌ.', 'Dikkat et, ateş sıcak.', 'Günlük', 30, true],
  ['w_hawa', 'هَوَاءٌ', 'hevâ', 'ه-و-ي', 'İsim', 'Fasih', 'Hava, rüzgâr', 'Günlükte hava durumu için طَقْسٌ de kullanılır.', 'الْهَوَاءُ بَارِدٌ فِي الصَّبَاحِ.', 'Sabah hava serin.', 'Günlük', 31, true],
  ['w_bahr', 'بَحْرٌ', 'bahr', 'ب-ح-ر', 'İsim', 'Fasih', 'Deniz', 'Çoğulu: بِحَارٌ / بُحُورٌ.', 'أُحِبُّ الْمَشْيَ بِجَانِبِ الْبَحْرِ.', 'Deniz kenarında yürümeyi severim.', 'Günlük', 37, true],
  ['w_nahr', 'نَهْرٌ', 'nehr', 'ن-ه-ر', 'İsim', 'Fasih', 'Nehir, ırmak', 'Çoğulu: أَنْهَارٌ.', 'يَمُرُّ النَّهْرُ مِنْ وَسَطِ الْقَرْيَةِ.', 'Nehir köyün ortasından geçiyor.', 'Günlük', 26, true],
  ['w_jabal', 'جَبَلٌ', 'cebel', 'ج-ب-ل', 'İsim', 'Fasih', 'Dağ', 'Çoğulu: جِبَالٌ (cibâl).', 'الثَّلْجُ يُغَطِّي قِمَّةَ الْجَبَلِ.', 'Kar dağın zirvesini kaplıyor.', 'Günlük', 28, true],
  ['w_shajarah', 'شَجَرَةٌ', 'şecere', 'ش-ج-ر', 'İsim', 'Fasih', 'Ağaç', 'Çoğulu: أَشْجَارٌ.', 'جَلَسْنَا تَحْتَ ظِلِّ الشَّجَرَةِ.', 'Ağacın gölgesinde oturduk.', 'Günlük', 29, true],
  ['w_wardah', 'وَرْدَةٌ', 'verde', 'و-ر-د', 'İsim', 'Fasih', 'Gül, çiçek', 'Çoğulu: وُرُودٌ. Çiçek genel: زَهْرَةٌ.', 'أَهْدَانِي وَرْدَةً حَمْرَاءَ.', 'Bana kırmızı bir gül hediye etti.', 'Günlük', 30, true],
  ['w_nur', 'نُورٌ', 'nûr', 'ن-و-ر', 'İsim', 'Fasih', 'Işık, aydınlık, nur', 'Çoğulu: أَنْوَارٌ.', 'دَخَلَ النُّورُ مِنَ النَّافِذَةِ.', 'Işık pencereden içeri girdi.', 'Günlük', 35, true],
  ['w_ras', 'رَأْسٌ', 're’s', 'ر-أ-س', 'İsim', 'Fasih', 'Baş, kafa, tepe', 'Çoğulu: رُؤُوسٌ.', 'أَشْعُرُ بِأَلَمٍ فِي رَأْسِي.', 'Başımda ağrı hissediyorum.', 'Günlük', 28, true],
  ['w_ayn', 'عَيْنٌ', 'ayn', 'ع-ي-ن', 'İsim', 'Fasih', 'Göz, pınar, kaynak', 'Çoğulu: عُيُونٌ.', 'عَيْنَاهُ مُتْعَبَتَانِ مِنَ الشَّاشَةِ.', 'Gözleri ekrandan yorulmuş.', 'Günlük', 31, true],
  ['w_yad', 'يَدٌ', 'yed', 'ي-د-ي', 'İsim', 'Fasih', 'El', 'Çoğulu: أَيْدٍ. İki el: يَدَانِ.', 'اِغْسِلْ يَدَيْكَ قَبْلَ الطَّعَامِ.', 'Yemekten önce ellerini yıka.', 'Günlük', 32, true],
  ['w_qalb', 'قَلْبٌ', 'kalb', 'ق-ل-ب', 'İsim', 'Fasih', 'Kalp, yürek, gönül, merkez', 'Çoğulu: قُلُوبٌ (kulûb).', 'لَهُ قَلْبٌ رَحِيمٌ.', 'Merhametli bir kalbi var.', 'Günlük', 41, true],
  ['w_aql', 'عَقْلٌ', 'akl', 'ع-ق-ل', 'İsim', 'Fasih', 'Akıl, zihin, us', 'Çoğulu: عُقُولٌ.', 'الْعَقْلُ السَّلِيمُ فِي الْجِسْمِ السَّلِيمِ.', 'Sağlam kafa sağlam vücutta bulunur.', 'Akademik', 33, true],
  ['w_lisan', 'لِسَانٌ', 'lisân', 'ل-س-ن', 'İsim', 'Fasih', 'Dil (organ ve konuşma dili)', 'Çoğulu: أَلْسِنَةٌ. Modern kullanımda dil: لُغَةٌ.', 'يَتَحَدَّثُ بِلِسَانٍ فَصِيحٍ.', 'Düzgün ve akıcı bir dille konuşuyor.', 'Akademik', 29, true],
  ['w_yawm', 'يَوْمٌ', 'yevm', 'ي-و-م', 'İsim', 'Fasih', 'Gün', 'Çoğulu: أَيَّامٌ (eyyâm).', 'هٰذَا يَوْمٌ جَمِيلٌ جِدًّا.', 'Bugün çok güzel bir gün.', 'Günlük', 42, true],
  ['w_laylah', 'لَيْلَةٌ', 'leyle', 'ل-ي-ل', 'İsim', 'Fasih', 'Gece', 'Çoğulu: لَيَالٍ (leyâlî).', 'كَانَتْ لَيْلَةً هَادِئَةً.', 'Sakin bir geceydi.', 'Günlük', 31, true],
  ['w_sabah', 'صَبَاحٌ', 'sabâh', 'ص-ب-ح', 'İsim', 'Fasih', 'Sabah', 'Sabahleyin: صَبَاحًا.', 'أَسْتَيْقِظُ بَاكِرًا فِي الصَّبَاحِ.', 'Sabahları erken uyanırım.', 'Günlük', 34, true],
  ['w_masa', 'مَسَاءٌ', 'mesâ', 'م-س-و', 'İsim', 'Fasih', 'Akşam', 'Akşamleyin: مَسَاءً.', 'سَنَتَقَابَلُ فِي الْمَسَاءِ.', 'Akşam buluşacağız.', 'Günlük', 32, true],
  ['w_saah', 'سَاعَةٌ', 'sâa', 'س-و-ع', 'İsim', 'Fasih', 'Saat, zaman dilimi', 'Çoğulu: سَاعَاتٌ.', 'كَمِ السَّاعَةُ الْآنَ؟', 'Şu an saat kaç?', 'Günlük', 39, true],
  ['w_daqiqah', 'دَقِيقَةٌ', 'dakîka', 'د-ق-ق', 'İsim', 'Fasih', 'Dakika', 'Çoğulu: دَقَائِقُ.', 'اِنْتَظِرْ خَمْسَ دَقَائِقَ.', 'Beş dakika bekle.', 'Günlük', 30, true],
  ['w_usbu', 'أُسْبُوعٌ', 'usbû‘', 'س-ب-ع', 'İsim', 'Fasih', 'Hafta', 'Çoğulu: أَسَابِيعُ.', 'سَأُسَافِرُ بَعْدَ أُسْبُوعٍ.', 'Bir hafta sonra seyahat edeceğim.', 'Günlük', 29, true],
  ['w_shahr', 'شَهْرٌ', 'şehr', 'ش-ه-ر', 'İsim', 'Fasih', 'Ay (takvim)', 'Çoğulu: شُهُورٌ / أَشْهُرٌ.', 'تَعَلَّمْتُ الْكَثِيرَ هٰذَا الشَّهْرَ.', 'Bu ay çok şey öğrendim.', 'Günlük', 28, true],
  ['w_sanah', 'سَنَةٌ', 'sene', 'س-ن-و', 'İsim', 'Fasih', 'Yıl, sene', 'Çoğulu: سَنَوَاتٌ. Eş anlamlısı: عَامٌ.', 'أَعِيشُ هُنَا مُنْذُ ثَلَاثِ سَنَوَاتٍ.', 'Üç yıldır burada yaşıyorum.', 'Günlük', 33, true],
  ['w_alyawm', 'الْيَوْمَ', 'el-yevm', 'ي-و-م', 'İsim', 'Fasih', 'Bugün', 'Zaman zarfı olarak kullanılır.', 'الْيَوْمَ الْجَوُّ مُشْمِسٌ.', 'Bugün hava güneşli.', 'Günlük', 38, true],
  ['w_ams', 'أَمْسِ', 'ems', 'م-س-و', 'İsim', 'Fasih', 'Dün', 'Geçmiş gün bildirir.', 'رَأَيْتُهُ أَمْسِ فِي السُّوقِ.', 'Dün onu çarşıda gördüm.', 'Günlük', 33, true],
  ['w_ghadan', 'غَدًا', 'gaden', 'غ-د-و', 'İsim', 'Fasih', 'Yarın', 'Gelecek gün bildirir.', 'أُرَاكِ غَدًا صَبَاحًا.', 'Yarın sabah görüşürüz.', 'Günlük', 36, true],
  ['w_waqt', 'وَقْتٌ', 'vakt', 'و-ق-ت', 'İsim', 'Fasih', 'Zaman, vakit', 'Çoğulu: أَوْقَاتٌ.', 'هَلْ عِنْدَكَ وَقْتٌ لِلْحَدِيثِ؟', 'Konuşmak için vaktin var mı?', 'Günlük', 37, true],

  // === YİYECEK & İÇECEK ===
  ['w_taam', 'طَعَامٌ', 'taâm', 'ط-ع-م', 'İsim', 'Fasih', 'Yemek, yiyecek', 'Çoğulu: أَطْعِمَةٌ. Günlükte أَكْلٌ.', 'الطَّعَامُ التُّرْكِيُّ لَذِيذٌ.', 'Türk yemekleri lezzetlidir.', 'Günlük', 35, true],
  ['w_khubz', 'خُبْزٌ', 'hubz', 'خ-ب-ز', 'İsim', 'Fasih', 'Ekmek', 'Mısır lehçesinde عَيْشٌ (eyş) denir.', 'اِشْتَرَيْتُ خُبْزًا طَازَجًا.', 'Taze ekmek satın aldım.', 'Günlük', 33, true],
  ['w_shay', 'شَايٌ', 'şây', '—', 'İsim', 'Fasih', 'Çay', 'Nane çayı: شَايٌ بِالنَّعْنَاعِ.', 'هَلْ تُحِبُّ الشَّايَ؟', 'Çay sever misin?', 'Günlük', 37, true],
  ['w_qahwah', 'قَهْوَةٌ', 'kahve', 'ق-ه-و', 'İsim', 'Fasih', 'Kahve', 'Türk kahvesi: قَهْوَةٌ تُرْكِيَّةٌ.', 'فِنْجَانُ قَهْوَةٍ مِنْ فَضْلِكَ.', 'Lütfen bir fincan kahve.', 'Günlük', 41, true],
  ['w_halib', 'حَلِيبٌ', 'halîb', 'ح-ل-ب', 'İsim', 'Fasih', 'Süt', 'Mısır ve Körfez’de لَبَنٌ (leben) de denir.', 'أَشْرَبُ الْحَلِيبَ صَبَاحًا.', 'Sabah süt içerim.', 'Günlük', 29, true],
  ['w_sukkar', 'سُكَّرٌ', 'sükker', 'س-ك-ر', 'İsim', 'Fasih', 'Şeker', 'Az şekerli: قَلِيلُ السُّكَّرِ.', 'قَهْوَتِي بِسُكَّرٍ قَلِيلٍ.', 'Kahvem az şekerli olsun.', 'Günlük', 28, true],
  ['w_milh', 'مِلْحٌ', 'milh', 'م-ل-ح', 'İsim', 'Fasih', 'Tuz', 'Tuzlu: مَالِحٌ.', 'نَاقِصُ مِلْحٍ قَلِيلًا.', 'Biraz tuzu eksik.', 'Günlük', 24, true],
  ['w_lahm', 'لَحْمٌ', 'lahm', 'ل-ح-م', 'İsim', 'Fasih', 'Et', 'Çoğulu: لُحُومٌ.', 'لَا آكُلُ اللَّحْمَ كَثِيرًا.', 'Çok et yemem.', 'Günlük', 27, true],
  ['w_samak', 'سَمَكٌ', 'semek', 'س-م-ك', 'İsim', 'Fasih', 'Balık', 'Tekili: سَمَكَةٌ.', 'السَّمَكُ الطَّازَجُ مُفِيدٌ.', 'Taze balık faydalıdır.', 'Günlük', 28, true],
  ['w_fakihah', 'فَاكِهَةٌ', 'fâkihe', 'ف-ك-ه', 'İsim', 'Fasih', 'Meyve', 'Çoğulu: فَوَاكِهُ.', 'أُفَضِّلُ الْفَاكِهَةَ الْمَوْسِمِيَّةَ.', 'Mevsim meyvesini tercih ederim.', 'Günlük', 26, true],
  ['w_tuffah', 'تُفَّاحٌ', 'tuffâh', 'ت-ف-ح', 'İsim', 'Fasih', 'Elma', 'Tekili: تُفَّاحَةٌ.', 'أَكَلْتُ تُفَّاحَةً حَمْرَاءَ.', 'Kırmızı bir elma yedim.', 'Günlük', 25, true],

  // === SOYUT KAVRAMLAR ===
  ['w_ilm', 'عِلْمٌ', 'ilm', 'ع-ل-م', 'İsim', 'Fasih', 'Bilgi, ilim, bilim', 'Çoğulu: عُلُومٌ (ulûm). Türkçeye doğrudan geçmiştir.', 'طَلَبُ الْعِلْمِ رِحْلَةٌ طَوِيلَةٌ.', 'İlim arayışı uzun bir yolculuktur.', 'Akademik', 47, true],
  ['w_haqiqah', 'حَقِيقَةٌ', 'hakîka', 'ح-ق-ق', 'İsim', 'Fasih', 'Gerçek, hakikat', 'Çoğulu: حَقَائِقُ.', 'فِي الْحَقِيقَةِ، الْأَمْرُ بَسِيطٌ.', 'Gerçekte konu oldukça basit.', 'Günlük', 34, true],
  ['w_hikmah', 'حِكْمَةٌ', 'hikme', 'ح-ك-م', 'İsim', 'Fasih', 'Bilgelik, hikmet, özdeyiş', 'Çoğulu: حِكَمٌ.', 'الصَّبْرُ مِنْ أَعْظَمِ الْحِكَمِ.', 'Sabır en büyük bilgeliklerdendir.', 'Akademik', 32, true],
  ['w_hubb', 'حُبٌّ', 'hubb', 'ح-ب-ب', 'İsim', 'Fasih', 'Sevgi, aşk, muhabbet', 'Muhabbet ve bağlılık bildirir.', 'الْحُبُّ يَبْنِي الْجُسُورَ.', 'Sevgi köprüler kurar.', 'Günlük', 43, true],
  ['w_khayr', 'خَيْرٌ', 'hayr', 'خ-ي-ر', 'İsim', 'Fasih', 'İyilik, hayır, daha iyi', 'Zıddı: شَرٌّ (şerr).', 'الْخَيْرُ لَا يَضِيعُ أَبَدًا.', 'İyilik asla kaybolmaz.', 'Günlük', 38, true],
  ['w_salam', 'سَلَامٌ', 'selâm', 'س-ل-م', 'İsim', 'Fasih', 'Barış, esenlik, huzur', 'Selamlaşma ve barış anlamı taşır.', 'نُرِيدُ السَّلَامَ لِلْجَمِيعِ.', 'Herkes için barış istiyoruz.', 'Günlük', 46, true],
  ['w_hurriyah', 'حُرِّيَّةٌ', 'hurriyye', 'ح-ر-ر', 'İsim', 'Fasih', 'Özgürlük, hürriyet', 'Çoğulu: حُرِّيَّاتٌ.', 'الْحُرِّيَّةُ حَقٌّ أَسَاسِيٌّ.', 'Özgürlük temel bir haktır.', 'Akademik', 33, true],
  ['w_adl', 'عَدْلٌ', 'adl', 'ع-د-ل', 'İsim', 'Fasih', 'Adalet, hakkaniyet', 'Eş anlamlısı: عَدَالَةٌ.', 'الْعَدْلُ أَسَاسُ الْمُلْكِ.', 'Adalet mülkün temelidir.', 'Akademik', 35, true],
  ['w_sabr', 'صَبْرٌ', 'sabr', 'ص-ب-ر', 'İsim', 'Fasih', 'Sabır, dayanıklılık, metanet', 'Klasik ve modern Arapçada aynı derinliği korur.', 'بِالصَّبْرِ وَالْعَمَلِ نَصِلُ إِلَى الْهَدَفِ.', 'Sabır ve çalışmayla hedefe ulaşırız.', 'Günlük', 41, true],
  ['w_amal_hope', 'أَمَلٌ', 'emel', 'أ-م-ل', 'İsim', 'Fasih', 'Umut, ümit', 'Çoğulu: آمَالٌ.', 'لَا تَفْقِدِ الْأَمَلَ أَبَدًا.', 'Umudunu asla kaybetme.', 'Günlük', 39, true],
  ['w_farah', 'فَرَحٌ', 'ferah', 'ف-ر-ح', 'İsim', 'Fasih', 'Sevinç, neşe, mutluluk', 'Zıddı: حُزْنٌ (hüzn).', 'شَعَرْتُ بِفَرَحٍ كَبِيرٍ.', 'Büyük bir sevinç hissettim.', 'Günlük', 30, true],
  ['w_huzn', 'حُزْنٌ', 'hüzn', 'ح-ز-ن', 'İsim', 'Fasih', 'Üzüntü, keder, hüzün', 'Zıddı: فَرَحٌ.', 'بَعْدَ الْحُزْنِ يَأْتِي الْفَرَجُ.', 'Üzüntüden sonra ferahlık gelir.', 'Günlük', 28, true],
  ['w_khawf', 'خَوْفٌ', 'havf', 'خ-و-ف', 'İsim', 'Fasih', 'Korku, endişe', 'Korkmak: خَافَ.', 'لَا تَشْعُرْ بِالْخَوْفِ.', 'Korku hissetme.', 'Günlük', 27, true],
  ['w_thiqah', 'ثِقَةٌ', 'sika', 'و-ث-ق', 'İsim', 'Fasih', 'Güven, itimat', 'Özgüven: ثِقَةٌ بِالنَّفْسِ.', 'الثِّقَةُ تُبْنَى مَعَ الْوَقْتِ.', 'Güven zamanla inşa edilir.', 'Günlük', 30, true],
  ['w_hayat', 'حَيَاةٌ', 'hayât', 'ح-ي-ي', 'İsim', 'Fasih', 'Hayat, yaşam', 'Zıddı: مَوْتٌ (mevt).', 'الْحَيَاةُ جَمِيلَةٌ بِالتَّفَاؤُلِ.', 'Hayat iyimserlikle güzeldir.', 'Günlük', 44, true],
  ['w_tariq', 'طَرِيقٌ', 'tarîk', 'ط-ر-ق', 'İsim', 'Fasih', 'Yol, güzergâh, yöntem', 'Çoğulu: طُرُقٌ. عَنْ طَرِيقِ: aracılığıyla.', 'أَرْسَلْتُ الْمَلَفَّ عَنْ طَرِيقِ الْبَرِيدِ.', 'Dosyayı posta aracılığıyla gönderdim.', 'Ticari', 34, true],
  ['w_fikrah', 'فِكْرَةٌ', 'fikre', 'ف-ك-ر', 'İsim', 'Fasih', 'Fikir, düşünce', 'Çoğulu: أَفْكَارٌ.', 'هٰذِهِ فِكْرَةٌ رَائِعَةٌ!', 'Bu harika bir fikir!', 'Günlük', 35, true],
  ['w_mushkilah', 'مُشْكِلَةٌ', 'müşkile', 'ش-ك-ل', 'İsim', 'Fasih', 'Sorun, problem, mesele', 'Çoğulu: مَشَاكِلُ. لَا مُشْكِلَةَ: sorun değil.', 'لَا تُوجَدُ مُشْكِلَةٌ أَبَدًا.', 'Hiç sorun yok.', 'Günlük', 37, true],
  ['w_hall', 'حَلٌّ', 'hall', 'ح-ل-ل', 'İsim', 'Fasih', 'Çözüm, çare', 'Çoğulu: حُلُولٌ.', 'وَجَدْنَا حَلًّا سَرِيعًا.', 'Hızlı bir çözüm bulduk.', 'Ticari', 31, true],
  ['w_najah', 'نَجَاحٌ', 'necâh', 'ن-ج-ح', 'İsim', 'Fasih', 'Başarı', 'Başarmak: نَجَحَ.', 'أَتَمَنَّى لَكَ النَّجَاحَ.', 'Sana başarılar dilerim.', 'Günlük', 36, true],
  ['w_tawasul', 'تَوَاصُلٌ', 'tevâsul', 'و-ص-ل', 'İsim', 'Fasih', 'İletişim, temas, bağlantı', 'وَسَائِلُ التَّوَاصُلِ: iletişim araçları.', 'شُكْرًا عَلَى تَوَاصُلِكُمُ السَّرِيعِ.', 'Hızlı iletişiminiz için teşekkürler.', 'Ticari', 33, true],
  ['w_lughah', 'لُغَةٌ', 'luga', 'ل-غ-و', 'İsim', 'Fasih', 'Dil, lisan', 'Çoğulu: لُغَاتٌ.', 'اللُّغَةُ الْعَرَبِيَّةُ غَنِيَّةٌ.', 'Arapça zengin bir dildir.', 'Akademik', 42, true],
  ['w_kalimah', 'كَلِمَةٌ', 'kelime', 'ك-ل-م', 'İsim', 'Fasih', 'Kelime, sözcük, söz', 'Çoğulu: كَلِمَاتٌ.', 'بَحَثْتُ عَنْ هٰذِهِ الْكَلِمَةِ.', 'Bu kelimeyi aradım.', 'Günlük', 40, true],
  ['w_mana', 'مَعْنًى', 'ma‘nâ', 'ع-ن-ي', 'İsim', 'Fasih', 'Anlam, mana', 'Çoğulu: مَعَانٍ.', 'مَا مَعْنَى هٰذِهِ الْكَلِمَةِ؟', 'Bu kelimenin anlamı nedir?', 'Akademik', 39, true],
  ['w_qamus', 'قَامُوسٌ', 'kâmûs', 'ق-م-س', 'İsim', 'Fasih', 'Sözlük, lügat', 'Çoğulu: قَوَامِيسُ. Eş anlamlısı: مُعْجَمٌ.', 'هٰذَا قَامُوسٌ عَرَبِيٌّ تُرْكِيٌّ.', 'Bu bir Arapça-Türkçe sözlüktür.', 'Akademik', 45, true],
  ['w_khabar', 'خَبَرٌ', 'haber', 'خ-ب-ر', 'İsim', 'Fasih', 'Haber, bilgi', 'Çoğulu: أَخْبَارٌ (ahbâr).', 'مَا الْأَخْبَارُ الْجَدِيدَةُ؟', 'Yeni haberler neler?', 'Günlük', 31, true],

  // === SIFATLAR ===
  ['w_jamil', 'جَمِيلٌ', 'cemîl', 'ج-م-ل', 'İsim', 'Fasih', 'Güzel, hoş', 'Müennesi: جَمِيلَةٌ.', 'هٰذَا مَنْظَرٌ جَمِيلٌ جِدًّا.', 'Bu çok güzel bir manzara.', 'Günlük', 45, true],
  ['w_kabir', 'كَبِيرٌ', 'kebîr', 'ك-ب-ر', 'İsim', 'Fasih', 'Büyük, yaşça büyük', 'Çoğulu: كِبَارٌ. Zıddı: صَغِيرٌ.', 'عِنْدَهُمَا بَيْتٌ كَبِيرٌ.', 'Büyük bir evleri var.', 'Günlük', 40, true],
  ['w_saghir', 'صَغِيرٌ', 'sagîr', 'ص-غ-ر', 'İsim', 'Fasih', 'Küçük, ufak, genç', 'Çoğulu: صِغَارٌ. Zıddı: كَبِيرٌ.', 'حَقِيبَةٌ صَغِيرَةٌ وَخَفِيفَةٌ.', 'Küçük ve hafif bir çanta.', 'Günlük', 38, true],
  ['w_jadid', 'جَدِيدٌ', 'cedîd', 'ج-د-د', 'İsim', 'Fasih', 'Yeni', 'Zıddı: قَدِيمٌ (kadîm).', 'أَقْرَأُ رِوَايَةً جَدِيدَةً.', 'Yeni bir roman okuyorum.', 'Günlük', 41, true],
  ['w_qadim', 'قَدِيمٌ', 'kadîm', 'ق-د-م', 'İsim', 'Fasih', 'Eski, kadim', 'Zıddı: جَدِيدٌ.', 'زُرْنَا الْمَدِينَةَ الْقَدِيمَةَ.', 'Eski şehri ziyaret ettik.', 'Günlük', 35, true],
  ['w_sari', 'سَرِيعٌ', 'serî‘', 'س-ر-ع', 'İsim', 'Fasih', 'Hızlı, çabuk, süratli', 'Zıddı: بَطِيءٌ.', 'الْإِنْتَرْنِتُ سَرِيعٌ هُنَا.', 'Burada internet hızlı.', 'Günlük', 33, true],
  ['w_bati', 'بَطِيءٌ', 'batî', 'ب-ط-أ', 'İsim', 'Fasih', 'Yavaş, ağır', 'Zıddı: سَرِيعٌ.', 'السَّيْرُ بَطِيءٌ الْيَوْمَ.', 'Bugün trafik yavaş.', 'Günlük', 26, true],
  ['w_tawil', 'طَوِيلٌ', 'tavîl', 'ط-و-ل', 'İsim', 'Fasih', 'Uzun, boylu', 'Zıddı: قَصِيرٌ.', 'اِنْتَظَرْنَا وَقْتًا طَوِيلًا.', 'Uzun süre bekledik.', 'Günlük', 31, true],
  ['w_qasir', 'قَصِيرٌ', 'kasîr', 'ق-ص-ر', 'İsim', 'Fasih', 'Kısa', 'Zıddı: طَوِيلٌ.', 'أَرْسَلْتُ لَهُ رِسَالَةً قَصِيرَةً.', 'Ona kısa bir mesaj gönderdim.', 'Günlük', 29, true],
  ['w_qarib', 'قَرِيبٌ', 'karîb', 'ق-ر-ب', 'İsim', 'Fasih', 'Yakın, akraba', 'Zıddı: بَعِيدٌ.', 'الْمَحَطَّةُ قَرِيبَةٌ مِنْ هُنَا.', 'İstasyon buradan yakın.', 'Günlük', 32, true],
  ['w_baid', 'بَعِيدٌ', 'baîd', 'ب-ع-د', 'İsim', 'Fasih', 'Uzak, ırak', 'Zıddı: قَرِيبٌ.', 'الْمَطَارُ بَعِيدٌ عَنِ الْمَرْكَزِ.', 'Havalimanı merkezden uzak.', 'Günlük', 30, true],
  ['w_sahl', 'سَهْلٌ', 'sehl', 'س-ه-ل', 'İsim', 'Fasih', 'Kolay, basit', 'Zıddı: صَعْبٌ.', 'التَّطْبِيقُ سَهْلُ الِاسْتِخْدَامِ.', 'Uygulamanın kullanımı kolay.', 'Günlük', 36, true],
  ['w_sab', 'صَعْبٌ', 'sa‘b', 'ص-ع-ب', 'İsim', 'Fasih', 'Zor, güç', 'Zıddı: سَهْلٌ.', 'الْبِدَايَةُ صَعْبَةٌ وَلٰكِنَّهَا مُمْتِعَةٌ.', 'Başlangıç zor ama keyifli.', 'Günlük', 34, true],
  ['w_kathir', 'كَثِيرٌ', 'kesîr', 'ك-ث-ر', 'İsim', 'Fasih', 'Çok, fazla', 'Zıddı: قَلِيلٌ. Mağrip: بِزَّاف, Şam: كْتِير.', 'عِنْدِي أَعْمَالٌ كَثِيرَةٌ.', 'Çok işim var.', 'Günlük', 39, true],
  ['w_qalil', 'قَلِيلٌ', 'kalîl', 'ق-ل-ل', 'İsim', 'Fasih', 'Az, biraz', 'Zıddı: كَثِيرٌ.', 'أَعْرِفُ الْعَرَبِيَّةَ قَلِيلًا.', 'Azıcık Arapça biliyorum.', 'Günlük', 34, true],
  ['w_qawi', 'قَوِيٌّ', 'kavî', 'ق-و-ي', 'İsim', 'Fasih', 'Güçlü, kuvvetli', 'Zıddı: ضَعِيفٌ.', 'إِرَادَتُهُ قَوِيَّةٌ.', 'İradesi güçlü.', 'Günlük', 29, true],
  ['w_daif', 'ضَعِيفٌ', 'daîf', 'ض-ع-ف', 'İsim', 'Fasih', 'Zayıf, güçsüz', 'Zıddı: قَوِيٌّ.', 'الْإِشَارَةُ ضَعِيفَةٌ هُنَا.', 'Burada sinyal zayıf.', 'Günlük', 26, true],
  ['w_dhaki', 'ذَكِيٌّ', 'zekî', 'ذ-ك-ي', 'İsim', 'Fasih', 'Zeki, akıllı', 'Çoğulu: أَذْكِيَاءُ.', 'سُؤَالٌ ذَكِيٌّ جِدًّا.', 'Çok zekice bir soru.', 'Günlük', 31, true],
  ['w_said', 'سَعِيدٌ', 'saîd', 'س-ع-د', 'İsim', 'Fasih', 'Mutlu, sevinçli', 'Zıddı: حَزِينٌ.', 'أَنَا سَعِيدٌ بِلِقَائِكَ.', 'Seninle tanıştığıma mutluyum.', 'Günlük', 37, true],
  ['w_hazin', 'حَزِينٌ', 'hazîn', 'ح-ز-ن', 'İsim', 'Fasih', 'Üzgün, hüzünlü', 'Zıddı: سَعِيدٌ.', 'لِمَاذَا تَبْدُو حَزِينًا؟', 'Neden üzgün görünüyorsun?', 'Günlük', 28, true],
  ['w_harr', 'حَارٌّ', 'hârr', 'ح-ر-ر', 'İsim', 'Fasih', 'Sıcak', 'Zıddı: بَارِدٌ.', 'الْجَوُّ حَارٌّ فِي الصَّيْفِ.', 'Yazın hava sıcak.', 'Günlük', 31, true],
  ['w_barid', 'بَارِدٌ', 'bârid', 'ب-ر-د', 'İsim', 'Fasih', 'Soğuk, serin', 'Zıddı: حَارٌّ.', 'هٰذَا الشَّايُ بَارِدٌ.', 'Bu çay soğuk.', 'Günlük', 30, true],
  ['w_nazif', 'نَظِيفٌ', 'nazîf', 'ن-ظ-ف', 'İsim', 'Fasih', 'Temiz', 'Zıddı: وَسِخٌ.', 'الْغُرْفَةُ نَظِيفَةٌ وَمُرَتَّبَةٌ.', 'Oda temiz ve düzenli.', 'Günlük', 28, true],
  ['w_ghalin', 'غَالٍ', 'gâlin', 'غ-ل-و', 'İsim', 'Fasih', 'Pahalı, değerli', 'Zıddı: رَخِيصٌ.', 'السِّعْرُ غَالٍ قَلِيلًا.', 'Fiyat biraz pahalı.', 'Ticari', 32, true],
  ['w_rakhis', 'رَخِيصٌ', 'rahîs', 'ر-خ-ص', 'İsim', 'Fasih', 'Ucuz, uygun fiyatlı', 'Zıddı: غَالٍ.', 'هٰذَا الْقَامُوسُ رَخِيصٌ وَمُفِيدٌ.', 'Bu sözlük ucuz ve faydalı.', 'Ticari', 29, true],
  ['w_sahih', 'صَحِيحٌ', 'sahîh', 'ص-ح-ح', 'İsim', 'Fasih', 'Doğru, gerçek, sağlam', 'Zıddı: خَطَأٌ.', 'كَلَامُكَ صَحِيحٌ مِئَةً بِالْمِئَةِ.', 'Sözün yüzde yüz doğru.', 'Günlük', 36, true],
  ['w_khata', 'خَطَأٌ', 'hata', 'خ-ط-أ', 'İsim', 'Fasih', 'Hata, yanlış', 'Çoğulu: أَخْطَاءٌ.', 'نَتَعَلَّمُ مِنْ أَخْطَائِنَا.', 'Hatalarımızdan öğreniriz.', 'Günlük', 31, true],
  ['w_muhimm', 'مُهِمٌّ', 'mühimm', 'ه-م-م', 'İsim', 'Fasih', 'Önemli, mühim', 'Çoğulu: مُهِمَّةٌ (dişil).', 'هٰذِهِ مَعْلُومَةٌ مُهِمَّةٌ.', 'Bu önemli bir bilgi.', 'Günlük', 37, true],
  ['w_jayyid', 'جَيِّدٌ', 'ceyyid', 'ج-و-د', 'İsim', 'Fasih', 'İyi, kaliteli', 'Mısır: كُوَيِّس, Körfez: زَيْن, Mağrip: مَزْيَان.', 'حَالِي جَيِّدٌ الْحَمْدُ لِلّٰهِ.', 'Durumum iyi çok şükür.', 'Günlük', 39, true],
  ['w_sayyi', 'سَيِّئٌ', 'seyyi', 'س-و-أ', 'İsim', 'Fasih', 'Kötü, fena', 'Zıddı: جَيِّدٌ.', 'الطَّقْسُ سَيِّئٌ الْيَوْمَ.', 'Bugün hava kötü.', 'Günlük', 28, true],
  ['w_taban', 'تَعْبَانُ', 'ta‘bân', 'ت-ع-ب', 'İsim', 'Fasih', 'Yorgun, bitkin', 'Müennesi: تَعْبَانَةٌ.', 'أَنَا تَعْبَانُ بَعْدَ الرِّحْلَةِ.', 'Yolculuktan sonra yorgunum.', 'Günlük', 31, true],
  ['w_jai', 'جَائِعٌ', 'câi‘', 'ج-و-ع', 'İsim', 'Fasih', 'Aç', 'Günlükte جُوعَانُ kullanılır.', 'أَنَا جَائِعٌ جِدًّا.', 'Çok açım.', 'Günlük', 29, true],
  ['w_atshan', 'عَطْشَانُ', 'atşân', 'ع-ط-ش', 'İsim', 'Fasih', 'Susamış', 'Susamak: عَطِشَ.', 'أَنَا عَطْشَانُ، أُرِيدُ مَاءً.', 'Susadım, su istiyorum.', 'Günlük', 26, true],

  // === TEMEL FİİLLER (FASİH) ===
  ['w_kataba', 'كَتَبَ', 'ketebe', 'ك-ت-ب', 'Fiil', 'Fasih', 'Yazmak', 'Muzarisi: يَكْتُبُ (yektübü).', 'كَتَبْتُ رِسَالَةً إِلَى صَدِيقِي.', 'Arkadaşıma bir mektup yazdım.', 'Günlük', 44, true],
  ['w_qaraa', 'قَرَأَ', 'kare’e', 'ق-ر-أ', 'Fiil', 'Fasih', 'Okumak', 'Muzarisi: يَقْرَأُ (yakra’ü).', 'أَقْرَأُ الصَّحِيفَةَ كُلَّ صَبَاحٍ.', 'Her sabah gazete okurum.', 'Günlük', 42, true],
  ['w_dhahaba', 'ذَهَبَ', 'zehebe', 'ذ-ه-ب', 'Fiil', 'Fasih', 'Gitmek', 'Muzarisi: يَذْهَبُ (yezhebü).', 'ذَهَبَ إِلَى الْمَكْتَبَةِ.', 'Kütüphaneye gitti.', 'Günlük', 45, true],
  ['w_jaa', 'جَاءَ', 'câ’e', 'ج-ي-أ', 'Fiil', 'Fasih', 'Gelmek', 'Muzarisi: يَجِيءُ. Eş anlamlısı: أَتَى.', 'جَاءَ الضَّيْفُ فِي الْوَقْتِ.', 'Misafir tam vaktinde geldi.', 'Günlük', 39, true],
  ['w_akala', 'أَكَلَ', 'ekele', 'أ-ك-ل', 'Fiil', 'Fasih', 'Yemek (yemek)', 'Muzarisi: يَأْكُلُ (ye’külü).', 'أَكَلْنَا الْفَطُورَ مَعًا.', 'Kahvaltıyı birlikte yedik.', 'Günlük', 38, true],
  ['w_shariba', 'شَرِبَ', 'şeribe', 'ش-ر-ب', 'Fiil', 'Fasih', 'İçmek', 'Muzarisi: يَشْرَبُ (yeşrebü).', 'شَرِبْتُ كُوبَ شَايٍ.', 'Bir bardak çay içtim.', 'Günlük', 36, true],
  ['w_nama', 'نَامَ', 'nâme', 'ن-و-م', 'Fiil', 'Fasih', 'Uyumak', 'Muzarisi: يَنَامُ (yenâmü).', 'نِمْتُ مُبَكِّرًا أَمْسِ.', 'Dün erken uyudum.', 'Günlük', 35, true],
  ['w_istayqaza', 'اِسْتَيْقَظَ', 'isteykaza', 'ي-ق-ظ', 'Fiil', 'Fasih', 'Uyanmak', 'Muzarisi: يَسْتَيْقِظُ.', 'اِسْتَيْقَظْتُ السَّاعَةَ السَّابِعَةَ.', 'Saat yedide uyandım.', 'Günlük', 29, true],
  ['w_fahima', 'فَهِمَ', 'fehime', 'ف-ه-م', 'Fiil', 'Fasih', 'Anlamak, kavramak', 'Muzarisi: يَفْهَمُ (yefhemü).', 'هَلْ فَهِمْتَ قَصْدِي؟', 'Niyetimi anladın mı?', 'Günlük', 41, true],
  ['w_alima', 'عَلِمَ', 'alime', 'ع-ل-م', 'Fiil', 'Fasih', 'Bilmek, haberdar olmak', 'Muzarisi: يَعْلَمُ.', 'أَعْلَمُ أَنَّهُ صَادِقٌ.', 'Onun dürüst olduğunu biliyorum.', 'Günlük', 34, true],
  ['w_arafa', 'عَرَفَ', 'arefe', 'ع-ر-ف', 'Fiil', 'Fasih', 'Tanımak, bilmek', 'Muzarisi: يَعْرِفُ (ya‘rifü).', 'أَعْرِفُ هٰذَا الْمَكَانَ جَيِّدًا.', 'Bu yeri iyi tanıyorum.', 'Günlük', 37, true],
  ['w_arada', 'أَرَادَ', 'erâde', 'ر-و-د', 'Fiil', 'Fasih', 'İstemek, arzu etmek', 'Muzarisi: يُرِيدُ. Şam: بِدِّي, Mısır: عَاوِز.', 'أُرِيدُ أَنْ أَتَعَلَّمَ الْعَرَبِيَّةَ.', 'Arapça öğrenmek istiyorum.', 'Günlük', 46, true],
  ['w_ahabba', 'أَحَبَّ', 'ehabbe', 'ح-ب-ب', 'Fiil', 'Fasih', 'Sevmek, hoşlanmak', 'Muzarisi: يُحِبُّ (yuhibbü).', 'أُحِبُّ قِرَاءَةَ التَّارِيخِ.', 'Tarih okumayı severim.', 'Günlük', 43, true],
  ['w_qala', 'قَالَ', 'kâle', 'ق-و-ل', 'Fiil', 'Fasih', 'Söylemek, demek', 'Muzarisi: يَقُولُ (yekûlü).', 'مَاذَا قَالَ لَكَ؟', 'Sana ne söyledi?', 'Günlük', 40, true],
  ['w_samia', 'سَمِعَ', 'semi‘a', 'س-م-ع', 'Fiil', 'Fasih', 'Duymak, işitmek, dinlemek', 'Muzarisi: يَسْمَعُ.', 'سَمِعْتُ خَبَرًا سَارًّا.', 'Güzel bir haber duydum.', 'Günlük', 35, true],
  ['w_raa', 'رَأَى', 're’â', 'ر-أ-ي', 'Fiil', 'Fasih', 'Görmek', 'Muzarisi: يَرَى. Eş anlamlısı: نَظَرَ (bakmak).', 'رَأَيْتُ الْفِلْمَ أَمْسِ.', 'Filmi dün gördüm.', 'Günlük', 38, true],
  ['w_nazara', 'نَظَرَ', 'nazara', 'ن-ظ-ر', 'Fiil', 'Fasih', 'Bakmak, incelemek', 'Muzarisi: يَنْظُرُ. Genellikle إِلَى ile kullanılır.', 'اُنْظُرْ إِلَى هٰذِهِ الصُّورَةِ.', 'Bu resme bak.', 'Günlük', 31, true],
  ['w_amila', 'عَمِلَ', 'amile', 'ع-م-ل', 'Fiil', 'Fasih', 'Çalışmak, iş yapmak', 'Muzarisi: يَعْمَلُ.', 'أَيْنَ تَعْمَلُ؟', 'Nerede çalışıyorsun?', 'Ticari', 36, true],
  ['w_fataha', 'فَتَحَ', 'feteha', 'ف-ت-ح', 'Fiil', 'Fasih', 'Açmak', 'Muzarisi: يَفْتَحُ. Zıddı: أَغْلَقَ.', 'اِفْتَحِ الْكِتَابَ عَلَى الصَّفْحَةِ الْأُولَى.', 'Kitabı ilk sayfaya aç.', 'Günlük', 33, true],
  ['w_aghlaqa', 'أَغْلَقَ', 'agleka', 'غ-ل-ق', 'Fiil', 'Fasih', 'Kapatmak', 'Muzarisi: يُغْلِقُ. Zıddı: فَتَحَ.', 'أَغْلَقَ الْمَتْجَرُ مُبَكِّرًا.', 'Mağaza erken kapandı.', 'Günlük', 30, true],
  ['w_ata', 'أَعْطَى', 'a‘tâ', 'ع-ط-و', 'Fiil', 'Fasih', 'Vermek', 'Muzarisi: يُعْطِي.', 'أَعْطِنِي دَقِيقَةً مِنْ فَضْلِكَ.', 'Bana bir dakika ver lütfen.', 'Günlük', 34, true],
  ['w_akhadha', 'أَخَذَ', 'ehaze', 'أ-خ-ذ', 'Fiil', 'Fasih', 'Almak', 'Muzarisi: يَأْخُذُ.', 'أَخَذْتُ مَوْعِدًا مَعَ الطَّبِيبِ.', 'Doktordan randevu aldım.', 'Günlük', 33, true],
  ['w_wajada', 'وَجَدَ', 'vecede', 'و-ج-د', 'Fiil', 'Fasih', 'Bulmak', 'Muzarisi: يَجِدُ.', 'وَجَدْتُ مَفَاتِيحِي أَخِيرًا.', 'Sonunda anahtarlarımı buldum.', 'Günlük', 35, true],
  ['w_taallama', 'تَعَلَّمَ', 'te‘alleme', 'ع-ل-م', 'Fiil', 'Fasih', 'Öğrenmek', 'Muzarisi: يَتَعَلَّمُ.', 'أَتَعَلَّمُ كَلِمَةً جَدِيدَةً كُلَّ يَوْمٍ.', 'Her gün yeni bir kelime öğreniyorum.', 'Akademik', 40, true],
  ['w_saada', 'سَاعَدَ', 'sâ‘ade', 'س-ع-د', 'Fiil', 'Fasih', 'Yardım etmek', 'Muzarisi: يُسَاعِدُ.', 'هَلْ يُمْكِنُكَ أَنْ تُسَاعِدَنِي؟', 'Bana yardım edebilir misin?', 'Günlük', 37, true],
  ['w_takallama', 'تَكَلَّمَ', 'tekelleme', 'ك-ل-م', 'Fiil', 'Fasih', 'Konuşmak', 'Muzarisi: يَتَكَلَّمُ. Eş anlamlısı: تَحَدَّثَ.', 'يَتَكَلَّمُ ثَلَاثَ لُغَاتٍ.', 'Üç dil konuşuyor.', 'Günlük', 38, true],
  ['w_intazara', 'اِنْتَظَرَ', 'intezara', 'ن-ظ-ر', 'Fiil', 'Fasih', 'Beklemek', 'Muzarisi: يَنْتَظِرُ.', 'أَنَا أَنْتَظِرُكَ أَمَامَ الْبَابِ.', 'Seni kapının önünde bekliyorum.', 'Günlük', 32, true],
  ['w_rajaa', 'رَجَعَ', 'reca‘a', 'ر-ج-ع', 'Fiil', 'Fasih', 'Dönmek, geri gelmek', 'Muzarisi: يَرْجِعُ. Eş anlamlısı: عَادَ.', 'سَأَرْجِعُ بَعْدَ قَلِيلٍ.', 'Birazdan döneceğim.', 'Günlük', 31, true],
  ['w_safara', 'سَافَرَ', 'sâfere', 'س-ف-ر', 'Fiil', 'Fasih', 'Seyahat etmek, yolculuk yapmak', 'Muzarisi: يُسَافِرُ.', 'سَافَرْنَا إِلَى عَمَّانَ.', 'Amman’a seyahat ettik.', 'Günlük', 32, true],
  ['w_bahatha', 'بَحَثَ', 'behese', 'ب-ح-ث', 'Fiil', 'Fasih', 'Aramak, araştırmak', 'Muzarisi: يَبْحَثُ. عَنْ edatı ile kullanılır.', 'أَبْحَثُ عَنْ كَلِمَةٍ صَعْبَةٍ.', 'Zor bir kelime arıyorum.', 'Akademik', 33, true],
  ['w_dakhala', 'دَخَلَ', 'dehale', 'د-خ-ل', 'Fiil', 'Fasih', 'Girmek', 'Muzarisi: يَدْخُلُ. Zıddı: خَرَجَ.', 'دَخَلَ الْمُدِيرُ إِلَى الْقَاعَةِ.', 'Müdür salona girdi.', 'Günlük', 29, true],
  ['w_kharaja', 'خَرَجَ', 'harece', 'خ-ر-ج', 'Fiil', 'Fasih', 'Çıkmak', 'Muzarisi: يَخْرُجُ. Zıddı: دَخَلَ.', 'خَرَجْتُ مِنَ الْبَيْتِ بَاكِرًا.', 'Evden erken çıktım.', 'Günlük', 30, true],
  ['w_jalasa', 'جَلَسَ', 'celese', 'ج-ل-س', 'Fiil', 'Fasih', 'Oturmak', 'Muzarisi: يَجْلِسُ.', 'جَلَسْنَا فِي الْمَقْهَى.', 'Kafede oturduk.', 'Günlük', 28, true],
  ['w_waqafa', 'وَقَفَ', 'vekafe', 'و-ق-ف', 'Fiil', 'Fasih', 'Durmak, ayağa kalkmak', 'Muzarisi: يَقِفُ.', 'وَقَفَ الْجَمِيعُ اِحْتِرَامًا.', 'Herkes saygıyla ayağa kalktı.', 'Günlük', 27, true],
  ['w_badaa', 'بَدَأَ', 'bede’e', 'ب-د-أ', 'Fiil', 'Fasih', 'Başlamak', 'Muzarisi: يَبْدَأُ. Zıddı: اِنْتَهَى.', 'بَدَأَ الِاجْتِمَاعُ الْآنَ.', 'Toplantı şimdi başladı.', 'Ticari', 31, true],
  ['w_arsala', 'أَرْسَلَ', 'ersele', 'ر-س-ل', 'Fiil', 'Fasih', 'Göndermek, yollamak', 'Muzarisi: يُرْسِلُ.', 'أَرْسَلْتُ لَكَ الرِّسَالَةَ.', 'Sana mesajı gönderdim.', 'Ticari', 30, true],
  ['w_ishtara', 'اِشْتَرَى', 'işterâ', 'ش-ر-ي', 'Fiil', 'Fasih', 'Satın almak', 'Muzarisi: يَشْتَرِي. Zıddı: بَاعَ.', 'اِشْتَرَيْتُ قَمِيصًا جَدِيدًا.', 'Yeni bir gömlek satın aldım.', 'Ticari', 34, true],
  ['w_baa', 'بَاعَ', 'bâ‘a', 'ب-ي-ع', 'Fiil', 'Fasih', 'Satmak', 'Muzarisi: يَبِيعُ. Zıddı: اِشْتَرَى.', 'بَاعَ سَيَّارَتَهُ الْقَدِيمَةَ.', 'Eski arabasını sattı.', 'Ticari', 29, true],
  ['w_dafaa', 'دَفَعَ', 'defe‘a', 'د-ف-ع', 'Fiil', 'Fasih', 'Ödemek, itmek', 'Muzarisi: يَدْفَعُ.', 'دَفَعْتُ الْفَاتُورَةَ بِالْبِطَاقَةِ.', 'Faturayı kartla ödedim.', 'Ticari', 30, true],
  ['w_nasiya', 'نَسِيَ', 'nesiye', 'ن-س-ي', 'Fiil', 'Fasih', 'Unutmak', 'Muzarisi: يَنْسَى. Zıddı: تَذَكَّرَ.', 'آسِفٌ، نَسِيتُ الْمَوْعِدَ.', 'Üzgünüm, randevuyu unuttum.', 'Günlük', 32, true],
  ['w_tadhakkara', 'تَذَكَّرَ', 'tezekkere', 'ذ-ك-ر', 'Fiil', 'Fasih', 'Hatırlamak', 'Muzarisi: يَتَذَكَّرُ. Zıddı: نَسِيَ.', 'تَذَكَّرْتُ اسْمَهُ فَجْأَةً.', 'Adını birden hatırladım.', 'Günlük', 28, true],
  ['w_istataa', 'اِسْتَطَاعَ', 'istetâ‘a', 'ط-و-ع', 'Fiil', 'Fasih', 'Yapabilmek, gücü yetmek', 'Muzarisi: يَسْتَطِيعُ. Eş anlamlısı: قَدَرَ.', 'هَلْ تَسْتَطِيعُ الْحُضُورَ؟', 'Gelebilir misin?', 'Günlük', 33, true],
  ['w_fakkara', 'فَكَّرَ', 'fekkere', 'ف-ك-ر', 'Fiil', 'Fasih', 'Düşünmek', 'Muzarisi: يُفَكِّرُ. فِي edatı ile kullanılır.', 'أُفَكِّرُ فِي السَّفَرِ هٰذَا الصَّيْفَ.', 'Bu yaz seyahat etmeyi düşünüyorum.', 'Günlük', 30, true],
  ['w_saala', 'سَأَلَ', 'se’ele', 'س-أ-ل', 'Fiil', 'Fasih', 'Sormak, istemek', 'Muzarisi: يَسْأَلُ.', 'سَأَلَنِي عَنْ رَأْيِي.', 'Bana fikrimi sordu.', 'Günlük', 32, true],
  ['w_ajaba', 'أَجَابَ', 'ecâbe', 'ج-و-ب', 'Fiil', 'Fasih', 'Cevap vermek, yanıtlamak', 'Muzarisi: يُجِيبُ.', 'أَجَابَ بِسُرْعَةٍ وَلُطْفٍ.', 'Hızla ve nazikçe cevap verdi.', 'Günlük', 29, true],

  // === MISIR LEHÇESİ (15 KELİME) ===
  ['w_izzay', 'إِزَّاي؟', 'izzây', '—', 'İsim', 'Mısır', 'Nasıl?', 'Mısır lehçesinde كَيْفَ yerine kullanılır.', 'إِزَّايَ حَضْرَتَك النَّهَارْدَه؟', 'Bugün nasılsınız efendim?', 'Günlük', 54, true],
  ['w_awiz', 'عَاوِز', 'âviz', 'ع-و-ز', 'Fiil', 'Mısır', 'İstemek, lazım olmak', 'Müennesi: عَاوْزَة. Ayrıca عَايِز de denir.', 'عَاوِز كُبَّايَة شَاي لَوْ سَمَحْت.', 'Müsaitsen bir bardak çay istiyorum.', 'Günlük', 44, true],
  ['w_kuwayyis', 'كُوَيِّس', 'kuvayyis', 'ك-ي-س', 'İsim', 'Mısır', 'İyi, güzel, kaliteli', 'Müennesi: كُوَيِّسَة. Fasih: جَيِّدٌ.', 'الْحَمْدُ لِلّٰه، أَنَا كُوَيِّس النَّهَارْدَه.', 'Çok şükür, bugün iyiyim.', 'Günlük', 41, true],
  ['w_dilwaqti', 'دِلْوَقْتِي', 'dilvakti', 'و-ق-ت', 'İsim', 'Mısır', 'Şimdi, şu an', 'Fasih: الْآنَ. Şam: هَلَّق.', 'عِنْدِي شُغْل دِلْوَقْتِي، أَكَلِّمَك بَعْدَيْن.', 'Şu an işim var, sonra ararım.', 'Günlük', 39, true],
  ['w_awi', 'أَوِي', 'avî', 'ق-و-ي', 'İsim', 'Mısır', 'Çok, fazlasıyla', 'Fasih: جِدًّا / كَثِيرًا.', 'مِصْر جَمِيلَة أَوِي.', 'Mısır çok güzel.', 'Günlük', 37, true],
  ['w_eg_fayn', 'فَيْن؟', 'fên', 'أ-ي-ن', 'İsim', 'Mısır', 'Nerede?', 'Fasih: أَيْنَ.', 'الْمَحَطَّة فَيْن مِن هِنَا؟', 'İstasyon buradan nerede?', 'Sokak', 35, true],
  ['w_eg_eh', 'إِيه؟', 'êh', 'أ-ي-ش', 'İsim', 'Mısır', 'Ne?', 'Fasih: مَاذَا.', 'اِسْمَك إِيه؟', 'Adın ne?', 'Günlük', 42, true],
  ['w_eg_leh', 'لِيه؟', 'lêh', '—', 'İsim', 'Mısır', 'Neden? Niçin?', 'Fasih: لِمَاذَا.', 'زَعْلَان لِيه؟', 'Neden üzgünsün?', 'Günlük', 36, true],
  ['w_eg_imta', 'إِمْتَى؟', 'imtâ', 'م-ت-ي', 'İsim', 'Mısır', 'Ne zaman?', 'Fasih: مَتَى.', 'هَتْرْجَع إِمْتَى؟', 'Ne zaman döneceksin?', 'Günlük', 31, true],
  ['w_eg_min', 'مِين؟', 'mîn', '—', 'İsim', 'Mısır', 'Kim?', 'Fasih: مَنْ.', 'مِين اللِّي كَلِّمَك؟', 'Seni arayan kimdi?', 'Günlük', 30, true],
  ['w_eg_bardu', 'بَرْضُو', 'bardu', '—', 'İsim', 'Mısır', 'De, da, ayrıca, yine de', 'Fasih: أَيْضًا.', 'أَنَا بَرْضُو جَاي مَعَاكُم.', 'Ben de sizinle geliyorum.', 'Günlük', 32, true],
  ['w_eg_khalas', 'خَلَاص', 'halâs', 'خ-ل-ص', 'İsim', 'Mısır', 'Tamam, bitti, yeter', 'Günlükte çok sık kullanılır.', 'خَلَاص مَفِيش مُشْكِلَة.', 'Tamam, hiç sorun yok.', 'Günlük', 38, true],
  ['w_eg_mafish', 'مَافِيش', 'mâfîş', '—', 'Harf', 'Mısır', 'Yok, bulunmuyor', 'Fasih: لَا يُوجَدُ.', 'مَافِيش وَقْت النَّهَارْدَه.', 'Bugün vakit yok.', 'Günlük', 40, true],
  ['w_eg_lissa', 'لِسَّه', 'lisse', 'س-و-ع', 'İsim', 'Mısır', 'Henüz, hâlâ, az önce', 'Bağlama göre "hâlâ" veya "henüz" anlamı verir.', 'لِسَّه مَا وَصَلْش.', 'Henüz ulaşmadı.', 'Günlük', 33, true],
  ['w_eg_mashi', 'مَاشِي', 'mâşî', 'م-ش-ي', 'İsim', 'Mısır', 'Olur, tamam, anlaştık', 'Sözleşirken sık duyulur.', 'مَاشِي، نَتْقَابِل بُكْرَه.', 'Tamam, yarın buluşuruz.', 'Günlük', 34, true],

  // === ŞAM LEHÇESİ (15 KELİME) ===
  ['w_hallaq', 'هَلَّق', 'hallak', 'و-ق-ت', 'İsim', 'Şam', 'Şimdi, şu an', 'Suriye, Lübnan, Ürdün ve Filistin’de çok yaygındır.', 'هَلَّق طَالِعْ مِنِ الْبَيْت.', 'Şimdi evden çıkıyorum.', 'Günlük', 48, true],
  ['w_biddi', 'بِدِّي', 'biddî', 'و-د-د', 'İsim', 'Şam', 'İstiyorum', 'Aslı بِوُدِّي. بِدَّك (istiyorsun), بِدُّو (istiyor).', 'بِدِّي فِنْجَان قَهْوَة بَلَا سُكَّر.', 'Şekersiz bir fincan kahve istiyorum.', 'Günlük', 46, true],
  ['w_lv_kifak', 'كِيفَك؟', 'kîfek', 'ك-ي-ف', 'İsim', 'Şam', 'Nasılsın?', 'Kadın için كِيفِك (kîfik).', 'كِيفَك الْيَوْم، شُو أَخْبَارَك؟', 'Bugün nasılsın, ne var ne yok?', 'Günlük', 44, true],
  ['w_lv_ktir', 'كْتِير', 'ktîr', 'ك-ث-ر', 'İsim', 'Şam', 'Çok, fazlasıyla', 'Fasih: كَثِيرًا. Mağrip: بِزَّاف.', 'مَمْنُون كْتِير عَ الْمُسَاعَدَة.', 'Yardım için çok minnettarım.', 'Günlük', 41, true],
  ['w_lv_shu', 'شُو؟', 'şû', '—', 'İsim', 'Şam', 'Ne?', 'Fasih: مَاذَا.', 'شُو رَأْيَك نِطْلَع؟', 'Dışarı çıkmaya ne dersin?', 'Günlük', 43, true],
  ['w_lv_wayn', 'وَيْن؟', 'veyn', 'أ-ي-ن', 'İsim', 'Şam', 'Nerede? Nereye?', 'Fasih: أَيْنَ.', 'وَيْن رَايِح هَلَّق؟', 'Şimdi nereye gidiyorsun?', 'Günlük', 36, true],
  ['w_lv_leysh', 'لَيْش؟', 'leyş', '—', 'İsim', 'Şam', 'Neden? Niçin?', 'Fasih: لِمَاذَا.', 'لَيْش تَأَخَّرْت؟', 'Neden geciktin?', 'Günlük', 37, true],
  ['w_lv_imta', 'إِيمْتَى؟', 'îmtâ', 'م-ت-ي', 'İsim', 'Şam', 'Ne zaman?', 'Fasih: مَتَى.', 'إِيمْتَى الدَّرْس بَكْرَا؟', 'Yarın ders ne zaman?', 'Günlük', 30, true],
  ['w_lv_mafi', 'مَافِي', 'mâfî', '—', 'Harf', 'Şam', 'Yok', 'Fasih: لَا يُوجَدُ.', 'مَافِي مِشْكِلِة أَبَدًا.', 'Hiç sorun yok.', 'Günlük', 38, true],
  ['w_lv_shway', 'شْوَيّ', 'şveyy', 'ش-ي-أ', 'İsim', 'Şam', 'Biraz, azıcık', 'Fasih: قَلِيلًا.', 'اِسْتَنَّى شْوَيّ مِن فَضْلَك.', 'Lütfen biraz bekle.', 'Günlük', 35, true],
  ['w_lv_bass', 'بَسّ', 'bess', '—', 'Harf', 'Şam', 'Sadece, ama, yeter', 'Hem "yalnızca" hem "ama" anlamında kullanılır.', 'بَدِّي هَاد بَسّ.', 'Sadece bunu istiyorum.', 'Günlük', 34, true],
  ['w_lv_yislamo', 'يَسْلَمُو', 'yislemû', 'س-ل-م', 'Fiil', 'Şam', 'Ellerine sağlık, teşekkürler', 'يَسْلَمُو إِيدَيْك ifadesinin kısa halidir.', 'يَسْلَمُو عَ الضِّيَافِة الْحِلْوِة.', 'Güzel ikram için teşekkürler.', 'Günlük', 39, true],
  ['w_lv_tikram', 'تِكْرَم', 'tikram', 'ك-ر-م', 'Fiil', 'Şam', 'Tabii, başüstüne, rica ederim', 'Nazik kabul ve hizmet cevabıdır.', 'تِكْرَم عَيْنَك، هَلَّق بَجِيبُو.', 'Başüstüne, hemen getiriyorum.', 'Günlük', 37, true],
  ['w_lv_hilu', 'حِلُو', 'hilu', 'ح-ل-و', 'İsim', 'Şam', 'Güzel, hoş, tatlı', 'Müennesi: حِلْوِة.', 'الْمَكَان كْتِير حِلُو.', 'Mekân çok güzel.', 'Günlük', 33, true],
  ['w_lv_hki', 'اِحْكِي', 'ihkî', 'ح-ك-ي', 'Fiil', 'Şam', 'Konuş, anlat, söyle', 'Fasih: تَكَلَّمَ.', 'بَتِحْكِي عَرَبِي مْنِيح.', 'İyi Arapça konuşuyorsun.', 'Günlük', 31, true],

  // === KÖRFEZ LEHÇESİ (14 KELİME) ===
  ['w_shlonak', 'شْلُونَك؟', 'şlônek', 'ل-و-ن', 'İsim', 'Körfez', 'Nasılsın? (erkek için)', 'Kadın için شْلُونِك / شْلُونِش (şlônik) denir.', 'يَا هَلَا، شْلُونَك وَشْلُون أَهْلَك؟', 'Hoş geldin, sen ve ailen nasılsınız?', 'Günlük', 41, true],
  ['w_zayn', 'زَيْن', 'zeyn', 'ز-ي-ن', 'İsim', 'Körfez', 'İyi, hoş, güzel, tamam', 'Körfez ve Irak’ta hem onay hem beğeni bildirir.', 'زَيْن، نَتَلَاقَى بَاچِر.', 'Tamam, yarın buluşuruz.', 'Sokak', 37, true],
  ['w_gf_wajid', 'وَاجِد', 'vâcid', 'و-ج-د', 'İsim', 'Körfez', 'Çok, fazlasıyla', 'Fasih: كَثِيرًا.', 'شُكْرًا وَاجِد يَا أَخُوي.', 'Çok teşekkürler kardeşim.', 'Günlük', 35, true],
  ['w_gf_wish', 'وِش؟', 'viş', '—', 'İsim', 'Körfez', 'Ne?', 'Suudi ve Körfez konuşmasında مَاذَا yerine.', 'وِش الْعِلْم؟', 'Ne haber? Durumlar ne?', 'Günlük', 32, true],
  ['w_gf_abgha', 'أَبْغَى', 'ebgâ', 'ب-غ-ي', 'Fiil', 'Körfez', 'İstiyorum', 'Körfez’in doğusunda أَبِي (ebî) de kullanılır.', 'أَبْغَى قَهْوَة عَرَبِيَّة.', 'Arap kahvesi istiyorum.', 'Günlük', 36, true],
  ['w_gf_bachir', 'بَاچِر', 'bâçir', 'ب-ك-ر', 'İsim', 'Körfez', 'Yarın', 'Fasih: غَدًا.', 'نِشُوفَك بَاچِر إِنْ شَاءَ اللّٰه.', 'İnşallah yarın görüşürüz.', 'Günlük', 33, true],
  ['w_gf_alhin', 'الْحِين', 'el-hîn', 'ح-ي-ن', 'İsim', 'Körfez', 'Şimdi, şu an', 'Fasih: الْآنَ.', 'أَنَا جَاي الْحِين.', 'Şimdi geliyorum.', 'Günlük', 34, true],
  ['w_gf_maku', 'مَا كُو', 'mâ kû', 'ك-و-ن', 'Harf', 'Körfez', 'Yok', 'Kuveyt ve Irak’ta özellikle yaygındır.', 'مَا كُو مِشْكِلَة.', 'Sorun yok.', 'Sokak', 31, true],
  ['w_gf_hayyak', 'حَيَّاك', 'hayyâk', 'ح-ي-ي', 'İsim', 'Körfez', 'Hoş geldin, buyur', 'حَيَّاك اللّٰه ifadesinin samimi halidir.', 'حَيَّاك اللّٰه تَفَضَّل.', 'Hoş geldin, buyur içeri.', 'Günlük', 33, true],
  ['w_gf_adel', 'عَدَل', 'adel', 'ع-د-ل', 'İsim', 'Körfez', 'Doğru, düzgün, tam yerinde', 'Beğeni ve doğrulama ifadesidir.', 'كَلَامَك عَدَل.', 'Sözün doğru.', 'Günlük', 28, true],
  ['w_gf_sida', 'سِيدَا', 'sîdâ', '—', 'İsim', 'Körfez', 'Dosdoğru, düz ileri', 'Yol tarifinde sık kullanılır.', 'رُوح سِيدَا وَبَعْدَيْن يَمِين.', 'Düz git sonra sağa dön.', 'Sokak', 29, true],
  ['w_gf_khosh', 'خُوش', 'hoş', '—', 'İsim', 'Körfez', 'Güzel, hoş, iyi', 'Farsça kökenli; Irak ve Kuveyt’te yaygındır.', 'خُوش فِكْرَة!', 'Hoş fikir!', 'Günlük', 30, true],
  ['w_gf_darisha', 'دَرِيشَة', 'derîşe', '—', 'İsim', 'Körfez', 'Pencere', 'Fasih: نَافِذَةٌ.', 'اِفْتَح الدَّرِيشَة.', 'Pencereyi aç.', 'Günlük', 27, true],
  ['w_gf_shway', 'شْوَيّ', 'şveyy', 'ش-ي-أ', 'İsim', 'Körfez', 'Biraz', 'Fasih: قَلِيلًا.', 'اِنْتَظِر شْوَيّ.', 'Biraz bekle.', 'Günlük', 26, true],

  // === MAĞRİP LEHÇESİ (14 KELİME) ===
  ['w_bezzaf', 'بِزَّاف', 'bezzâf', 'ج-ز-ف', 'İsim', 'Mağrip', 'Çok, fazlasıyla', 'Fas, Cezayir ve Tunus’ta كَثِيرًا yerine.', 'شُكْرًا بِزَّاف، الْأَكْل بْنِين.', 'Çok teşekkürler, yemek çok lezzetli.', 'Günlük', 44, true],
  ['w_daba', 'دَابَا', 'dâba', 'و-ق-ت', 'İsim', 'Mağrip', 'Şimdi, derhal', 'Fas (Darija) lehçesinin en ayırt edici kelimesi.', 'أَنَا جَايْ دَابَا.', 'Şimdi geliyorum.', 'Sokak', 35, true],
  ['w_mg_labas', 'لَابَاس', 'lâbâs', 'ب-أ-س', 'İsim', 'Mağrip', 'İyi, sorun yok, nasılsın?', 'لَابَاس؟ (nasılsın?) / لَابَاس الْحَمْدُ لِلّٰه (iyiyim).', 'لَابَاس عَلِيك؟ كُلْشِي مَزْيَان؟', 'İyi misin? Her şey yolunda mı?', 'Günlük', 41, true],
  ['w_mg_shnu', 'شْنُو؟', 'şnû', '—', 'İsim', 'Mağrip', 'Ne?', 'Fasih: مَاذَا.', 'شْنُو سْمِيْتَك؟', 'Adın ne?', 'Günlük', 34, true],
  ['w_mg_fin', 'فِين؟', 'fîn', 'أ-ي-ن', 'İsim', 'Mağrip', 'Nerede?', 'Fasih: أَيْنَ.', 'فِين غَادِي؟', 'Nereye gidiyorsun?', 'Sokak', 33, true],
  ['w_mg_alash', 'عْلَاش؟', 'alâş', '—', 'İsim', 'Mağrip', 'Neden? Niçin?', 'Fasih: لِمَاذَا.', 'عْلَاش مَا جِيتِيش؟', 'Neden gelmedin?', 'Günlük', 31, true],
  ['w_mg_bghit', 'بْغِيت', 'bgît', 'ب-غ-ي', 'Fiil', 'Mağrip', 'İstiyorum', 'Olumsuzu: مَا بْغِيتْش (istemiyorum).', 'بْغِيت أَتَاي بِالنَّعْنَاع.', 'Nane çayı istiyorum.', 'Günlük', 36, true],
  ['w_mg_shwiya', 'شْوِيَّا', 'şviyye', 'ش-ي-أ', 'İsim', 'Mağrip', 'Biraz, azıcık', 'Fasih: قَلِيلًا.', 'صْبَر شْوِيَّا.', 'Biraz sabret.', 'Günlük', 32, true],
  ['w_mg_zwin', 'زْوِين', 'zvîn', 'ز-ي-ن', 'İsim', 'Mağrip', 'Güzel, hoş', 'Müennesi: زْوِينَة.', 'هَاد الْمَدِينَة زْوِينَة بِزَّاف.', 'Bu şehir çok güzel.', 'Günlük', 38, true],
  ['w_mg_mezyan', 'مَزْيَان', 'mezyân', 'ز-ي-ن', 'İsim', 'Mağrip', 'İyi, düzgün, tamam', 'Fasih: جَيِّدٌ.', 'مَزْيَان، الله يَعَاوْنَك.', 'İyi, Allah kolaylık versin.', 'Günlük', 35, true],
  ['w_mg_bsaha', 'بْصَّحَّا', 'bsahha', 'ص-ح-ح', 'İsim', 'Mağrip', 'Afiyet olsun, güle güle kullan', 'Yemek, yeni kıyafet veya saç kesimi sonrası denir.', 'بْصَّحَّا وَالرَّاحَة!', 'Afiyet ve sıhhat olsun!', 'Günlük', 37, true],
  ['w_mg_ghda', 'غْدَا', 'gadâ', 'غ-د-و', 'İsim', 'Mağrip', 'Yarın', 'Fasih: غَدًا.', 'نْتْشَاوْفُو غْدَا.', 'Yarın görüşürüz.', 'Günlük', 30, true],
  ['w_mg_kidayr', 'كِيدَايْر؟', 'kîdâyir', 'د-و-ر', 'İsim', 'Mağrip', 'Nasılsın?', 'Kadın için كِيدَايْرَة (kîdâyra).', 'السَّلَامُ عَلَيْكُمْ، كِيدَايْر؟', 'Selamün aleyküm, nasılsın?', 'Günlük', 34, true],
  ['w_mg_mashi', 'مَاشِي', 'mâşî', '—', 'Harf', 'Mağrip', 'Değil (olumsuzluk)', 'DİKKAT: Mısır’da "tamam", Mağrip’te "değil" demektir!', 'مَاشِي مُشْكِيل.', 'Sorun değil.', 'Günlük', 36, true],
];

const CURATED_ENTRIES: WordEntry[] = RAW_WORDS.map(
  (
    [id, arabic, translit, root, pos, dialect, meaning, note, exAr, exTr, exCtx, votes, verified],
    index,
  ) => {
    const author = AUTHORS[index % AUTHORS.length];
    const day = String((index % 20) + 1).padStart(2, '0');
    return {
      id,
      arabic,
      translit,
      root,
      pos,
      dialect,
      createdAt: `2026-12-${day}`,
      meanings: [
        {
          id: `${id}_m1`,
          text: meaning,
          note,
          author,
          votes,
          userVote: 0,
          verified,
          createdAt: `2026-12-${day}`,
        },
      ],
      examples: [
        {
          id: `${id}_e1`,
          arabic: exAr,
          turkish: exTr,
          context: exCtx,
          author,
          votes: Math.max(5, Math.round(votes * 0.55)),
          userVote: 0,
        },
      ],
      comments: [],
    };
  },
);

const BULK_FASIH_ENTRIES: WordEntry[] = FASIH_CORE_WORDS.map(
  ([id, arabic, translit, root, pos, meaning]) => ({
    id,
    arabic,
    translit,
    root,
    pos,
    dialect: 'Fasih',
    createdAt: '2026-12-01',
    meanings: [
      {
        id: `${id}_m1`,
        text: meaning,
        note: 'Açık kaynak Vikisözlük / Kaikki.org (CC BY-SA 4.0) çekirdek havuzundan aktarıldı.',
        author: 'Vikisözlük (CC BY-SA)',
        votes: 12,
        userVote: 0,
        verified: false,
        createdAt: '2026-12-01',
      },
    ],
    examples: [],
    comments: [],
  }),
);

const BRIDGE_FASIH_ENTRIES: WordEntry[] = FASIH_BRIDGE_WORDS.map(
  ([id, arabic, translit, root, pos, meaning]) => ({
    id,
    arabic,
    translit,
    root,
    pos,
    dialect: 'Fasih',
    createdAt: '2026-12-01',
    meanings: [
      {
        id: `${id}_m1`,
        text: meaning,
        note: 'İngilizce Vikisözlük / Kaikki.org verisinden Türkçe Vikisözlük köprüsüyle aktarıldı (CC BY-SA 4.0). Topluluk incelemesine açıktır.',
        author: 'Vikisözlük (EN–TR köprü)',
        votes: 8,
        userVote: 0,
        verified: false,
        createdAt: '2026-12-01',
      },
    ],
    examples: [],
    comments: [],
  }),
);

const BASE_SEED_ENTRIES: WordEntry[] = [
  ...CURATED_ENTRIES,
  ...BULK_FASIH_ENTRIES,
  ...BRIDGE_FASIH_ENTRIES,
].map((entry) => {
  const vf = VERB_FORMS_MAP[entry.id];
  if (!vf) return entry;
  return {
    ...entry,
    verbForms: {
      muzari: vf[0] || undefined,
      masdar: vf[1] || undefined,
      emir: vf[2] || undefined,
    },
  };
});

const PDF_SKIP_MATCH_IDS = new Set<string>([
  'wf_0e930654', // ركب ("Kurmak, monte etmek" = رَكَّبَ) != رَكِبَ ("Binmek")
  'we_0810c3b1', // حَرَمَ ("Yoksun bırakmak") != حَرُمَ ("Haram olmak")
]);

function normShaddaKey(input: string): string {
  return (input || '')
    .replace(/[\u0610-\u061A\u064B-\u0650\u0652-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim();
}

function hasHareke(input: string): boolean {
  return /[\u064B-\u065F\u0670]/.test(input || '');
}

function normTurkishMeaning(input: string): string {
  return (input || '')
    .toLocaleLowerCase('tr')
    .replace(/\s+/g, ' ')
    .trim();
}

function mergeWithPdfVerbs(baseEntries: WordEntry[]): WordEntry[] {
  const entries = baseEntries.map((e) => ({
    ...e,
    meanings: e.meanings.map((m) => ({ ...m })),
    ...(e.verbForms ? { verbForms: { ...e.verbForms } } : {}),
  }));

  const byShadda = new Map<string, WordEntry[]>();
  for (const e of entries) {
    if (e.pos !== 'Fiil' || e.dialect !== 'Fasih' || PDF_SKIP_MATCH_IDS.has(e.id)) continue;
    const key = normShaddaKey(e.arabic);
    const arr = byShadda.get(key);
    if (arr) arr.push(e);
    else byShadda.set(key, [e]);
  }

  for (const [id, mazi, muzari, masdar, emir, root, translit, bab, meaning] of PDF_COMMON_VERBS) {
    const key = normShaddaKey(mazi);
    const hits = byShadda.get(key);

    if (hits && hits.length > 0) {
      const target = hits[0];
      const normPdf = normTurkishMeaning(meaning);
      const existingIdx = target.meanings.findIndex((m) => normTurkishMeaning(m.text) === normPdf);
      const maxVotes = target.meanings.reduce((acc, m) => Math.max(acc, m.votes), 0);
      const anyVerified = target.meanings.some((m) => m.verified);

      if (existingIdx === -1) {
        // Hiçbir mevcut anlamı silme; PDF anlamını en başa ekle ve sıralamada önde kalmasını sağla.
        target.meanings.unshift({
          id: `${id}_m1`,
          text: meaning,
          author: 'PDF Fiil Listesi',
          votes: maxVotes + 1,
          userVote: 0,
          verified: anyVerified,
          createdAt: '2026-12-24',
        });
      } else if (existingIdx > 0 || target.meanings[existingIdx].votes < maxVotes || (anyVerified && !target.meanings[existingIdx].verified)) {
        const [found] = target.meanings.splice(existingIdx, 1);
        target.meanings.unshift({
          ...found,
          votes: Math.max(found.votes, maxVotes + 1),
          verified: anyVerified || found.verified,
        });
      }

      if (!hasHareke(target.arabic) && hasHareke(mazi)) {
        target.arabic = mazi;
      }
      if (!target.root || target.root === '—') {
        target.root = root;
      }
      if (!target.translit && translit) {
        target.translit = translit;
      }
      if (!target.bab && bab) {
        target.bab = bab;
      }
      target.verbForms = {
        muzari: target.verbForms?.muzari || muzari || undefined,
        masdar: target.verbForms?.masdar || masdar || undefined,
        emir: target.verbForms?.emir || emir || undefined,
        ...(target.verbForms?.maziTr ? { maziTr: target.verbForms.maziTr } : {}),
        ...(target.verbForms?.muzariTr ? { muzariTr: target.verbForms.muzariTr } : {}),
        ...(target.verbForms?.masdarTr ? { masdarTr: target.verbForms.masdarTr } : {}),
        ...(target.verbForms?.emirTr ? { emirTr: target.verbForms.emirTr } : {}),
      };
    } else {
      const created: WordEntry = {
        id,
        arabic: mazi,
        translit,
        root,
        pos: 'Fiil',
        dialect: 'Fasih',
        ...(bab ? { bab } : {}),
        createdAt: '2026-12-24',
        meanings: [
          {
            id: `${id}_m1`,
            text: meaning,
            author: 'PDF Fiil Listesi',
            votes: 20,
            userVote: 0,
            verified: false,
            createdAt: '2026-12-24',
          },
        ],
        examples: [],
        comments: [],
        verbForms: {
          muzari: muzari || undefined,
          masdar: masdar || undefined,
          emir: emir || undefined,
        },
      };
      entries.push(created);
      byShadda.set(key, [created]);
    }
  }

  return entries;
}

function parseConsonantVowels(input: string): { ch: string; shadda: boolean; vowel: string }[] {
  const s = (input || '')
    .replace(/\u064e\u0651/g, '\u0651\u064e')
    .replace(/\u064f\u0651/g, '\u0651\u064f')
    .replace(/\u0650\u0651/g, '\u0651\u0650')
    .replace(/[\u064B\u064C\u064D\u064E\u064F\u0650\u0652]+$/g, '')
    .replace(/^ا\u0650/, 'ا')
    .trim();
  const out: { ch: string; shadda: boolean; vowel: string }[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/.test(ch)) {
      if (out.length === 0) continue;
      const prev = out[out.length - 1];
      if (ch === '\u0651') prev.shadda = true;
      else if (ch === '\u064e' || ch === '\u064f' || ch === '\u0650') prev.vowel = ch;
    } else if (/\s/.test(ch)) {
      if (out.length && out[out.length - 1].ch !== ' ') {
        out.push({ ch: ' ', shadda: false, vowel: '' });
      }
    } else {
      const normCh = ch
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .replace(/ؤ/g, 'و')
        .replace(/ئ/g, 'ي');
      out.push({ ch: normCh, shadda: false, vowel: '' });
    }
  }
  return out;
}

function isArabicWordCompatible(a: string, b: string): boolean {
  const pa = parseConsonantVowels(a);
  const pb = parseConsonantVowels(b);
  if (pa.length !== pb.length || pa.length === 0) return false;
  for (let i = 0; i < pa.length; i++) {
    if (pa[i].ch !== pb[i].ch) return false;
    if (pa[i].shadda !== pb[i].shadda) return false;
    if (i < pa.length - 1 && pa[i].vowel && pb[i].vowel && pa[i].vowel !== pb[i].vowel) {
      return false;
    }
  }
  return true;
}

function mergeWithYdsWords(baseEntries: WordEntry[]): WordEntry[] {
  const entries = baseEntries.map((e) => ({
    ...e,
    meanings: e.meanings.map((m) => ({ ...m })),
    ...(e.verbForms ? { verbForms: { ...e.verbForms } } : {}),
  }));

  const byShaddaPos = new Map<string, WordEntry[]>();
  for (const e of entries) {
    if (e.dialect !== 'Fasih') continue;
    const key = `${normShaddaKey(e.arabic)}|${e.pos}`;
    const arr = byShaddaPos.get(key);
    if (arr) arr.push(e);
    else byShaddaPos.set(key, [e]);
  }

  for (const [id, arabic, translit, pos, meaning] of YDS_WORDS) {
    const key = `${normShaddaKey(arabic)}|${pos}`;
    const candidates = byShaddaPos.get(key) || [];
    const target = candidates.find((c) => isArabicWordCompatible(c.arabic, arabic));

    if (target) {
      const normNew = normTurkishMeaning(meaning);
      const existingIdx = target.meanings.findIndex((m) => normTurkishMeaning(m.text) === normNew);
      const maxVotes = target.meanings.reduce((acc, m) => Math.max(acc, m.votes), 0);
      const anyVerified = target.meanings.some((m) => m.verified);

      if (existingIdx === -1) {
        // Hiçbir mevcut anlamı silme; yeni anlamı en başa ekle ve sıralamada önde kalmasını sağla.
        target.meanings.unshift({
          id: `${id}_m1`,
          text: meaning,
          author: 'YDS Kelime Listesi',
          votes: maxVotes + 1,
          userVote: 0,
          verified: anyVerified,
          createdAt: '2026-12-24',
        });
      } else if (
        existingIdx > 0 ||
        target.meanings[existingIdx].votes < maxVotes ||
        (anyVerified && !target.meanings[existingIdx].verified)
      ) {
        const [found] = target.meanings.splice(existingIdx, 1);
        target.meanings.unshift({
          ...found,
          votes: Math.max(found.votes, maxVotes + 1),
          verified: anyVerified || found.verified,
        });
      }

      if (!hasHareke(target.arabic) && hasHareke(arabic)) {
        target.arabic = arabic;
      }
      if (!target.translit && translit) {
        target.translit = translit;
      }
    } else {
      const created: WordEntry = {
        id,
        arabic,
        translit,
        root: '—',
        pos,
        dialect: 'Fasih',
        createdAt: '2026-12-24',
        meanings: [
          {
            id: `${id}_m1`,
            text: meaning,
            author: 'YDS Kelime Listesi',
            votes: 16,
            userVote: 0,
            verified: false,
            createdAt: '2026-12-24',
          },
        ],
        examples: [],
        comments: [],
      };
      entries.push(created);
      const arr = byShaddaPos.get(key);
      if (arr) arr.push(created);
      else byShaddaPos.set(key, [created]);
    }
  }

  return entries;
}

function mergeWithYdsPdfExtra(baseEntries: WordEntry[]): WordEntry[] {
  const entries = baseEntries.map((e) => ({
    ...e,
    meanings: e.meanings.map((m) => ({ ...m })),
    plurals: e.plurals ? [...e.plurals] : undefined,
    prepositions: e.prepositions ? e.prepositions.map((p) => ({ ...p })) : undefined,
  }));
  const byId = new Map<string, WordEntry>();
  entries.forEach((e) => byId.set(e.id, e));

  // 1. Yeni temiz maddeler
  for (const [id, arabic, translit, root, pos, meaning] of YDS_PDF_NEW_ENTRIES) {
    if (byId.has(id)) continue;
    const created: WordEntry = {
      id,
      arabic,
      translit,
      root,
      pos,
      dialect: 'Fasih',
      createdAt: '2026-12-25',
      meanings: [
        {
          id: `${id}_m1`,
          text: meaning,
          author: 'YDS/YÖKDİL 2000',
          votes: 14,
          userVote: 0,
          verified: false,
          createdAt: '2026-12-25',
        },
      ],
      examples: [],
      comments: [],
    };
    entries.push(created);
    byId.set(id, created);
  }

  // 2. Mevcut maddelere silmeden yeni anlam ekleme
  for (const [id, extra] of YDS_PDF_MEANING_MERGES) {
    const target = byId.get(id);
    if (!target || !target.meanings[0] || !extra) continue;
    const existingText = target.meanings[0].text || '';
    const existingNorm = new Set(
      existingText.split(',').map((s) => s.trim().toLocaleLowerCase('tr')).filter(Boolean),
    );
    const additions = extra
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s && !existingNorm.has(s.toLocaleLowerCase('tr')));
    if (additions.length > 0) {
      target.meanings[0].text = existingText
        ? `${existingText}, ${additions.join(', ')}`
        : additions.join(', ');
    }
  }

  // 3. Doğrulanmış fiil + harf-i cer kullanımları
  for (const [wordId, prepId, prep, meaning] of YDS_PDF_PREPOSITIONS) {
    const target = byId.get(wordId);
    if (!target || target.pos !== 'Fiil') continue;
    if (!target.prepositions) target.prepositions = [];
    if (!target.prepositions.some((p) => p.prep === prep)) {
      target.prepositions.push({ id: prepId, prep, meaning });
    }
  }

  // 4. Doğrulanmış tekil -> çoğul isim bağları
  for (const [singularId, plurals] of YDS_PDF_PLURAL_LINKS) {
    const target = byId.get(singularId);
    if (!target || target.pos !== 'İsim') continue;
    const next = target.plurals ? [...target.plurals] : [];
    for (const pl of plurals) {
      if (pl && !next.includes(pl)) next.push(pl);
    }
    if (next.length > 0) target.plurals = next;
  }

  // 5. Kök butonu bağlantıları (yalnızca boş '—' köklere)
  for (const [entryId, root] of YDS_PDF_ROOT_LINKS) {
    const target = byId.get(entryId);
    if (!target) continue;
    if (!target.root || target.root === '—') {
      target.root = root;
    }
  }

  return entries;
}

const FAMILY_RELATED_GROUP: string[] = [
  'w_ab',          // أَبٌ - Baba
  'w_umm',         // أُمٌّ - Anne
  'w_akh',         // أَخٌ - Erkek kardeş
  'w_ukht',        // أُخْتٌ - Kız kardeş
  'wf_9fb88aa8',   // جَدّ - Dede
  'wf_7a1c0096',   // جَدَّة - Nine
  'wf_60af83df',   // عَمّْ - Amca
  'wf_6442e53c',   // خالة - Teyze
  'w_ibn',         // اِبْنٌ - Oğul
  'wf_f3490798',   // اِبْنَة - Kız evlat
  'wp2_99504d6d',  // أبْنَاء - Çocuklar
  'w_zawj',        // زَوْجٌ - Eş, kocam
  'wf_bfcd017b',   // زَوْجَة - Eş, karım
  'wf_e52b749c',   // حَفِيد - Torun
];

const RELATED_ROOT_FILLS: Record<string, string> = {
  wf_9fb88aa8: 'ج-د-د',
  wf_60af83df: 'ع-م-م',
  wf_6442e53c: 'خ-و-ل',
  wf_f3490798: 'ب-ن-ي',
  wp2_99504d6d: 'ب-ن-ي',
  wf_bfcd017b: 'ز-و-ج',
};

const RELATED_MEANING_PREPENDS: Record<string, string> = {
  wp2_99504d6d: 'Çocuklar, halk',
  wf_bfcd017b: 'Eş, karım, karı, zevce, cins, sınıf, tip',
};

function applyZawjEntries(entries: WordEntry[]): WordEntry[] {
  const byId = new Map(entries.map((e) => [e.id, e]));

  // 1. زَوْجٌ (İsim) — eski wf_53a1c1bb kaydındaki tüm isim anlamları buraya taşınır
  if (!byId.has('w_zawj')) {
    const zawjNoun: WordEntry = {
      id: 'w_zawj',
      arabic: 'زَوْجٌ',
      translit: 'zevc',
      root: 'ز-و-ج',
      pos: 'İsim',
      subType: 'Câmîd İsim',
      dialect: 'Fasih',
      plurals: ['أَزْوَاج'],
      createdAt: '2026-12-27',
      meanings: [
        {
          id: 'w_zawj_m1',
          text: 'Eş, kocam, çift, eş (çiftin teki), partner',
          note: 'Çoğulu: أَزْوَاج (ezvâc). Fiil olan زَوَّجَ (evlendirmek) ile karıştırılmamalıdır.',
          author: 'Kâmûs Editör',
          votes: 12,
          userVote: 0,
          verified: true,
          createdAt: '2026-12-27',
        },
      ],
      examples: [
        {
          id: 'w_zawj_e1',
          arabic: 'زَوْجِي يَعْمَلُ مُهَنْدِسًا.',
          turkish: 'Eşim (kocam) mühendis olarak çalışıyor.',
          context: 'Günlük',
          author: 'Kâmûs Editör',
          votes: 9,
          userVote: 0,
        },
      ],
      comments: [],
    };
    entries.push(zawjNoun);
    byId.set(zawjNoun.id, zawjNoun);
  }

  // 2. زَوَّجَ (Fiil, Tef‘îl babı) — yanlışlıkla İsim kaydedilmiş wf_53a1c1bb düzeltilir
  const zawwaja = byId.get('wf_53a1c1bb');
  if (zawwaja) {
    zawwaja.arabic = 'زَوَّجَ';
    zawwaja.translit = 'zevvece';
    zawwaja.root = 'ز-و-ج';
    zawwaja.pos = 'Fiil';
    zawwaja.bab = 'تفعيل';
    zawwaja.subType = 'Mezîd Fiil';
    zawwaja.plurals = undefined;
    zawwaja.verbForms = {
      muzari: 'يُزَوِّجُ',
      masdar: 'تَزْوِيج',
      emir: 'زَوِّجْ',
      maziTr: 'Evlendirdi',
      muzariTr: 'Evlendiriyor',
      masdarTr: 'Evlendirmek',
      emirTr: 'Evlendir',
    };
    zawwaja.meanings = [
      {
        id: 'wf_53a1c1bb_m1',
        text: 'Evlendirmek, eşleştirmek, çiftleştirmek, birleştirmek, bağlamak',
        note: 'Tef‘îl babı (ز-و-ج kökü). Kızını/oğlunu nikâhlamak; hayvan, bitki veya iki şeyi bir araya getirmek; mecazî ve belâğî kullanımda bağlamak. Fıkıh ve belâgat metinlerinde أَنْكَحَ ile yakın anlamlıdır; modern Arapçada بَيْنَ ile iki fikri/ekolü uzlaştırmak anlamı öne çıkar. Kısa kıyas: زَوَّجَ (evlendirmek, etken-ettirgen) · تَزَوَّجَ بِ (evlenmek, dönüşlü) · اِزْدَوَجَ (çiftleşmek, ikilenmek).',
        author: 'Kâmûs Editör',
        votes: 18,
        userVote: 0,
        verified: true,
        createdAt: '2026-12-27',
      },
    ];
    zawwaja.prepositions = [
      { id: 'wf_53a1c1bb_p1', prep: 'بِ', meaning: 'Birini ... ile evlendirmek / nikâhlamak' },
      { id: 'wf_53a1c1bb_p2', prep: 'مِنْ', meaning: 'Birini ... ile evlendirmek / nikâhlamak' },
      { id: 'wf_53a1c1bb_p3', prep: 'بَيْنَ', meaning: 'İki kişi veya şey arasında eşleştirme yapmak, bağdaştırmak' },
      { id: 'wf_53a1c1bb_p4', prep: 'لِ', meaning: 'Birine eş/çift tahsis etmek (kıraat/tefsir bağlamı)' },
    ];
    zawwaja.examples = [
      {
        id: 'wf_53a1c1bb_e1',
        arabic: 'زَوَّجَ الرَّجُلُ ابْنَتَهُ.',
        turkish: 'Adam kızını evlendirdi. (doğrudan nesne)',
        context: 'Günlük',
        author: 'Kâmûs Editör',
        votes: 14,
        userVote: 0,
      },
      {
        id: 'wf_53a1c1bb_e2',
        arabic: 'زَوَّجَ الْأَبُ ابْنَهُ فَتَاةً صَالِحَةً.',
        turkish: 'Baba oğlunu saliha bir kızla evlendirdi. (iki nesneli)',
        context: 'Günlük',
        author: 'Kâmûs Editör',
        votes: 13,
        userVote: 0,
      },
      {
        id: 'wf_53a1c1bb_e3',
        arabic: 'زَوَّجَ الشَّيْخُ الشَّابَّ بِابْنَةِ عَمِّهِ.',
        turkish: 'Hoca genci amcasının kızıyla nikâhladı.',
        context: 'Günlük',
        author: 'Kâmûs Editör',
        votes: 12,
        userVote: 0,
      },
      {
        id: 'wf_53a1c1bb_e4',
        arabic: 'يُحَاوِلُ الْبَاحِثُ أَنْ يُزَوِّجَ بَيْنَ الْمَنْهَجَيْنِ.',
        turkish: 'Araştırmacı iki yöntemi bağdaştırmaya çalışıyor.',
        context: 'Akademik',
        author: 'Kâmûs Editör',
        votes: 11,
        userVote: 0,
      },
      {
        id: 'wf_53a1c1bb_e5',
        arabic: 'زَوَّجْنَاهُمْ لِحُورٍ عِينٍ.',
        turkish: 'Onları ceylan gözlü hurilerle eşleştirdik. (örnek kalıp)',
        context: 'Edebi',
        author: 'Kâmûs Editör',
        votes: 10,
        userVote: 0,
      },
    ];
    zawwaja.relatedIds = ['w_zaja', 'we_72515fe5', 'w_izdawaja', 'w_zawj', 'wf_bfcd017b'];
  }

  // 3. زَاجَ (Kök Fiil, Sülâsî ز-و-ج)
  if (!byId.has('w_zaja')) {
    const zajaVerb: WordEntry = {
      id: 'w_zaja',
      arabic: 'زَاجَ',
      translit: 'zâce',
      root: 'ز-و-ج',
      pos: 'Fiil',
      bab: '1.Bab',
      subType: 'Sülâsî Fiil',
      dialect: 'Fasih',
      createdAt: '2026-12-27',
      verbForms: {
        muzari: 'يَزُوجُ',
        masdar: 'زَوْج',
        emir: 'زُجْ',
        maziTr: 'Karıştı',
        muzariTr: 'Karışıyor',
        masdarTr: 'Karışmak',
        emirTr: 'Karış',
      },
      meanings: [
        {
          id: 'w_zaja_m1',
          text: 'Karışmak, birbirine girmek, karıştırmak, bozulmak, bulanmak',
          note: "Klasik sözlüklerde (ör. Lisânü'l-Arab, el-Kāmûsu'l-Muhît) زَاجَ (يَزُوجُ) sülâsî fiili 'karışmak, birbirine girmek, bozulmak/bulanmak' anlamlarını taşır; evlilik ve eşlik anlamı ise pratikte daha çok nadir kullanılan زَوِجَ (eş olmak, birleşmek) çizgisi ile تَزَوَّجَ / اِزْدَوَجَ türevlerinde görünür.",
          author: 'Kâmûs Editör',
          votes: 14,
          userVote: 0,
          verified: true,
          createdAt: '2026-12-27',
        },
      ],
      prepositions: [
        { id: 'w_zaja_p1', prep: 'بِ', meaning: 'Bir şeyle karışmak, birbirine girmek' },
        { id: 'w_zaja_p2', prep: 'بَيْنَ', meaning: 'İki şeyin arasını bozmak / karıştırmak' },
      ],
      examples: [
        {
          id: 'w_zaja_e1',
          arabic: 'زَاجَ الْمَاءُ بِاللَّبَنِ.',
          turkish: 'Su sütle karıştı. (geçişsiz sözlük örneği)',
          context: 'Edebi',
          author: 'Kâmûs Editör',
          votes: 10,
          userVote: 0,
        },
        {
          id: 'w_zaja_e2',
          arabic: 'زَاجَ الْعَطَّارُ الطِّيبَ.',
          turkish: 'Aktar kokuyu (başka maddeyle) karıştırdı.',
          context: 'Edebi',
          author: 'Kâmûs Editör',
          votes: 9,
          userVote: 0,
        },
        {
          id: 'w_zaja_e3',
          arabic: 'زَاجَ النَّمَّامُ بَيْنَ الصَّدِيقَيْنِ.',
          turkish: 'Kovucu iki dostun arasını karıştırdı.',
          context: 'Edebi',
          author: 'Kâmûs Editör',
          votes: 9,
          userVote: 0,
        },
        {
          id: 'w_zaja_e4',
          arabic: 'زَوِجَ الْقَوْمُ.',
          turkish: 'Kavim eşleşti / bir araya geldi. (nadir klasik kullanım: زَوِجَ)',
          context: 'Edebi',
          author: 'Kâmûs Editör',
          votes: 8,
          userVote: 0,
        },
      ],
      relatedIds: ['wf_53a1c1bb', 'we_72515fe5', 'w_izdawaja', 'w_zawj'],
      comments: [],
    };
    entries.push(zajaVerb);
    byId.set(zajaVerb.id, zajaVerb);
  }

  // 4. اِزْدَوَجَ (İfti‘âl babı — kıyas fiili)
  if (!byId.has('w_izdawaja')) {
    const izdawaja: WordEntry = {
      id: 'w_izdawaja',
      arabic: 'اِزْدَوَجَ',
      translit: 'izdevece',
      root: 'ز-و-ج',
      pos: 'Fiil',
      bab: 'افتعال',
      subType: 'Mezîd Fiil',
      dialect: 'Fasih',
      createdAt: '2026-12-27',
      verbForms: {
        muzari: 'يَزْدَوِجُ',
        masdar: 'اِزْدِوَاج',
        emir: 'اِزْدَوِجْ',
        maziTr: 'Çiftleşti',
        muzariTr: 'Çiftleşiyor',
        masdarTr: 'Çiftleşmek',
        emirTr: 'Çiftleş',
      },
      meanings: [
        {
          id: 'w_izdawaja_m1',
          text: 'Çiftleşmek, ikilenmek',
          note: 'İfti‘âl babı (karşılıklı/dönüşlü). Kısa kıyas: زَوَّجَ (evlendirmek) · تَزَوَّجَ بِ (evlenmek) · اِزْدَوَجَ (çiftleşmek, ikilenmek).',
          author: 'Kâmûs Editör',
          votes: 10,
          userVote: 0,
          verified: true,
          createdAt: '2026-12-27',
        },
      ],
      examples: [],
      relatedIds: ['wf_53a1c1bb', 'we_72515fe5', 'w_zaja', 'w_zawj'],
      comments: [],
    };
    entries.push(izdawaja);
    byId.set(izdawaja.id, izdawaja);
  }

  // 5. Mevcut تَزَوَّجَ fiiline بِ harf-i ceri ve kıyas bağlantıları eklenir
  const tazawwaja = byId.get('we_72515fe5');
  if (tazawwaja) {
    if (!tazawwaja.prepositions) tazawwaja.prepositions = [];
    if (!tazawwaja.prepositions.some((p) => p.prep === 'بِ')) {
      tazawwaja.prepositions.push({
        id: 'we_72515fe5_p1',
        prep: 'بِ',
        meaning: 'Biriyle evlenmek (dönüşlü kullanım)',
      });
    }
    const existingRel = Array.isArray(tazawwaja.relatedIds) ? [...tazawwaja.relatedIds] : [];
    for (const rid of ['wf_53a1c1bb', 'w_zaja', 'w_izdawaja', 'w_zawj', 'wf_bfcd017b']) {
      if (!existingRel.includes(rid)) existingRel.push(rid);
    }
    tazawwaja.relatedIds = existingRel;
  }

  return entries;
}

function applyRelatedWordGroups(entries: WordEntry[]): WordEntry[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const presentIds = FAMILY_RELATED_GROUP.filter((id) => byId.has(id));

  for (const id of presentIds) {
    const entry = byId.get(id)!;
    const fillRoot = RELATED_ROOT_FILLS[id];
    if (fillRoot && (!entry.root || entry.root === '—')) {
      entry.root = fillRoot;
    }
    const prependText = RELATED_MEANING_PREPENDS[id];
    if (prependText && entry.meanings.length > 0) {
      const first = entry.meanings[0];
      if (!first.text.toLocaleLowerCase('tr').startsWith(prependText.split(',')[0].toLocaleLowerCase('tr'))) {
        entry.meanings = [{ ...first, text: prependText }, ...entry.meanings.slice(1)];
      }
    }
    const existing = Array.isArray(entry.relatedIds) ? entry.relatedIds : [];
    const merged = [...existing];
    for (const rid of presentIds) {
      if (rid !== id && !merged.includes(rid)) merged.push(rid);
    }
    entry.relatedIds = merged;
  }

  return entries;
}

function applyUserMedicalBatch(entries: WordEntry[]): WordEntry[] {
  const byId = new Map<string, WordEntry>(entries.map((e) => [e.id, e]));

  const mergePrepend = (existingText: string, incomingText: string): string => {
    const seen = new Set<string>();
    const parts: string[] = [];
    for (const src of [incomingText, existingText]) {
      for (const raw of String(src || '').split(',')) {
        const p = raw.trim();
        if (!p) continue;
        const key = p.toLocaleLowerCase('tr');
        if (seen.has(key)) continue;
        seen.add(key);
        parts.push(p);
      }
    }
    if (parts.length === 0) return '';
    const first = parts[0].charAt(0).toLocaleUpperCase('tr') + parts[0].slice(1);
    const rest = parts.slice(1).map((x) =>
      x.startsWith('...') ? x : x.charAt(0).toLocaleLowerCase('tr') + x.slice(1),
    );
    return [first, ...rest].join(', ');
  };

  const newRows: Array<[string, string, string, string, 'İsim' | 'Fiil' | 'Harf', string, string]> = [
    ['w_ub_taafi', 'تَعَافٍ', 'te‘âfî', 'ع-ف-و', 'İsim', 'Masdar', 'İyileşme, sağlığına kavuşma'],
    ['w_ub_tashkhis', 'تَشْخِيصٌ', 'teşhîs', 'ش-خ-ص', 'İsim', 'Masdar', 'Teşhis, tanı koyma'],
    ['w_ub_wiqaya', 'وِقَايَةٌ', 'vikâye', 'و-ق-ي', 'İsim', 'Masdar', 'Korunma, önleme'],
    ['w_ub_istishfa', 'اِسْتِشْفَاءٌ', 'istişfâ', 'ش-ف-ي', 'İsim', 'Masdar', 'Şifa arama, tedavi yoluyla iyileşme'],
    ['w_ub_inhisar', 'اِنْحِسَارٌ', 'inhisâr', 'ح-س-ر', 'İsim', 'Masdar', 'Gerileme, azalma, çekilme'],
    ['w_ub_istisal', 'اِسْتِئْصَالٌ', 'isti’sâl', 'أ-ص-ل', 'İsim', 'Masdar', 'Cerrahi olarak çıkarma, kökünü kazıma, tamamen ortadan kaldırma'],
    ['w_ub_tathbit', 'تَثْبِيطٌ', 'tesbît', 'ث-ب-ط', 'İsim', 'Masdar', 'Baskılama, engelleme, yavaşlatma'],
    ['w_ub_istijaba', 'اِسْتِجَابَةٌ', 'isticâbe', 'ج-و-ب', 'İsim', 'Masdar', 'Yanıt verme, tepki gösterme'],
    ['w_ub_naqaha', 'نَقَاهَةٌ', 'nekâhe', 'ن-ق-ه', 'İsim', '', 'Nekahat, hastalık sonrası toparlanma dönemi'],
    ['w_ub_muqawama_n', 'مُقَاوَمَةٌ', 'mukâveme', 'ق-و-م', 'İsim', 'Masdar', 'Direnç, direnme, karşı koyma'],
    ['w_ub_intikasa', 'اِنْتِكَاسَةٌ', 'intikâse', 'ن-ك-س', 'İsim', 'Masdar', 'Nüksetme, hastalığın yeniden kötüleşmesi'],
    ['w_ub_tafra', 'طَفْرَةٌ', 'tafra', 'ط-ف-ر', 'İsim', '', 'Mutasyon, ani değişim, sıçrama'],
    ['w_ub_tanshit', 'تَنْشِيطٌ', 'tenşît', 'ن-ش-ط', 'İsim', 'Masdar', 'Etkinleştirme, canlandırma, aktive etme'],
    ['w_ub_takhathur_n', 'تَخَثُّرٌ', 'tehassür', 'خ-ث-ر', 'İsim', 'Masdar', 'Pıhtılaşma'],
    ['w_ub_istiqlab', 'اِسْتِقْلَابٌ', 'istiklâb', 'ق-ل-ب', 'İsim', 'Masdar', 'Metabolizma, madde değişimi'],
    ['w_ub_tahallul_n', 'تَحَلُّلٌ', 'tehallül', 'ح-ل-ل', 'İsim', 'Masdar', 'Ayrışma, parçalanma, çözünme'],
    ['w_ub_tazeez', 'تَعْزِيزٌ', 'ta‘zîz', 'ع-ز-ز', 'İsim', 'Masdar', 'Güçlendirme, destekleme, pekiştirme'],
    ['w_ub_istithara', 'اِسْتِثَارَةٌ', 'istisâre', 'ث-و-ر', 'İsim', 'Masdar', 'Uyarma, harekete geçirme, tetikleme'],
    ['w_ub_sakta_dim', 'سَكْتَةٌ دِمَاغِيَّةٌ', 'sekte dimâğıyye', '—', 'İsim', '', 'İnme, felç'],
    ['w_ub_sara_n', 'صَرْعٌ', 'sar‘', 'ص-ر-ع', 'İsim', 'Masdar', 'Epilepsi, sara hastalığı'],
    ['w_ub_kharaf', 'خَرَفٌ', 'haref', 'خ-ر-ف', 'İsim', '', 'Demans, bunama'],
    ['w_ub_iltihab_sahaya', 'اِلْتِهَابُ السَّحَايَا', 'iltihâbü’s-sehâyâ', '—', 'İsim', '', 'Menenjit, beyin ve omurilik zarlarının iltihaplanması'],
    ['w_ub_baidan_an', 'بَعِيدًا عَنْ', 'ba‘îden ‘an', '—', 'İsim', '', '...den uzak, ...den uzak durarak'],
    ['w_ub_naqla_nawiyya', 'نَقْلَةٌ نَوْعِيَّةٌ', 'nakle nev‘iyye', '—', 'İsim', '', 'Niteliksel sıçrama, önemli ilerleme, köklü gelişme'],
    ['w_ub_kahana_shawadha', 'الْكَهَانَةُ وَالشَّعْوَذَةُ', 'el-kehânetü ve’ş-şa‘veze', '—', 'İsim', '', 'Kehanet ve büyücülük'],
    ['w_ub_dalilan', 'دَلِيلًا', 'delîlen', 'د-ل-ل', 'İsim', '', 'Delil, kanıt, rehber'],
    ['w_ub_baidan', 'بَعِيدًا', 'ba‘îden', 'ب-ع-د', 'İsim', '', 'Uzak, uzakta'],
    ['w_ub_rafian', 'رَفِيعًا', 'refî‘an', 'ر-ف-ع', 'İsim', '', 'Yüksek, üstün, seçkin'],
    ['w_ub_haziyyan', 'حَظِيًّا', 'hazıyyen', 'ح-ظ-و', 'İsim', '', 'İtibarlı, gözde, talihli'],
    ['w_ub_sadidan', 'سَدِيدًا', 'sedîden', 'س-د-د', 'İsim', '', 'Doğru, isabetli, yerinde'],
    ['w_ub_takhallufan', 'تَخَلُّفًا', 'tehallüfen', 'خ-ل-ف', 'İsim', 'Masdar', 'Geri kalma, geride kalma'],
    ['w_ub_almukhallifa', 'الْمُخَلِّفَةُ', 'el-muhallife', 'خ-ل-ف', 'İsim', 'İsm-i Fâil', 'Geride bırakan'],
    ['w_ub_mukhallafat', 'مُخَلَّفَاتٌ', 'muhallefât', 'خ-ل-ف', 'İsim', '', 'Kalıntılar, atıklar'],
    ['w_ub_mukhallifatan', 'مُخَلِّفَةً', 'muhallifeten', 'خ-ل-ف', 'İsim', 'İsm-i Fâil', 'Geride bırakarak'],
  ];

  for (const [id, arabic, translit, root, pos, subType, meaning] of newRows) {
    if (byId.has(id)) continue;
    const entry: WordEntry = {
      id,
      arabic,
      translit,
      root,
      pos,
      dialect: 'Fasih',
      createdAt: '2026-12-28',
      meanings: [
        {
          id: `${id}_m1`,
          text: meaning,
          note: '',
          author: 'Kâmûs Editör',
          votes: 0,
          userVote: 0,
          verified: false,
          createdAt: '2026-12-28',
        },
      ],
      examples: [],
      comments: [],
    };
    if (subType) entry.subType = subType;
    entries.push(entry);
    byId.set(id, entry);
  }

  const enrichments: Array<[string, string, string]> = [
    ['we_ad5d6ef4', 'Hafifletme, azaltma', 'خ-ف-ف'],
    ['wy_a32f36', 'Yayılma, salgın hâlinde yaygınlaşma', 'ف-ش-و'],
    ['we_e50c8025', 'Kontrol altına alma, sınırlama, kapsama', 'ح-و-ي'],
    ['wy_67616e', 'Uyarma, teşvik etme', 'ح-ف-ز'],
    ['we_462eed90', 'Uyuşturma, anestezi', 'خ-د-ر'],
    ['we_fcb21cb7', 'Süzme, filtrasyon, aday gösterme', ''],
    ['we_6cd1edcc', 'Salgılama, salgı', 'ف-ر-ز'],
    ['we_c53dd382', 'Fibrozis, dokunun lifleşmesi', ''],
    ['we_552ccfa1', 'Emilim, emme, soğurma', 'م-ص-ص'],
    ['wy_3a193f', 'Akış, akma, akıp gelme', 'د-ف-ق'],
    ['wf_b4fac09a', 'Migren', 'ش-ق-ق'],
    ['we_dff95f86', 'Geri kaldı, geride kaldı', ''],
  ];

  for (const [id, addMeaning, fillRoot] of enrichments) {
    const target = byId.get(id);
    if (!target) continue;
    if (fillRoot && (!target.root || target.root === '—')) {
      target.root = fillRoot;
    }
    if (target.meanings.length > 0) {
      target.meanings = [
        { ...target.meanings[0], text: mergePrepend(target.meanings[0].text, addMeaning) },
        ...target.meanings.slice(1),
      ];
    } else {
      target.meanings = [
        {
          id: `${id}_m1`,
          text: addMeaning,
          note: '',
          author: 'Kâmûs Editör',
          votes: 0,
          userVote: 0,
          verified: false,
          createdAt: '2026-12-28',
        },
      ];
    }
  }

  return entries;
}

function applyUserIdiomsAndHealthBatch(entries: WordEntry[]): WordEntry[] {
  const byId = new Map<string, WordEntry>(entries.map((e) => [e.id, e]));

  const mergePrepend = (existingText: string, incomingText: string): string => {
    const seen = new Set<string>();
    const parts: string[] = [];
    for (const src of [incomingText, existingText]) {
      for (const raw of String(src || '').split(',')) {
        const p = raw.trim();
        if (!p) continue;
        const key = p.toLocaleLowerCase('tr');
        if (seen.has(key)) continue;
        seen.add(key);
        parts.push(p);
      }
    }
    if (parts.length === 0) return '';
    const first = parts[0].charAt(0).toLocaleUpperCase('tr') + parts[0].slice(1);
    const rest = parts.slice(1).map((x) =>
      x.startsWith('...') ? x : x.charAt(0).toLocaleLowerCase('tr') + x.slice(1),
    );
    return [first, ...rest].join(', ');
  };

  const newRows: Array<
    [string, string, string, string, 'İsim' | 'Fiil' | 'Harf', string, string, string, string[] | null]
  > = [
    ['w_ub2_allafit', 'اللَّافِتُ', 'el-lâfit', 'ل-ف-ت', 'İsim', 'İsm-i Fâil', 'Dikkat çeken (eril)', '', null],
    ['w_ub2_lafita', 'لَافِتَةٌ', 'lâfite', 'ل-ف-ت', 'İsim', 'İsm-i Fâil', 'Dikkat çeken (dişil), tabela, pankart', '', null],
    ['w_ub2_wallafit', 'وَاللَّافِتُ', 've’l-lâfit', 'ل-ف-ت', 'İsim', 'İsm-i Fâil', 'Ve dikkat çeken', '', null],
    ['w_ub2_lafitan', 'لَافِتًا', 'lâfiten', 'ل-ف-ت', 'İsim', 'İsm-i Fâil', 'Dikkat çekerek', '', null],
    ['w_ub2_walafitat', 'وَلَافِتَاتٌ', 've lâfitât', 'ل-ف-ت', 'İsim', 'İsm-i Fâil', 'Ve dikkat çekenler, tabelalar, pankartlar', '', null],
    ['w_ub2_fadlan_an', 'فَضْلًا عَنْ', 'fadlen ‘an', '—', 'İsim', '', 'Yanı sıra, ilaveten', '', null],
    ['w_ub2_niyabatan_an', 'نِيَابَةً عَنْ', 'niyâbeten ‘an', '—', 'İsim', '', 'Adına, temsilen, vekâleten', '', null],
    ['w_ub2_bisarf_nazar', 'بِصَرْفِ النَّظَرِ عَنْ', 'bi-sarfi’n-nazari ‘an', '—', 'İsim', '', 'Dikkate almadan, bakılmaksızın', '', null],
    ['w_ub2_bimazil_an', 'بِمَعْزِلٍ عَنْ', 'bi-ma‘zilin ‘an', '—', 'İsim', '', 'Ayrı olarak, bağımsız olarak', '', null],
    ['w_ub2_la_ghina_an', 'لَا غِنَى عَنْ', 'lâ gınâ ‘an', '—', 'İsim', '', 'Vazgeçilemez, olmazsa olmaz', '', null],
    ['w_ub2_zimam_umur', 'زِمَامُ الْأُمُورِ', 'zimâmü’l-umûr', '—', 'İsim', '', 'Hakimiyet, yetki gücü', '', null],
    ['w_ub2_haja_mulihha', 'حَاجَةٌ مُلِحَّةٌ', 'hâcetün mulihha', '—', 'İsim', '', 'Acil ihtiyaç', '', null],
    ['w_ub2_hijra_admiga', 'هِجْرَةُ الْأَدْمِغَةِ', 'hicretü’l-edmiga', '—', 'İsim', '', 'Beyin göçü', 'هِجْرَةُ الْعُقُولِ şeklinde de kullanılır.', ['w_ub2_hijra_uqul']],
    ['w_ub2_hijra_uqul', 'هِجْرَةُ الْعُقُولِ', 'hicretü’l-ukûl', '—', 'İsim', '', 'Beyin göçü', 'هِجْرَةُ الْأَدْمِغَةِ şeklinde de kullanılır.', ['w_ub2_hijra_admiga']],
    ['w_ub2_luqma_aysh', 'لُقْمَةُ الْعَيْشِ', 'lukmetü’l-ayş', '—', 'İsim', '', 'Ekmek parası', '', null],
    ['w_ub2_atama_duja', 'عَتَمَةُ الدُّجَى', 'atemetü’d-dücâ', '—', 'İsim', '', 'Kapkaranlık', '', null],
    ['w_ub2_wad_niqat', 'وَضْعُ النِّقَاطِ عَلَى الْحُرُوفِ', 'vad‘u’n-nikâti ‘ale’l-hurûf', '—', 'İsim', '', 'Her şeyi açıklığa kavuşturmak', '', null],
    ['w_ub2_hibr_ala_waraq', 'حِبْرٌ عَلَى وَرَقٍ', 'hibrun ‘alâ varak', '—', 'İsim', '', 'Sadece kağıt üzerinde kalmak', '', null],
    ['w_ub2_ala_qadam_saq', 'عَلَى قَدَمٍ وَسَاقٍ', 'alâ kademin ve sâk', '—', 'İsim', '', 'Hummalı, aralıksız çalışma', '', null],
    ['w_ub2_bayna_ashiyya', 'بَيْنَ عَشِيَّةٍ وَضُحَاهَا', 'beyne ‘aşiyyetin ve duhâhâ', '—', 'İsim', '', 'Ansızın, çok geçmeden', '', null],
    ['w_ub2_rasan_ala_aqib', 'رَأْسًا عَلَى عَقِبٍ', 're’sen ‘alâ ‘akıb', '—', 'İsim', '', 'Altüst etmek, tersine çevirmek', '', null],
    ['w_ub2_summiyya', 'سُمِّيَّةٌ', 'sümmiyye', 'س-م-م', 'İsim', '', 'Toksisite, zehirlilik', '', null],
  ];

  for (const [id, arabic, translit, root, pos, subType, meaning, note, relatedIds] of newRows) {
    if (byId.has(id)) continue;
    const entry: WordEntry = {
      id,
      arabic,
      translit,
      root,
      pos,
      dialect: 'Fasih',
      createdAt: '2026-12-28',
      meanings: [
        {
          id: `${id}_m1`,
          text: meaning,
          note: note || '',
          author: 'Kâmûs Editör',
          votes: 0,
          userVote: 0,
          verified: false,
          createdAt: '2026-12-28',
        },
      ],
      examples: [],
      comments: [],
    };
    if (subType) entry.subType = subType;
    if (relatedIds) entry.relatedIds = relatedIds;
    entries.push(entry);
    byId.set(id, entry);
  }

  const enrichments: Array<[string, string, string]> = [
    ['wf_029fe0e8', 'Pandemi, küresel salgın', 'ج-و-ح'],
    ['we_135d3411', 'Sendrom', 'ل-ز-م'],
    ['we_5a4b74ed', 'Hastalanma, işlev bozukluğu', 'ع-ل-ل'],
    ['we_b56b9948', 'Bağışıklık', 'م-ن-ع'],
    ['wf_dce8cbb6', 'Alerji, hassasiyet', 'ح-س-س'],
    ['we_23f26c35', 'Bulaşma, enfeksiyon', ''],
    ['we_45ed8c13', 'Düzenlilik, düzenli işleyiş', 'ن-ظ-م'],
    ['we_0862a093', 'Yenilenme, yeniden oluşma', 'ج-د-د'],
    ['wf_ee464b7a', 'Uyum sağlama, adaptasyon', 'ك-ي-ف'],
  ];

  for (const [id, addMeaning, fillRoot] of enrichments) {
    const target = byId.get(id);
    if (!target) continue;
    if (fillRoot && (!target.root || target.root === '—')) {
      target.root = fillRoot;
    }
    if (target.meanings.length > 0) {
      target.meanings = [
        { ...target.meanings[0], text: mergePrepend(target.meanings[0].text, addMeaning) },
        ...target.meanings.slice(1),
      ];
    } else {
      target.meanings = [
        {
          id: `${id}_m1`,
          text: addMeaning,
          note: '',
          author: 'Kâmûs Editör',
          votes: 0,
          userVote: 0,
          verified: false,
          createdAt: '2026-12-28',
        },
      ];
    }
  }

  return entries;
}

const PDF_MERGED_ENTRIES: WordEntry[] = mergeWithPdfVerbs(BASE_SEED_ENTRIES);
const YDS_MERGED_ENTRIES: WordEntry[] = mergeWithYdsWords(PDF_MERGED_ENTRIES);
export const SEED_ENTRIES: WordEntry[] = applyUserIdiomsAndHealthBatch(
  applyUserMedicalBatch(
    applyRelatedWordGroups(applyZawjEntries(mergeWithYdsPdfExtra(YDS_MERGED_ENTRIES))),
  ),
);
