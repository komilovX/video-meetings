---
name: plan-phase
description: PRD-ni amalga oshirish bosqichlariga ajratish. Tayyor PRD bo'lganda va mustaqil bosqichlardan iborat ishlab chiqish rejasini tuzish kerak bo'lganda ishlatiladi.
---

# Reja generatori (Plan Generator)

Ushbu fayldan PRD-ni o'qing: $ARGUMENTS

Amalga oshirish rejasini tuzing va uni 'docs/plan-$ARGUMENTS.md' fayliga saqlang (ingliz tiliga tarjimasi va kebab-case shaklidan foydalaning)

## Reja strukturasi:

# Plan: {funksional nomi}

**PRD:** $ARGUMENTS  
**Sana:** {joriy sana}

## Amalga oshirish bosqichlari

### 1-bosqich: {nomlanishi}

**Maqsad:** Ushbu bosqich nima beradi  
**Qamrab oladi:** backend / frontend / ma'lumotlar bazasi  
**Vazifalar:**

- [ ] 1-vazifa
- [ ] 2-vazifa

**Tayyor bo'lish mezonlari:** Aniq natija/kriteriy

### 2-bosqich: {nomlanishi}

...

## Bosqichlarga ajratish qoidalari:

- Har bir bosqich ishlaydigan natija berishi kerak.
- Bosqichlar bir-biriga bog'liq emas, istalgan bosqichdan keyin to'xtash mumkin.
- Birinchi bosqich minimal ishchi zanjir (Tracer Bullet) sifatida bo'lishi lozim.
- Bir bosqichda ko'pi bilan 5 ta vazifa bo'lishi kerak.
- Bitta funksionalning backend va frontend qismlari turli bosqichlarga ajratilishi kerak.
- Har bir bosqichda shu bosqich funksionalini qamrab oluvchi rejalashtirilgan testlar bo'lishi shart.

## Qoidalar:

- PRD-ni diqqat bilan o'qing, reja barcha tayyorlik mezonlarini qamrab olishi kerak.
- PRD-da bo'lmagan vazifalarni qo'shmang.
- Agar PRD to'liq bo'lmasa, reja tuzishdan oldin savol bering.