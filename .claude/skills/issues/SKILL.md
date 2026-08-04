---
name: issues
description: Reja faylidan GitHub issues va milestone-larni yaratadi. Bosqichlarga ega tayyor reja bo'lganda va GitHub-da beklog yaratish kerak bo'lganda ishlatiladi.
---

# Reja generatori (Plan Generator)

Ushbu fayldan rejani o'qing: $ARGUMENTS

`gh CLI` dan foydalangan holda har bir bosqich uchun GitHub-da milestone va issue-lar yarating.

## Harakatlar tartibi

1. Reja faylini o'qing
2. Har bir bosqich uchun milestone yarating:
   `gh api repos/:owner/:repo/milestones -f title="N-bosqich: nomlanishi"`

3. Bosqichdagi har bir vazifa uchun Issue yarating:
   `gh issue create --title "..." --body "..." --label "..." --milestone "..."`

## Issue formati

**Title**: rejadagi vazifa matni ([] belgilarisiz)
**Body**: vazifa tavsifi