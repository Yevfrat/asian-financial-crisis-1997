# Osiyo moliyaviy inqirozi 1997–1998 — interaktiv 3D-atlas

Statik veb-sayt (faqat RUS tilida), 6 ta davlat: Tailand, Gonkong, Indoneziya, Filippin, Janubiy Koreya, Malayziya.
Auditoriya: iqtisodiyot va xalqaro munosabatlar talabalari. README — o'zbek tilida.

## Ishlatish
- `index.html` ni brauzerda oching (yoki `python -m http.server` bilan). Internet kerak: Three.js r128, OrbitControls va Chart.js 4.4.1 CDN dan yuklanadi (cdnjs, jsdelivr). `npm install` ishlatilmagan; `fetch`/XHR yo'q.
- Klaviatura: ← / → (oldingi/keyingi), Esc (globus), 1–6 (davlat).
- Oqim: kirish globusi → Tailand → Gonkong → Indoneziya → Filippin → Janubiy Koreya → Malayziya → yakuniy globus (1998 YaIM ustunlari).
- Har bir davlatda 5 bo'lim: Tarix, Qahramonlar, Makroiqtisodiy tahlil (3D-simulyator), Zamonaviy yechimlar, Manbalar.

## Fayllar
`index.html`, `css/style.css`, `js/app.js`, `js/data.js`, `js/globe.js`, `js/charts.js`, `js/sims/*.js` (6 ta), `sources.json`, `js/sources.js`, `js/geo.js`.
`js/sources.js` — `sources.json` ning aynan nusxasi (ТЗ `fetch` ni taqiqlagani uchun `<script>` orqali ulanadi; ТЗ dagi fayllar ro'yxatiga qo'shimcha fayl). `img/` bo'sh: fotosuratlar ishlatilmagan.

## Ishtirokchilar bo'linishi
| Ishtirokchi | Davlatlar |
|---|---|
| 1 | Tailand + Gonkong |
| 2 | Indoneziya + Filippin |
| 3 | Janubiy Koreya |
| 4 | Malayziya |
Bo'linish o'zgarsa — shu jadval va `js/data.js` dagi `owner` maydoni yangilanadi.

## Davlatlar va qahramonlar
- Tailand: Chavalit Yongchaiyudh, Amnuay Viravan, Thanong Bidaya.
- Gonkong: Donald Tsang, Joseph Yam, Tung Chee-hwa.
- Indoneziya: Suharto, B. J. Habibie, Michel Camdessus.
- Filippin: Fidel Ramos, Joseph Estrada, Bangko Sentral ng Pilipinas (muassasa).
- Janubiy Koreya: Kim Dae-jung, Financial Supervisory Commission (muassasa), XVF (muassasa) — yagona verifikatsiyalangan shaxs Kim Dae-jung, shuning uchun 2 ta karta muassasa.
- Malayziya: Mahathir Mohamad, Anwar Ibrahim, Ali Abul Hassan (Bank Negara).
Fotosuratlar yo'q: bosh harflar va rangli doira.

## Manbalar
`sources.json`: 57 yozuv — 22 ta `origin: docs` (CORRECTED docx va ТЗ), 35 ta `origin: web` (HKMA, IMF, BNM, BIS, FSC, Bank Indonesia, Bank of Thailand, Britannica va h.k.). Saytdagi har bir «S-xxx» belgisi bosilganda manba oynasi ochiladi.

## Tekshirilmagan ma'lumotlar (saytdan OLIB TASHLANGAN yoki belgilangan)
Olib tashlangan (ikki mustaqil manbadan tasdiqlanmadi):
- Gonkong YaIM 1993–1997 va Malayziya YaIM 1993–1997 (seriyalar versiyalarga qarab farq qiladi; Malayziya 1993 — 8,5 va 1997 — 7,7 faqat bittadan manba). Jadvalda «n/d».
- MAS (1999) nutqi: «peg real kursni oshirdi» sitatasi topilmadi, kiritilmagan.
- Bank Indonesia/depozit sug'urtasi agentligi (LPS) tafsilotlari — tasdiqlanmadi.
- Filippin: «suzuvchi kurs + bank nazorati uyg'unligi» — alohida manba topilmadi, faqat inflyatsiyani nishonga olish va suzish kiritilgan.
- FSC ning aniq tashkil etilgan sanasi (aprel 1998) — tasdiqlanmadi; kiritilmagan.
- Qo'shimcha davlatlar (Singapur, Yaponiya, Xitoy, Tayvan, Vyetnam, Laos, Bruney): ta'sir darajasi bo'yicha raqamlar yo'q — faqat «alohida bo'lim yo'q» xabari.
- Kreditlar/inflyatsiya: Indoneziya sentyabr 1998 inflyatsiyasi (82%) — faqat ТЗ dan (docs).

