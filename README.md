# همراه — Hamrah

پلتفرم پیدا کردن همراه برای انجام کارها (بادی‌دابلینگ)، تبادل زبان و منتورشیپ.
Next.js 14 (App Router) + Supabase + Tailwind، راست‌به‌چپ و موبایل‌محور.

## چه چیزی داخلش هست

| بخش | مسیر |
|---|---|
| ورود با کد ایمیل یا پیامک (کاوه‌نگار برای ‎+98، Twilio برای بقیه)، رمز، یا گوگل (اگر در Supabase روشن باشد) | `app/login`, `app/api/auth/otp/*` |
| آنبوردینگ ۳ مرحله‌ای، پروفایل، هدف‌ها | `app/onboarding`, `app/(app)/profile`, `app/(app)/goals` |
| کشف با امتیاز تطابق، درخواست اتصال، جستجوی پیشرفته | `app/(app)/discover`, `app/(app)/search`, `lib/matching.ts` |
| چت real-time | `app/(app)/chat` |
| اتاق جلسه: تایمر، چک‌این، چک‌لیست، کارت‌های گفتگو، تماس Jitsi | `app/(app)/room/[id]` |
| نظر و امتیاز (فقط بعد از یک جلسه واقعی)، گزارش و مسدودسازی | `components/ReviewForm.tsx`, `components/SafetyMenu.tsx` |
| تأیید هویت: کارت ملی/پاسپورت با بررسی ادمین، یا Persona | `app/(app)/verify`, `app/api/kyc/*` |
| منتورشیپ: رایگان، Stripe (USD/EUR)، زرین‌پال (تومان) | `app/(app)/u/[id]`, `app/api/payments/*` |
| اعلان Web Push و Push بومی (FCM HTTP v1) | `lib/push.ts`, `components/PushToggle.tsx` |
| کنسول ادمین: داشبورد، KYC، گزارش‌ها، کاربران، پرداخت‌ها | `app/admin/*` |
| خروجی داده (فقط ردیف‌های خود عضو، از همهٔ جدول‌ها) و حذف حساب | `app/api/account` |
| «بریم بیرون»: پروفایل گفت‌وگویی، برنامهٔ گروهی با لینک دعوت و رأی وقت/کار/جا، نقشهٔ رایگان OpenStreetMap، یخ‌شکن، دعوت باز به آدم‌های نزدیک، حریم خصوصی دوطرفه | `app/(app)/out/*`, `lib/outings.ts`, `lib/places.ts`, `supabase/migrations/010_outings.sql` |
| «دورهمی»: دورهمی با یک لینک عمومی `/d/<کد>`، فرم بدون حساب، پیشنهاد منصفانهٔ شهر و روز و جا (Geoapify/OpenStreetMap)، پروفایل ذخیره‌شده، تست‌های کوتاه خودشناسی، پیدا کردن هم‌مسیر، وصل به «بریم بیرون» | `app/d/*`, `app/api/d/*`, `lib/dorehami/*`, `supabase/migrations/020…025` |
| اپ موبایل با Capacitor | `capacitor.config.ts` |
| تست E2E با Playwright + CI | `e2e/`, `.github/workflows/ci.yml` |

## راه‌اندازی

```bash
npm install
cp .env.local.example .env.local   # مقادیر Supabase را پر کن
```

