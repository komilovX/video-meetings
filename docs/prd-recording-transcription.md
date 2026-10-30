# PRD: Yozuvlarni lokal Whisper orqali transkribatsiya qilish

**Sana**: 2026-08-10
**Status**: Draft

## Maqsad

Uchrashuvga yuklangan video (mp4) va audio (mp3) yozuvlar avtomatik ravishda matnga
o'giriladi, shunda ishtirokchilar butun yozuvni tinglamasdan uchrashuv mazmunini o'qib
chiqa oladi. Transkribatsiya vaqt oladigan jarayon bo'lgani uchun foydalanuvchi uning
maqomini (navbatda / jarayonda / tayyor / xatolik) real holatda ko'rib turishi kerak.

## Foydalanuvchi ssenariylari (User Stories)

- Uchrashuv egasi sifatida, men mp4 yoki mp3 faylni yuklayman -> Transkribatsiya avtomatik navbatga qo'yiladi, men hech qanday qo'shimcha amal qilmayman.
- Ishtirokchi sifatida, men uchrashuv sahifasini ochaman -> Har bir yozuv yonida uning transkribatsiya maqomini (navbatda/jarayonda/tayyor/xatolik) ko'raman.
- Ishtirokchi sifatida, men jarayon tugashini kutaman -> Sahifani qo'lda yangilamasdan maqom o'zgarishini ko'raman.
- Ishtirokchi sifatida, men maqomi "tayyor" bo'lgan yozuvni ochaman -> To'liq transkript matnini sahifada o'qiyman.
- Ishtirokchi sifatida, men transkript matnini nusxalayman -> Uni boshqa joyga (eslatma, xat) joylashtiraman.
- Uchrashuv egasi sifatida, men transkribatsiya xatolik bilan tugaganini ko'raman -> Xatolik sababini o'qiyman va qayta urinish tugmasini bosaman.
- Uchrashuv egasi sifatida, men yozuvni o'chiraman -> Unga tegishli transkript ham o'chib ketadi.

## Doirada (In Scope)

