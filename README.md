# TogetherToJoy, שמחות בלב שמח

מערכת לניהול קופת חיסכון משפחתית לחתונות. רץ על Cloudflare Workers עם D1.

- `src/` קוד המקור. `public/` נבנה ממנו עם `python3 build.py`.
- השם, הסמל והצבע: `brand.json`.
- בדיקות: `npm test` (שרת), ואז `node test/api.mjs keep` ו-`python3 test/ui.py` (מסכים).
- `OWNER` (המנהל הכללי) ו-`GOOGLE_CLIENT_ID` מוגדרים ב-Cloudflare בלבד. אין במאגר נתונים של משתמשים.

סמלים: Lucide, רישיון ISC. גופן: Rubik, רישיון OFL.