**Supabase**
1. یک پروژه بساز و همهٔ فایل‌های `supabase/migrations/` (الان `001…025`) را به ترتیب شماره در SQL Editor اجرا کن (یا `supabase db push`).
2. Authentication → Email Templates → **Magic Link**: متن را طوری تغییر بده که کد ۶ رقمی را بفرستد:
   `کد ورود شما: {{ .Token }}` — و اگر لینک هم می‌خواهی:
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}`
3. Authentication → URL Configuration → Site URL را روی آدرس اپ بگذار.

```bash
npm run dev
npm run seed                                   # ۷ کاربر نمونه، شامل دو منتور
SEED_ADMIN_EMAIL=you@example.com npm run seed  # بعد از اولین ورود، خودت را ادمین کن
```

در توسعه، `SMS_DEV_LOG=true` کد پیامک را به‌جای ارسال در لاگ سرور چاپ می‌کند.

**اختیاری‌ها** — هر کدام فقط وقتی کلیدش را بگذاری فعال می‌شود:
- Web Push: `npx web-push generate-vapid-keys`
- Stripe: `stripe listen --forward-to localhost:3000/api/payments/stripe/webhook`
- زرین‌پال: `ZARINPAL_MERCHANT_ID` و `ZARINPAL_SANDBOX=true` برای تست
- Persona: الگو + webhook به `/api/kyc/persona/webhook`
- ویدیو: `meet.jit.si` تماس‌های embed را به ۵ دقیقه محدود می‌کند؛ برای استفاده واقعی `NEXT_PUBLIC_JITSI_DOMAIN` را روی سرور Jitsi خودت یا JaaS بگذار.

## اپ موبایل

اپ از رندر سمت سرور، middleware و API استفاده می‌کند، پس خروجی استاتیک ممکن نیست. پوستهٔ Capacitor نسخهٔ دیپلوی‌شده را باز می‌کند:

```bash
CAP_SERVER_URL=https://your-domain npx cap add android   # یا ios
npm run cap:android
```
برای push بومی: `google-services.json` / APNs را در Firebase تنظیم کن و `FCM_PROJECT_ID` و `FCM_SERVICE_ACCOUNT_JSON` را بگذار.

## تست

```bash
npm run e2e
```
CI همهٔ تست‌ها را روی یک پایگاه‌دادهٔ موقت اجرا می‌کند که فقط برای همان اجرا ساخته و بعد پاک می‌شود (`supabase/config.toml`). روی کامپیوتر خودت هم با Docker و `npx supabase@2.122.1 start` همان را داری؛ ترتیب گام‌ها در `.github/workflows/ci.yml` است.

تست‌های SQL (`supabase/tests/*.sql`) را روی پایگاه‌دادهٔ **آزمایشی** اجرا کن: `psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/025_privacy_test.sql`. هر فایل در پایان همه‌چیز را برمی‌گرداند.

تست‌های عمومی (ورود، محافظت از API، دسترس‌پذیری) بدون بک‌اند اجرا می‌شوند.
برای جریان‌های واردشده (آنبوردینگ، هدف، درخواست ← قبول ← چت real-time، منع ادمین) همان پایگاه‌دادهٔ محلی را روشن کن و `E2E_TEST_SECRET` را تنظیم کن. **این متغیر را هرگز در production نگذار.**

## امنیت — نکات مهم طراحی

- ستون‌های حساس پروفایل (`is_admin`, `verified_*`, `rating_*`, `is_banned`) با grant ستونی از دسترس کاربر خارج‌اند؛ فقط سرور و تریگرها آن‌ها را می‌نویسند.
- اتصال فقط از طریق `accept_request()`، منتورشیپ رایگان، یا پرداخت تأییدشده ساخته می‌شود.
- مبلغ پرداخت همیشه از دیتابیس خوانده می‌شود، نه از مرورگر؛ callback زرین‌پال با authority ذخیره‌شده تطبیق داده می‌شود و تحویل idempotent است.
- ارسال اعلان فقط برای پیام/درخواستی ممکن است که خود کاربر ساخته.
- فایل‌های KYC در bucket خصوصی‌اند و ادمین فقط لینک امضاشدهٔ ۱۰ دقیقه‌ای می‌بیند.
- webhookهای Stripe و Persona امضا را بررسی می‌کنند.
- کد OTP هش‌شده ذخیره می‌شود، با محدودیت نرخ و ۵ تلاش.
- پروفایل «دورهمی» فقط با حساب صاحبش یا کلید همان مرورگر عوض می‌شود. فهرست عمومی آدم‌ها وجود ندارد.
- قواعد حریم خصوصی «دورهمی»: [`spec/12`](spec/12-DOREHAMI.fa.md)، «بریم بیرون»: [`spec/11`](spec/11-OUTINGS-SPEC.md).

## نسخهٔ بعد

بستهٔ مشخصات نسخهٔ ۲ برای ساخت با ایجنت کدنویسی (Antigravity) در پوشهٔ [`spec/`](spec/README.md) است: کانسپت، وضعیت فعلی و شکاف‌ها (G1–G15)، مدل داده، داستان‌های کاربری با معیار پذیرش، برنامهٔ ساخت M0 تا M6 و پرامپت‌های آماده در `spec/PROMPTS.md`.

## هنوز ساخته نشده

فهرست کارهای نیمه‌کاره و ساخته‌نشده، و این‌که کدام مرحلهٔ برنامهٔ ساخت تمام شده، حالا فقط در [`STATUS.md`](STATUS.md) است.

## Project docs

| فایل | چیست |
|---|---|
| [`STATUS.md`](STATUS.md) | وضعیت امروز: چه کار می‌کند، چه نیمه‌کاره است، مرحله‌های M0…M6، لینک زنده |
| [`GOALS.md`](GOALS.md) | هدف‌ها — تأییدشده (۴ دسامبر ۲۰۲۶) |
| [`ROADMAP.md`](ROADMAP.md) | نقشهٔ راه: مایل‌استون‌ها و کارها با تخمین ساعت کار + لینک به برنامهٔ ساخت |
| [`PARTNERS.md`](PARTNERS.md) | کارت همکاری: کار مریم و اینکه فعلاً همکار لازم هست یا نه |
| [`docs/project-brief.fa.md`](docs/project-brief.fa.md) | هدف، تصمیم‌های قطعی، قدم بعدی و کارهای منتظر مریم |
| [`docs/claude-code-prompt.md`](docs/claude-code-prompt.md) | پرامپت شروع برای Claude Code |
| [`spec/README.md`](spec/README.md) | بستهٔ مشخصات محصول (00 تا 12، پرامپت‌ها، سؤال‌های باز) |
| [`AGENTS.md`](AGENTS.md) | قواعد مشترک همهٔ ابزارهای هوش مصنوعی (`CLAUDE.md` و `GEMINI.md` به آن اشاره می‌کنند) |
