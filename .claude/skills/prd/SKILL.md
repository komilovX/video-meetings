---
name: prd
description: Loyihaning standart tuzilmasi bo'yicha yangi imkoniyat (feature) uchun PRD-hujjat yarataman. Yangi imkoniyatni amalga oshirishdan oldin unga bo'lgan talablarni tasvirlash uchun foydalaniladi.
---

# PRD generatori

Quyidagi imkoniyat (feature) uchun PRD (Product Requirements Document) yaratib ber: $ARGUMENTS

Natijani 'docs/prd-$ARGUMENTS.md' fayliga saqlang (nomlanishida ingliz tiliga tarjimasi va kebab-case uslubidan foydalaning, masalan: docs/prd-user-login.md).

Agar /docs papkasi mavjud bo'lmasa — uni yarat.

## Hujjat strukturasi

# PRD: {imkoniyat/feature nomi}

**Sana**: {joriy sana}
**Status**: Draft

## Maqsad

Foydalanuvchiga bu nima uchun kerakligi va qanday muammoni hal qilishi haqida bir-ikkita aniq jumla.

## Foydalanuvchi ssenariylari (User Stories)

- Foydalanuvchi {harakat qiladi} -> {Natija oladi}

## Doirada (In Scope)

Ushbu funksionalga nimalar kirishi — aniq va ro'yxat ko'rinishida.

## Doiradan tashqarida (Out of Scope)

Ushbu iteratsiyada / bosqichda bajarilmaydigan, atayin qoldirilayotgan narsalar.

## Texnik cheklovlar

E'tiborga olinishi kerak bo'lgan ma'lum va mavjud cheklovlar.

## Tayyorlik mezonlari (Acceptance Criteria)

- [ ] Mezon 1
- [ ] Mezon 2

## Qoidalar

- Londa va aniq yozing — keraksiz so'zlarsiz (ortiqcha "suv"siz).
- Tayyorlik mezonlari albatta tekshirib bo'ladigan (test qilsa bo'ladigan) bo'lishi kerak.
- Qanday amalga oshirishni (kod darajasida) yozmang — faqat NIMA va NIMA UCHUN qilinayotganini ko'rsating.
- Agar berilgan tavsif juda qisqa bo'lsa — faylni yaratishdan oldin to'liq tushunchaga ega bo'lguningizcha aniqlashtiruvchi savollar bering.