Belgilangan (bitta manba yoki manbalar farqi — saytda ko'rsatilgan):
- Malayziya chiqish solig'i (exit levy) — bitta manba, URL to'liq tekshirilmagan (S-053).
- Tailand 1993–97 YaIM qatori, Indoneziya/Koreya/Filippin — bitta manba (BNM/IFS, ТЗ §3.4).
- Gonkong 1998 YaIM: −5,1 (HKMA) va −5,9 (FRED/XVF) — ikkalasi ko'rsatilgan.
- Indoneziya 1998: −13,2 (ADB) / −13,7 (BPS). Koreya 1998: −5,8 / −5,1 (qayta ko'rib chiqilgan). Malayziya 1998: −7,5 / −6,7. Tailand: Amnuay iste'fosi 19.06.1997; Thanong tayinlanishi 20 yoki 21.06.1997.

## Tuzatishlar
- Filippin 1998 YaIM: ТЗ da «0,5» (ishorasiz); ikki web-manba (APEC/ITCILO, XVF PIN 99/74) pasayish ≈ −0,5% deb beradi — «−0,5» qabul qilingan.
- Koreya XVF paketi: 58,2 (CRS, docx) va ≈57 (aksariyat manbalar) — ikkalasi ko'rsatilgan.
- «Hypothetical» misol (25 → 50) — gipotetik deb belgilangan (docx tuzatishi).

## Cheklovlar
- Simulyatorlar soddalashtirilgan: «Soddalashtirilgan model. Raqamlar — stsenariy, prognoz emas.» Kalibrovka manbalari har bir simulyator ostida; qolgan parametrlar (pass-through θ, tarmoq bog'lanishlari, «ishsizlik indeksi» va h.k.) — shartli.
- Globus va xaritalar: Natural Earth (world-atlas, jamoat mulki) konturlari, soddalashtirilgan (`js/geo.js`); davlat ustiga bosilsa yaqinlashadi. Yoylar — kapital oqimining illyustratsiyasi, ma'lumot emas.
- «Interpolyatsiya»: Indoneziya inflyatsiya grafigida nuqtalar oralig'i punktir (faqat 3 ta o'lchov: yan/iyun/sent 1998).
- `prefers-reduced-motion`: animatsiya o'chadi. 3D pixelRatio ≤ 2; mobil uchun zarrachalar kamaytirilgan.
- Veb-tekshiruv standart qidiruv orqali o'tkazilgan (WebFetch yo'q): ayrim URL lar qidiruv natijasidan olingan, birlamchi hujjat ichida har bir raqam qo'lda qayta tekshirilmagan.

## Rasmlar (yangilanish)
- Foto: Wikimedia Commons, faqat erkin litsenziyalar (CC0, jamoat mulki, CC BY, CC BY-SA, KOGL Type 1). Har bir rasm uchun muallif va litsenziya `sources.json` da (S-058 …); saytda rasm burchagidagi «©» belgisi shu yozuvni ochadi. Fayllar: `img/people/*`, `img/places/*`, `img/credits.json`, `js/images.js`.
- Dastlabki ТЗ real odamlar fotosini taqiqlagan edi; foydalanuvchi talabi bilan istisno kiritildi: faqat erkin litsenziyali rasmlar.
- Rasmi topilmaganlar (bosh harflar bilan qoldi): Amnuay Viravan, Ali Abul Hassan, tashkilotlar (BSP, FSC, XVF).
- Sharhlar: `S-058…` yozuvlarida CC BY / CC BY-SA talab qiladigan attribution bor; Seul banneri Deoksugung saroyi, Gonkong — Hong Kong Island skyline.

## Dashboard (keng ekran, ≥1000 px)
- Davlat tanlanganda globus unga yaqinlashadi, markazda viloyatlar (admin-1, Natural Earth) xaritasi paydo bo'ladi; atrofida 8 panel: davlat+raqamlar, vaqt, voqealar, qahramonlar, iqtisodiyot grafigi, valyuta kursi 1997–98 (animatsiya), 3D-simulyator, zamonaviy yechimlar. Pastda mexanizm sxemasi.
- Sichqoncha panel (yoki xarita) ustiga kelsa — u kattalashadi, ketsa — qaytadi. Sensorli ekranda panel sarlavhasini bosing. Tor ekranda avvalgi bo'limli interfeys saqlanadi.
- Hammasi yagona vaqtga bog'langan (1997-06 … 1998-12): slayder, o'ynatish, kurs grafigi (bosib/surib), voqea, qahramon — vaqt va viloyat ranglarini o'zgartiradi.
- **Viloyat ranglari — ILLYUSTRATSIYA.** Rang davlat valyutasining dollarga nisbatan o'zgarishidan olinadi (S-002, S-004, S-008, S-009, S-058 — oraliq oylar interpolyatsiya, punktir); poytaxtdan uzoqlashgan sari kechikish va susayish shartli qo'shilgan. Viloyatlar bo'yicha haqiqiy statistika yo'q va uydirilmagan.
- Kurs nuqtalari: Tailand (−20% iyul 1997, −56% yan 1998), Indoneziya (−80% / −81%), Koreya (−55% dek 1997), Malayziya (−45% dek 1997; 1.09.1998 dan fiksatsiya), Filippin (26 → 32 → 43,78 → 39,07 pesoga; foizlar hisoblangan, S-058 — bitta/noaniq manba), Gonkong (peg). Oxirgi nuqtadan keyin grafik to'xtaydi: 1998 yildagi tiklanish tasdiqlanmagan.

## v5 (dashboard tuzatishlari)
- Globus endi markaziy ramka ichida, panellar ustiga chiqmaydi; tanlangan davlat viloyatlari globusning o'zida (3D, rangli) ko'rinadi. Globus ustidagi 1–6 tugmalari yoki globusdagi davlat bosilishi boshqa davlatga o'tkazadi.
- Xarita ustiga borganda kattalashish olib tashlandi. Panellar ustiga borganda kattalashish saqlandi.
- Barcha diagrammalar (YaIM, kurs, 3D-simulyator + natijalar) siqilgan holatda ham ko'rinib turadi.

## v7 (joriy ko'rinish)
- Davlat tanlanganda butun globus ramkasiz ko'rinadi, tanlangan davlat tomonga buriladi, viloyatlari globusning o'zida rangli. G'ildirak bilan yaqinlashtirish, sudrab aylantirish mumkin.
- Panellar globusning ikki yonida; vaqt boshqaruvi va mexanizm sxemasi globus ostida. (v5 dagi «markaziy ramka» olib tashlandi.)

## v8 — taqdimot oqimi (joriy)
Tartib: Kirish (Yer yon tomondan, quyosh chiqishi, jamoa ma'lumoti) → Reja (davlatlar avtomatik almashadi, globus buriladi, orqada rasm) → har bir davlat uchun: «О стране» → «Кризис: начало» → «Кризис: итоги» → globusdagi tahlil (dashboard) → yakun.
- Pastdagi «Далее» keyingi qadamga o'tadi; ← / → , 1–6 (davlat boshiga), Esc (erkin globus). Pastdagi nuqtalar — davlatga sakrash.
- Davlat hikoya qilinayotganda faqat o'sha davlat bo'yaladi va faqat uning ma'lumotlari, grafiklari, simulyatori ko'rinadi (kurs grafigidan boshqa davlatlar chiziqlari olib tashlandi).
- Jamoa nomi, guruh va ishtirokchi ismlari: `js/story.js` → `team`. Hozircha jamoa va guruh bo'sh («—»).
- Yangi fayllar: `js/story.js` (slayd matnlari), `js/show.js` (slaydlar). Manba S-079: poytaxtlar va valyutalar (ma'lumotnoma saytlar, rasmiy emas).

## v9 (tuzatishlar)
- Xarita va globusdagi yozuvlar endi davlat nomi (avval poytaxt nomi chiqardi: «Бангкок» → «Таиланд»). Viloyat nomlari ruschada (Natural Earth `name_ru`, bir nechta xato nom qo'lda tuzatilgan).
- Kirish: Yerning yarmi ko'rinadi va aylanadi, quyosh chetidan yoritadi. Yer teksturasi, bulutlar va tungi chiroqlar kod bilan chiziladi (`js/earth.js`, rasm yuklanmagan) — bu bezak, ma'lumot emas.
- Kurs grafigi va vaqt slayderi faqat tekshirilgan ma'lumot bor davr bilan cheklangan; keyingi oylar «дальше нет проверенных данных» deb belgilanadi (avval oxirgi qiymat 1998 oxirigacha ko'rsatilardi).
- Dashboard matni kattalashtirildi va kichik ekranda kesilmaydigan qilindi; yakuniy globusdagi ustunlarga davlat nomi va foiz yozildi; simulyatorlar yopilganda WebGL konteksti bo'shatiladi.

## v10 — bayroqlar va yakuniy o'yin
- Reja slaydida (rasm almashganda) davlat bayrog'i hilpirab chiqadi; bayroqlar ro'yxatda, davlat slaydlarida va dashboard sarlavhasida ham bor (`img/flags/`, flag-icons 7.2.3, MIT, S-080).
- Yakunlardan keyin «Финальное голосование»: «Разнести планету» (atom bomba / meteorit / Dumning qaytishi) yoki «Мир» («Фух… спасибо» → «Хотя… стоп» → baribir portlaydi). Oxirida «СПАСИБО ЗА ВНИМАНИЕ!» va hazil rasmlar. Kod: `js/finale.js`.
- Hazil rasmlari (`img/memes/`) taqdimot muallifi tomonidan berilgan; ularning mualliflik huquqi va litsenziyasi noma'lum. Rasmni olib tashlash yoki yozuvini o'zgartirish: `js/story.js` → `memes`.

## v11 — yangi hodisalar va qo'shimcha rasmlar
- Ovoz berishda uchinchi tanlov «Мне всё равно»: qarorni **Pablo** pashshasi qabul qiladi (3D bo'lib uchib keladi, qizil tugmaga qo'nadi).
- Yangi qurol «Бросок с Луны»: basketbol to'pi Oydan uchib kelib, sekin harakatda uriladi.
- 9 soniya hech kim ovoz bermasa, haski «Голосуй!» deb chiqadi. Hodisalar paytida reaksiya-rasmlar chetdan uchib chiqadi.
- «Спасибо за внимание» ekranida 6 ta kartochka navbat bilan almashib, barcha rasmlarni ko'rsatadi.
- Rasmlar, izohlar va reaksiyalar: `js/story.js` → `memes`, `finale`.
- Tuzatildi: portlash olovi, chaqmoqlar va to‘lqin halqalari endi Yer oldida ko‘rinadi (avval shar ortida yashirinib qolardi); telefonda sayyora ekranga sig‘adi.
- Yuborilgan rasmlardan bittasi (haqiqiy bolaning yuzi tushirilgan surat) ataylab qo'shilmadi.

## v12 — tovush effektlari
- Tovushlar brauzerning o'zida yaratiladi (`js/audio.js`, Web Audio): audio fayl yo'q, mualliflik huquqi muammosi yo'q.
- Slaydlarda **fon musiqasi yo'q** (foydalanuvchi talabi).
- Yuqorida 🔊 tugmasi; tanlov brauzerda eslab qolinadi. Ovoz birinchi bosishdan keyin chiqadi.
- Slayd o'tishlari, «Кризис: начало» da signal; yakuniy ovoz berishdagi har bir hodisaning o'z tovushi bor.

## v13 — faqat ikkita meme
- Yakuniy o'yinda ikkita rasm qoldi: «It's haram bro» (`haram.jpg`) va bir-biriga qarab turgan ikki kalla (`heads.jpg`). Qolgan 18 tasi o'chirildi.
- «Спасибо за внимание» ekranida ikkalasi katta va o'rtada turadi (almashinish yo'q).
- Haski eslatmasi va boshqa reaksiya-rasmlar yo'q; Pablo endi 🪰 emoji ko'rinishida. v10–v11 dagi rasmlar haqidagi gaplar eskirgan.

## v14 — «Кризис в одной руке» (3D)
- Yangi sahna (`js/giant.js`): yuzida inqiroz belgisi (g'azabli ko'zlar va qulayotgan grafik) bo'lgan ulkan odam dunyoni kaftida ushlab, davlatlarni birin-ketin siqadi. Vaqt shkalasi 1996 → 1997 (5 bosqich) → 1998 → 1999.
- Ochish: kirishdagi «Кризис за 1 минуту — в 3D» tugmasi, yuqoridagi 🖐 **Хроника**, yoki kirishdan keyin «Далее». Inqiroz slaydlarida «Увидеть это в 3D», yakunda «Хроника в 3D».
- Boshqaruv: «Далее / Назад» yoki ← → — bosqichma-bosqich; shkaladagi nuqtalar; probel — pauza. Birinchi ochilganda o'zi yuradi, qo'lda bossangiz to'xtaydi.
- O'ngda har davlat valyutasining qiymati (inqirozgacha = 100). Raqam va sanalar `data.js` dagi manbalardan (🏷 tugmasi S-raqamlarni ko'rsatadi). Gigant, qo'llar va tangalar — tushuntirish uchun obraz, ma'lumot emas.
- Kirish: guruh **MO 34** va jamoa (`js/story.js` → `team.people`). Kim qaysi davlatni aytishini `team.members` ga yozish mumkin (ixtiyoriy).
- Dizayn: slayd matnlari 3D ag'darilib chiqadi, kartochkalar sichqonchada ko'tariladi, bo'lim almashganda nur o'tadi, inqiroz slaydlarida davlat ustida qizil to'lqinlar.

## v15 — realistik gigant
- Sodda shakl o'rniga anatomik 3D odam: MakeHuman asosiy modeli va morflari (**CC0**, jamoat mulki; github.com/makehumancommunity/makehuman, `makehuman/data`). Skelet, barmoq bo'g'inlari, tirnoq, tish va ko'zlar bor.
- Fayllar: `js/giant-mesh.js` (tayyor model, ≈1,6 MB), `js/titan.js` (teri, yuz, qo'llar), `js/giant.js` (sahna va harakatlar). Modelni qayta yig'ish: `py -I -X utf8 tools/build_giant_mesh.py <MakeHuman fayllari papkasi> js/giant-mesh.js` (kerakli fayllar ro'yxati skript boshida).
- Qo'llar: har bir barmoq sharga tekkuncha egiladi; hujum — qo'l orqaga tortiladi, zarba beradi, ushlaydi, siqadi va qo'yib yuboradi. Nafas, ko'z pirpiratish, bo'kirish, kayfiyatga qarab yuz ifodasi.
- Teri bosqichma-bosqich o'zgaradi: 1996 tinch → 1997 qizg'ish → 1998 lava yoriqlari → 1999 yashil. Yuzdagi belgi: qulayotgan grafik (1998 da «$»), 1999 da ko'tarilayotgan strelka.
- YaIM raqamlari shar tagida bir qatorda: gigantning yuzi va qo'llarini yopmaydi.
- Qo'shimcha CDN: Three.js r128 ning bloom (nur) fayllari (jsDelivr).
- Kompyuter sekin bo'lsa sifat o'zi pasayadi: avval piksel soni, keyin nur, keyin soya. Taqdimotda brauzer oynasi ochiq va oldinda tursin.

## v16 — kapyushonli demon
- Gigant endi kapyushonli qora xudidagi demon: yuz o'rnida zulmat, faqat ko'zlari yonadi; to'q teri va uzun qora tirnoqlar. v15 dagi yuz ifodalari, yuzdagi belgi va teri yoriqlari olib tashlandi.
- Ko'zlar kayfiyatni ko'rsatadi: 1996 — xira ko'k tirqish (uyquda), 1997 — olovli qizil, 1998 — katta qizil ko'zlar va olov tillari, 1999 — yashil, yumshoq.
- Xudi, kapyushon va tirnoqlar alohida fayl yuklamasdan, `tools/build_giant_mesh.py` ichida tana shaklidan va egri chiziqlardan yasaladi. `js/giant-mesh.js` ≈1 MB (oldin 1,6 MB), shuning uchun tezroq ishlaydi. MakeHuman ning yuz ifodasi fayllari endi kerak emas.

## v17 — slayd animatsiyalari
- **O'tishlar:** davlat boshida bayroqli «bob kartasi» (uchib kiradi, kattalashib yo'qoladi); keyingi slaydlarda davlat rangidagi diagonal parda; «inqiroz boshlanishi»da qizil chaqnash va «КРИЗИС!» muhri.
- **Matn:** sarlavha harflari birma-bir ag'darilib tushadi (inqiroz slaydida «glitch» titraydi), raqamlar tablodek aylanadi, punktlar chiziq bilan ulanadi.
- **Punktni bosish:** bosilgan punkt yonadi, qolganlari xiralashadi (yana bosilsa qaytadi) — tushuntirayotganda qulay.
- **Pul yomg'iri:** davlat haqida — tilla pullar ko'tariladi, inqirozda qizil pullar yog'adi, yakunda yashil pullar sekin suzadi (har davlatning o'z belgisi).
- **Yirtiladigan kupyura:** valyuta plitkalarida «100 → 44» — yo'qotilgan qismi yirtilib tushadi.
- **ЯИМ diagrammasi:** «yakun» slaydida ustunlar birma-bir o'sadi, qulagan yilida diagramma silkinadi. Raqamlar `data.js` dan.
- Fayllar: `js/fx.js`, `css/fx.css`. Telefon ekranida diagramma yashirinadi.
- **Финал:** остался только мем «It's haram bro»; `heads.jpg` и реакции с ним удалены.
