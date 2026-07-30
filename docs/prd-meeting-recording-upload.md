# PRD: Uchrashuv yozuvini yuklash

**Sana**: 2026-07-30
**Status**: Draft

## Maqsad

Uchrashuv egasi o'tkazilgan uchrashuvning video/audio yozuvini tizimga yuklab, keyinchalik saqlanishini ta'minlashi kerak. Yozuv uchrashuv sahifasida ko'rinib turishi va istalgan vaqtda tomosha qilinishi yoki yuklab olinishi kerak, shunda ishtirokchilar uchrashuv mazmuniga qayta murojaat qila oladi.

## Foydalanuvchi ssenariylari (User Stories)

- Uchrashuv egasi sifatida, men uchrashuv sahifasidan video/audio faylni tanlab yuklayman -> Fayl saqlanadi va yuklash holati (jarayonda/tugadi/xatolik) menga ko'rinadi.
- Uchrashuv egasi sifatida, men yuklashni bekor qilaman -> Fayl saqlanmaydi va hech qanday iz qolmaydi.
- Uchrashuv egasi yoki ishtirokchi sifatida, men uchrashuv sahifasiga kirganimda -> Unga biriktirilgan yozuv(lar) ro'yxatini ko'raman (fayl nomi, hajmi, yuklangan sana).
- Ishtirokchi sifatida, men ro'yxatdagi video/audio yozuvni -> To'g'ridan-to'g'ri sahifadagi pleerda ijro etaman, sahifadan chiqmasdan.
- Ishtirokchi sifatida, men yozuvni -> Yuklab olish havolasi orqali kompyuterimga saqlab olaman.
- Uchrashuv egasi sifatida, men xato yuklangan yozuvni -> O'chirib, o'rniga qaytadan yuklayman.

## Doirada (In Scope)

- Uchrashuv sahifasida video/audio fayl yuklash uchun interfeys (fayl tanlash, yuklash progressi, xatolik holatlari).
- Faqat uchrashuv egasi (`Meeting.ownerId` ga mos foydalanuvchi) fayl yukashi va o'chirishi mumkin.
- Yuklangan fayl serverda (yoki tashqi saqlash xizmatida) doimiy saqlanadi va uchrashuv yozuviga bog'lanadi.
- Har bir uchrashuvga bir nechta yozuv fayli biriktirilishi mumkin.
- Uchrashuv sahifasida biriktirilgan fayllar ro'yxati: fayl nomi, hajmi, yuklangan sana, yuklovchi.
- Ro'yxatdagi video/audio faylni sahifa ichida ijro etish (inline pleer).
- Har bir fayl uchun yuklab olish (download) havolasi.
- Uchrashuv egasi tomonidan faylni o'chirish imkoniyati.
- Ruxsat etilgan fayl formatlari (video/audio) va maksimal fayl hajmi bo'yicha cheklov, foydalanuvchiga tushunarli xatolik xabari bilan.
- Yuklash muvaffaqiyatsiz tugagan holatlar uchun xatolik holati va qayta urinish imkoniyati.

## Doiradan tashqarida (Out of Scope)

- Fayl mazmunini qayta ishlash: transkripsiya, subtitr yaratish, AI xulosa/tahlil yoki boshqa avtomatik ishlov berish.
- Fayl "processing" holatini kuzatish/statusi (pending/processing/done kabi ish oqimi) — bu keyingi bosqich PRD'siga qoldiriladi.
- Uchrashuvni real vaqtda yozib olish (recording) funksiyasi — faqat tayyor faylni yuklash qamrab olinadi.
- Ishtirokchilarga fayl yuklash ruxsati (faqat egasi yuklaydi).
- Fayllarni tashqi xizmatlar bilan (Google Drive, Slack va h.k.) ulashish/eksport qilish.
- Video/audio fayl uchun kod/format konvertatsiyasi (transcoding).
- Fayl versiyalash yoki tahrirlash tarixi.

## Texnik cheklovlar

- Hozirgi `Meeting` ma'lumotlar modelida fayllarga oid maydon yo'q — yangi bog'liq model (yozuv/fayl entity) va migratsiya talab qilinadi.
- Loyihada hozircha fayl saqlash xizmati (masalan, ob'ekt xotira/S3-mos xizmat) sozlanmagan — infratuzilmaga qo'shimcha komponent kerak bo'lishi mumkin.
- Video/audio fayllar odatda katta hajmli bo'ladi — yuklash oqimi (streaming upload) va hajm chegarasi hisobga olinishi kerak, aks holda server resurslariga yuk tushishi mumkin.
- Faqat autentifikatsiyadan o'tgan va uchrashuv egasi bo'lgan foydalanuvchi yuklash/o'chirish amallarini bajara olishi kerak (mavjud auth/guard mexanizmidan foydalanilsin).

## Tayyorlik mezonlari (Acceptance Criteria)

- [ ] Uchrashuv egasi uchrashuv sahifasidan video yoki audio faylni tanlab yuklay oladi.
- [ ] Yuklash jarayonida progress ko'rsatkichi ko'rinadi va yuklash tugagach fayl ro'yxatda paydo bo'ladi.
- [ ] Ruxsat etilmagan format yoki belgilangan hajm chegarasidan katta fayl yuklashga urinilganda tushunarli xatolik xabari ko'rsatiladi va fayl saqlanmaydi.
- [ ] Yuklash tarmoq xatosi yoki server xatosi tufayli muvaffaqiyatsiz tugasa, foydalanuvchiga xatolik ko'rsatiladi va u qayta urinishi mumkin.
- [ ] Uchrashuv egasi bo'lmagan foydalanuvchi fayl yuklash yoki o'chirish amalini bajara olmaydi (so'rov rad etiladi).
- [ ] Uchrashuv sahifasiga kirgan har qanday ishtirokchi biriktirilgan fayllar ro'yxatini (nomi, hajmi, sana, yuklovchi) ko'ra oladi.
- [ ] Ro'yxatdagi video/audio fayl sahifadan chiqmasdan inline pleerda ijro etiladi.
- [ ] Ro'yxatdagi har bir fayl uchun "yuklab olish" tugmasi fayl mazmunini foydalanuvchi qurilmasiga saqlaydi.
- [ ] Uchrashuv egasi mavjud faylni o'chira oladi va u ro'yxatdan darhol yo'qoladi.
- [ ] Sahifa yangilanganda (reload) yuklangan fayllar ro'yxati va ularning holati saqlanib qoladi (ma'lumotlar bazasida doimiy saqlangan).
