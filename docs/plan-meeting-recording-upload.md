# Plan: Uchrashuv yozuvini yuklash

**PRD:** [prd-meeting-recording-upload.md](./prd-meeting-recording-upload.md)
**Sana:** 2026-07-30

## Qarorlar (PRD'da aniqlashtirilgan bo'shliqlar)

- **Ishtirokchi ruxsati:** Hozirgi `GetMeetingByIdQuery` faqat `meeting.ownerId` mos foydalanuvchiga ruxsat beradi (`apps/api/src/meetings/queries/handlers/get-meeting-by-id.handler.ts`), boshqa har kim 404 oladi. PRD esa ishtirokchilarga ham fayllar ro'yxatini ko'rish/pleer/yuklab olishni talab qiladi. Qaror: joriy foydalanuvchining email manzili (`AuthenticatedUser.email`) uchrashuvning `participants: String[]` ro'yxatida bo'lsa, unga ko'rish ruxsati beriladi (mavjud test fixture'lari ham `participants`ni email sifatida ishlatadi).
- **Fayl saqlash:** PRD "serverda yoki tashqi saqlash xizmatida" saqlashga ruxsat beradi; loyihada hozircha S3-mos xizmat sozlanmagan. Qo'shimcha infratuzilma kiritmaslik uchun fayllar serverning lokal diskida (masalan `uploads/` papkasida) saqlanadi, DB'da esa fayl metama'lumotlari va yo'li saqlanadi.

## Amalga oshirish bosqichlari

### 1-bosqich: Backend — Ma'lumotlar modeli, yuklash va ro'yxat (Tracer Bullet)

**Maqsad:** Yozuv fayli uchun ma'lumotlar modelini yaratish va minimal ishlaydigan zanjir sifatida yuklash + ro'yxat olish API'larini ta'minlash.
**Qamrab oladi:** backend, ma'lumotlar bazasi
**Vazifalar:**

- [ ] Prisma schema'ga `Recording` modelini qo'shish (`id`, `meetingId` + `meeting` relation, `uploaderId` + `uploader` relation, `fileName`, `originalName`, `mimeType`, `size`, `storagePath`, `createdAt`) va migratsiya yaratish.
- [ ] `recordings` modulini mavjud CQRS patternga muvofiq yaratish: `UploadRecordingCommand`/handler — multipart faylni lokal diskka saqlaydi, ruxsat etilgan MIME turlari (`video/*`, `audio/*`) va maksimal fayl hajmini tekshiradi, faqat `meeting.ownerId` mos foydalanuvchiga ruxsat beradi (aks holda mos xatolik).
- [ ] `GetRecordingsByMeetingQuery`/handler — meeting bo'yicha yozuvlar ro'yxatini (fayl nomi, hajmi, yuklangan sana, yuklovchi) qaytaradi.
- [ ] `GetMeetingByIdHandler`ni yangilash: meeting egasidan tashqari, joriy foydalanuvchi email'i `participants` ro'yxatida bo'lsa ham ko'rish ruxsati berilsin.
- [ ] E2E testlar (`test/recordings.e2e-spec.ts`): muvaffaqiyatli yuklash, ruxsat etilmagan formatni rad etish, hajm chegarasidan katta faylni rad etish, egasi bo'lmagan foydalanuvchi yuklashga uringanda rad etilishi, ro'yxatni olish.

**Tayyor bo'lish mezonlari:** Uchrashuv egasi API orqali video/audio fayl yuklay oladi, fayl DB'da saqlanadi va ro'yxat endpoint orqali qaytariladi; noto'g'ri format/hajm va ruxsatsiz urinishlar rad etiladi — barchasi e2e testlar bilan tasdiqlangan.

### 2-bosqich: Backend — Yuklab olish, ijro etish va o'chirish

**Maqsad:** Yuklangan faylni oqim sifatida uzatish (yuklab olish/inline ijro uchun) va uni o'chirish imkonini ta'minlash.
**Qamrab oladi:** backend
**Vazifalar:**

