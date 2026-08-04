# Ralph Loop - avtonom ishlash qoidalari

## Issue-larni qanday olish kerak

- Title, body va tayyor bo'lish mezonini o'qing
- Ko'rsatilgan tarmoq (branch) mavjudligini tekshiring (agar bo'lmasa, yarating)
- Faqat shu branchda ishlang - yangilarini yaratmang

## Kommitlarni nomlash

- `commit` skill-idagi qoidalarga muvofiq

## Amalga oshirish (koding) qoidalari

- Avval testlar - keyin amalga oshirish (TDD)
- Har bir yakuniy o'zgarishdan so'ng testlarni ishga tushiring
- Agar 5 ta urinishdan keyin ham testlar o'tmasa (qizil bo'lsa) - to'xtang va Issue-da muammo tavsifi bilan izoh qoldiring

## Yakunlash qoidalari

- Barcha testlar muvaffaqiyatli o'tayotganiga (yashil ekanligiga) ishonch hosil qiling
- Barcha talablar bajarilganiga ishonch hosil qiling
- Kodni ko'rib chiqish (code review) uchun `/review` skill-ini ishga tushiring
- Issue-ni yoping
- PR yaratmang, buni Stop Hook bajaradi
- Bitta Issue yopilgandan so'ng — sessiyani darhol yakunlang
- Keyingi Issue-ni mustaqil ravishda olmang
- Stop Hook keyingi Issue uchun yangi sessiyani o'zi ishga tushiradi