- Yozuv muvaffaqiyatli yuklangandan so'ng transkribatsiyani avtomatik ishga tushirish (foydalanuvchi kutmaydi — yuklash so'rovi darhol javob qaytaradi).
- Transkribatsiya lokal Whisper **`tiny`** modeli orqali, tashqi API'ga murojaatsiz, server ichida bajariladi.
- Qo'llab-quvvatlanadigan formatlar: **mp4** (video) va **mp3** (audio). Mp4 fayldan audio yo'lini ajratib olish jarayonning bir qismi.
- Tilni avtomatik aniqlash (Whisper'ning o'zi aniqlaydi); aniqlangan til transkript bilan birga saqlanadi va ko'rsatiladi.
- Har bir yozuv uchun transkribatsiya maqomi saqlanadi va ko'rsatiladi: `pending` (navbatda), `processing` (jarayonda), `completed` (tayyor), `failed` (xatolik).
- Uchrashuv sahifasidagi yozuvlar ro'yxatida har bir yozuv yonida maqom ko'rsatkichi (badge/indikator).
- Maqom `pending`/`processing` holatida bo'lganda sahifa uni qo'lda yangilashsiz avtomatik yangilab turadi (polling yoki shunga o'xshash mexanizm) va tugagach to'xtaydi.
- Maqom `completed` bo'lganda to'liq transkript matnini uchrashuv sahifasida o'qish imkoniyati.
- Transkript matnini bir bosishda nusxalash (copy) tugmasi.
- Maqom `failed` bo'lganda foydalanuvchiga tushunarli xatolik xabari va **faqat uchrashuv egasi uchun** qayta urinish (retry) tugmasi.
- Transkribatsiya natijasi (matn, aniqlangan til, davomiylik, maqom, xatolik xabari) ma'lumotlar bazasida doimiy saqlanadi — sahifa yangilanganda yo'qolmaydi.
- Transkriptni ko'rish huquqi yozuvni ko'rish huquqi bilan bir xil: uchrashuv egasi va ishtirokchilar ko'radi, boshqalar ko'rmaydi.
- Bir vaqtning o'zida bajariladigan transkribatsiya sonini cheklash (navbat), toki bir nechta yuklash serverni to'ldirib qo'ymasin.
- Yozuv o'chirilganda unga bog'liq transkript ham o'chiriladi.
- Server qayta ishga tushganda `processing` holatida "osilib" qolgan yozuvlar aniqlanadi (qayta navbatga qo'yiladi yoki `failed` deb belgilanadi) — abadiy "jarayonda" holat bo'lmasligi kerak.

## Doiradan tashqarida (Out of Scope)

- Vaqt belgilari (timestamp/segment) bo'yicha transkript va pleer sinxronizatsiyasi — keyingi bosqichga.
- Subtitr fayllarini (SRT/VTT) yaratish va eksport qilish.
- Ma'ruzachilarni ajratish (speaker diarization) — kim gapirayotganini belgilash.
- AI xulosa (summary), asosiy fikrlar, vazifalar (action items) ajratish.
- Transkript bo'yicha qidiruv yoki uchrashuvlar bo'ylab global qidiruv.
- Transkript matnini tahrirlash yoki qo'lda tuzatish.
- Boshqa tilga tarjima qilish.
- `tiny`dan boshqa Whisper modellarini tanlash imkoniyati (foydalanuvchi interfeysida model tanlash yo'q).
- mp4/mp3 dan boshqa formatlarni (wav, m4a, mov, webm va h.k.) transkribatsiya qilish.
- GPU'dan foydalanish yoki uni majburiy talab qilish.
- Real vaqtda (yozuv davomida) jonli transkribatsiya.
- Transkribatsiya tugagani haqida elektron pochta yoki push bildirishnoma.

## Texnik cheklovlar

- Hozirgi `Recording` modelida transkribatsiyaga oid maydonlar yo'q — yangi maydonlar/model va Prisma migratsiyasi talab qilinadi.
- Whisper lokal ishlaydi: model fayli va uning ishga tushirish muhiti (runtime) serverda mavjud bo'lishi kerak. Bu API konteynerining hajmini va ishga tushish talablarini oshiradi.
- mp4 dan audio ajratib olish uchun tashqi vosita (masalan `ffmpeg`) serverda o'rnatilgan bo'lishi kerak — bu tashqi tizim bog'liqligi.
- Transkribatsiya CPU'ga og'ir yuk beradigan, uzoq davom etadigan jarayon: HTTP so'rov ichida bajarilmaydi, fonda (background) bajarilishi shart.
- `tiny` model tez, ammo aniqligi past — ayniqsa o'zbek tili va shovqinli yozuvlarda xatolar bo'lishi kutiladi. Bu mahsulot darajasida qabul qilinadi.
- Loyihada hozircha navbat (queue) infratuzilmasi yo'q — jarayonlarni boshqarish uchun mexanizm kerak bo'ladi.
- Yuklash chegarasi 500MB gacha (`RECORDING_MAX_UPLOAD_SIZE_BYTES`); uzun yozuvlar transkribatsiyasi bir necha o'n minut davom etishi mumkin, shuning uchun jarayon uchun vaqt chegarasi (timeout) belgilanishi kerak.
- Fayllar lokal diskda (`RECORDINGS_UPLOAD_DIR`) saqlanadi — transkribatsiya jarayoni shu fayl bilan bir xil serverda ishlashi kerak.
- Amaldagi auth/guard mexanizmidan foydalaniladi: transkriptni ko'rish uchun autentifikatsiya, qayta urinish uchun `Meeting.ownerId` tekshiruvi shart.

## Tayyorlik mezonlari (Acceptance Criteria)

- [ ] mp4 fayl yuklangandan so'ng transkribatsiya foydalanuvchining qo'shimcha amalisiz avtomatik boshlanadi.
- [ ] mp3 fayl yuklangandan so'ng transkribatsiya foydalanuvchining qo'shimcha amalisiz avtomatik boshlanadi.
- [ ] Yuklash so'rovi transkribatsiya tugashini kutmasdan darhol muvaffaqiyatli javob qaytaradi.
- [ ] Yuklashdan so'ng yozuv maqomi `pending` yoki `processing` sifatida ko'rinadi.
- [ ] Uchrashuv sahifasi ochiq turganda maqom `processing` dan `completed` ga qo'lda yangilashsiz o'zgaradi.
- [ ] Maqom `completed` bo'lganda transkript matni sahifada ko'rinadi va u yuklangan yozuv mazmuniga mos keladi.
- [ ] Aniqlangan til transkript yonida ko'rsatiladi.
- [ ] "Nusxalash" tugmasi transkript matnini to'liq buferga ko'chiradi.
- [ ] Sahifa yangilangandan keyin ham maqom va transkript matni saqlanib qoladi.
- [ ] Buzuq yoki audio yo'li yo'q fayl uchun maqom `failed` bo'ladi va foydalanuvchiga tushunarli xatolik xabari ko'rsatiladi (server qulab tushmaydi).
- [ ] `failed` maqomdagi yozuv uchun uchrashuv egasi qayta urinish tugmasini bosganda jarayon qaytadan boshlanadi va maqom `pending`/`processing` ga qaytadi.
- [ ] Uchrashuv egasi bo'lmagan foydalanuvchiga qayta urinish tugmasi ko'rinmaydi va uning so'rovi server tomonidan rad etiladi.
- [ ] Uchrashuvga aloqasi yo'q foydalanuvchi transkript matnini API orqali ham, interfeys orqali ham ola olmaydi.
- [ ] Ketma-ket bir nechta fayl yuklanganda ularning barchasi navbat bo'yicha transkribatsiya qilinadi va hech biri yo'qolmaydi.
- [ ] Transkribatsiya jarayonida server qayta ishga tushirilsa, `processing` da qolgan yozuv abadiy shu holatda qolmaydi (qayta navbatga qo'yiladi yoki `failed` bo'ladi).
- [ ] Transkripti bor yozuv o'chirilganda transkript ham bazadan o'chadi.
- [ ] Transkribatsiya lokal `tiny` model bilan bajariladi va jarayon davomida tashqi tarmoq (internet) so'rovi yuborilmaydi.