- [ ] Fayl mazmunini uzatuvchi endpoint (`GET /meetings/:meetingId/recordings/:id/content`) — faylni diskdan stream qiladi; inline ijro (pleer) va yuklab olish (`Content-Disposition: attachment`) rejimlarini qo'llab-quvvatlaydi; meeting egasi yoki `participants` ro'yxatidagi foydalanuvchiga ruxsat beradi.
- [ ] `DeleteRecordingCommand`/handler — faqat meeting egasi o'chira oladi, diskdan faylni va tegishli DB yozuvini o'chiradi.
- [ ] `RecordingsController`ga ruxsat tekshiruvlarini qo'shish: meeting yoki fayl topilmasa/ruxsat bo'lmasa mos xatolik (404/403) qaytarilsin.
- [ ] E2E testlar: fayl mazmunini muvaffaqiyatli olish (egasi va ishtirokchi uchun), egasi bo'lmagan/ishtirokchi bo'lmagan foydalanuvchiga rad etilishi, faqat egasi o'chira olishi, o'chirilgan fayl ro'yxatda qolmasligi.

**Tayyor bo'lish mezonlari:** Faylni HTTP orqali yuklab olish/oqim qilish va o'chirish to'g'ri ishlaydi, ruxsatlar aniq tekshiriladi — barchasi e2e testlar bilan tasdiqlangan.

### 3-bosqich: Frontend — Uchrashuv sahifasi va fayl yuklash

**Maqsad:** Uchrashuv tafsilotlari sahifasini yaratish va unga video/audio fayl yuklash interfeysini qo'shish.
**Qamrab oladi:** frontend
**Vazifalar:**

- [ ] `/meetings/[id]` sahifasini yaratish — uchrashuv sarlavhasi, sanasi va ishtirokchilarini ko'rsatadi (mavjud `GET /meetings/:id` endpoint'idan foydalanadi), va sahifadan uchrashuvlar ro'yxatiga o'tish havolasini qo'shish.
- [ ] Fayl tanlash va yuklash komponenti (faqat meeting egasiga ko'rinadi) — yuklash progressini ko'rsatadi.
- [ ] Yuklashni bekor qilish tugmasi — bekor qilinganda fayl saqlanmasligini ta'minlaydi.
- [ ] Ruxsat etilmagan format/hajm xatoligi hamda tarmoq/server xatoligi uchun tushunarli xabar va qayta urinish tugmasi.
- [ ] `apps/web/src/lib/api.ts`ga recordings uchun turlar (`Recording`) va so'rov funksiyalarini qo'shish.

**Tayyor bo'lish mezonlari:** Egasi `/meetings/[id]` sahifasidan faylni tanlab yuklay oladi, progress va xatolik holatlari (format/hajm/tarmoq) tushunarli ko'rsatiladi, bekor qilish fayl saqlanishiga yo'l qo'ymaydi (`ui-ux-pro-max` skill orqali vizual tekshirilgan).

### 4-bosqich: Frontend — Fayllar ro'yxati, pleer, yuklab olish va o'chirish

**Maqsad:** Uchrashuvga biriktirilgan yozuvlarni ro'yxatda ko'rsatish, ijro etish, yuklab olish va o'chirish imkonini berish.
**Qamrab oladi:** frontend
**Vazifalar:**

- [ ] Fayllar ro'yxati komponenti — har bir yozuv uchun fayl nomi, hajmi, yuklangan sana va yuklovchini ko'rsatadi (uchrashuv egasi ham, ishtirokchi ham ko'ra oladi).
- [ ] Inline video/audio pleer — ro'yxatdagi faylni sahifadan chiqmasdan ijro etadi.
- [ ] "Yuklab olish" tugmasi — fayl mazmunini foydalanuvchi qurilmasiga saqlaydi.
- [ ] Faylni o'chirish tugmasi (faqat meeting egasiga ko'rinadi) — o'chirilgach fayl ro'yxatdan darhol yo'qoladi.
- [ ] Sahifa yangilanganda (reload) fayllar ro'yxati va holati serverdan qayta yuklab, saqlanib qolishini ta'minlash.

**Tayyor bo'lish mezonlari:** Har qanday ishtirokchi biriktirilgan fayllar ro'yxatini ko'radi, pleerda ijro etadi va yuklab oladi; egasi faylni o'chira oladi va u darhol ro'yxatdan yo'qoladi; sahifa reload'idan keyin holat saqlanib qoladi (`ui-ux-pro-max` skill orqali vizual tekshirilgan).
