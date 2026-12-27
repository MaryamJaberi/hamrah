import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'حریم خصوصی — همراه و دورهمی',
  description: 'توضیح روشن و صادقانه دربارهٔ داده‌هایی که در همراه و دورهمی گرفته می‌شود، نحوهٔ نگهداری و حقوق شما تحت GDPR.',
};

export default function PrivacyPage() {
  return (
    <main dir="rtl" lang="fa" className="max-w-xl mx-auto px-4 py-8 pb-16 text-ink leading-relaxed">
      <div className="flex items-center justify-between gap-3 mb-6">
        <Link href="/d" className="btn btn-line text-sm">
          ← بازگشت به دورهمی
        </Link>
        <Link href="/login" className="text-sm text-indigo-950 font-bold underline">
          ورود به همراه
        </Link>
      </div>

      <article className="card p-6 space-y-6">
        <header className="space-y-2 border-b border-line pb-4">
          <p className="text-xs font-bold text-indigo-950">آخرین به‌روزرسانی: ۲۶ دسامبر ۲۰۲۶</p>
          <h1 className="text-2xl font-extrabold text-ink">حریم خصوصی و نگهداری داده‌ها</h1>
          <p className="text-sm text-muted">
            این صفحه دقیقاً همان کاری را توضیح می‌دهد که کدِ «همراه» و «دورهمی» انجام می‌دهد؛ بدون متن حقوقیِ پیچیده و بدون پنهان‌کاری.
          </p>
        </header>

        <section aria-labelledby="p-controller" className="space-y-2">
          <h2 id="p-controller" className="text-lg font-bold text-ink">۱. چه کسی مسئول است و راه تماس چیست؟</h2>
          <p className="text-sm text-ink/90">
            مسئول پردازش داده‌ها (Verwerkingsverantwoordelijke): <b>مریم جابری</b> (پروژهٔ غیرتجاری «همراه / دورهمی»، هلند).
          </p>
          <p className="text-sm text-ink/90">
            برای هر پرسش، درخواست مشاهدهٔ داده‌ها، اصلاح یا پاک‌کردن آن‌ها به این نشانی ایمیل بزن:{' '}
            <a href="mailto:m.jaberi1212@gmail.com" dir="ltr" className="text-indigo-950 font-bold underline">
              m.jaberi1212@gmail.com
            </a>
          </p>
        </section>

        <section aria-labelledby="p-what" className="space-y-2">
          <h2 id="p-what" className="text-lg font-bold text-ink">۲. چه داده‌هایی گرفته می‌شود؟</h2>
          <ul className="list-disc pr-5 space-y-1.5 text-sm text-ink/90">
            <li>
              <b>در فرم کوتاهِ دورهمی (بدون نیاز به حساب):</b> اسم یا نام مستعار، شهر یا مبدأ اختیاری (در صورت استفاده از موقعیت گوشی، پیش از ذخیره تا حدود ۵ کیلومتر گرد می‌شود)، وسیله و حداکثر زمان راه، روزها و ساعت‌های آزاد، ترجیح برگشت در تاریکی، فعالیت و بودجه، و بخش اختیاری «کمی از خودت» (سنِ بازه‌ای، کار/درس، علاقه‌ها، یک جمله و یک سؤال).
            </li>
            <li>
              <b>چه چیزهایی در فرم کوتاه جدید گرفته نمی‌شوند:</b> سؤال‌های غذا، آلرژی، الکل، سیگار، ماری‌جوانا، نیاز دسترسی و راه ارتباط در فرم کوتاه و پروفایل تازه خاموش‌اند و حتی اگر قبلاً در مرورگر مانده باشند ارسال نمی‌شوند.
            </li>
            <li>
              <b>شرط ۱۸ سال به بالا:</b> پیش از ثبت جواب، تیک «۱۸ سال یا بیشتر دارم» لازم است، اما هیچ تاریخ تولد یا سنی بابت این تیک ذخیره نمی‌شود.
            </li>
            <li>
              <b>ایمیل اختیاری در فرم دورهمی:</b> اگر مهمان باشی و ایمیل بنویسی، فقط در <code>localStorage</code> مرورگر خودت می‌ماند و برای سرور فرستاده نمی‌شود.
            </li>
            <li>
              <b>اگر حساب کاربری بسازی:</b> ایمیل یا شمارهٔ موبایل (برای ورود)، نام، پروفایل، پیام‌های گفتگو و در صورت ارسال داوطلبانه برای تأیید هویت، تصویر مدرک شناسایی (در مخزن خصوصی).
            </li>
          </ul>
        </section>

        <section aria-labelledby="p-why" className="space-y-2">
          <h2 id="p-why" className="text-lg font-bold text-ink">۳. برای چه و بر چه مبنای قانونی (GDPR)؟</h2>
          <p className="text-sm text-ink/90">
            داده‌ها فقط برای پیدا کردن شهر، روز و جای منصفانه برای دورهمی، هماهنگی قرار و ارائهٔ امکانات حساب کاربری استفاده می‌شوند؛ هیچ تبلیغ، ردیاب تبلیغاتی یا فروش داده‌ای وجود ندارد.
          </p>
          <p className="text-sm text-ink/90">
            مبنای قانونی پردازش تحت مقررات حفاظت از داده‌های اروپا (AVG / GDPR): <b>رضایت صریح شما</b> (مادهٔ ۶ بند ۱ الف) هنگام پر کردن فرم یا انتخاب گزینه‌های عمومی، و <b>ارائهٔ خدمتِ درخواستی شما</b> (مادهٔ ۶ بند ۱ ب) برای هماهنگی قرار و مدیریت حساب.
          </p>
        </section>

        <section aria-labelledby="p-who" className="space-y-2">
          <h2 id="p-who" className="text-lg font-bold text-ink">۴. چه کسی داده‌های تو را می‌بیند؟</h2>
          <ul className="list-disc pr-5 space-y-1.5 text-sm text-ink/90">
            <li>
              <b>پیش‌فرض خصوصی:</b> در جواب تازهٔ دورهمی، <b>شهر، وسیله و روزهای آزاد به‌طور پیش‌فرض خصوصی‌اند</b>؛ فقط اگر خودت کلید «به بقیه نشان بده» را روشن کنی کنار اسمت نمایش داده می‌شوند. ترجیح برگشت در تاریکی همیشه خصوصی است.
            </li>
            <li>
              <b>محاسبهٔ بی‌نام:</b> جواب‌های خصوصی فقط برای محاسبهٔ بهترین شهر و روز در آرایهٔ بی‌نام می‌آیند و هر سؤال جداگانه به‌هم ریخته می‌شود تا جواب‌های یک نفر کنار هم قرار نگیرند (به‌جز مبدأ و وسیله که زمان راه از آن‌ها حساب می‌شود). با این حال در جمع‌های خیلی کوچک ممکن است بشود حدس زد جوابی مال چه کسی است.
            </li>
            <li>
              <b>جای دقیق قرار:</b> فقط به برگزارکننده، کسانی که فرم همان قرار را پر کرده‌اند و اعضای واردشده نشان داده می‌شود؛ در فهرست عمومی نمایش داده نمی‌شود.
            </li>
            <li>
              <b>پروفایل ذخیره‌شده و هم‌مسیر:</b> فهرست عمومی از آدم‌ها وجود ندارد. لینک پروفایل فقط اسم و بخش‌هایی را نشان می‌دهد که خودت عمومی کرده‌ای. «هم‌مسیر» فقط برای اعضای واردشده است و اگر دو نفر همان گزینه را بزنند، اسم هم را می‌بینند.
            </li>
          </ul>
        </section>

        <section aria-labelledby="p-services" className="space-y-2">
          <h2 id="p-services" className="text-lg font-bold text-ink">۵. کدام سرویس‌ها داده را نگه می‌دارند و کجا؟</h2>
          <ul className="list-disc pr-5 space-y-1.5 text-sm text-ink/90">
            <li>
              <b>Supabase (پایگاه‌داده و احراز هویت):</b> جواب‌های دورهمی و اطلاعات حساب‌ها در پایگاه‌دادهٔ Postgres با قفل دسترسی ردیفی (RLS) و RPC نگهداری می‌شود (مطابق معماری پروژه روی سرورهای اتحادیهٔ اروپا / فرانکفورت، و در صورت هرگونه انتقال خارج از EEA تحت بندهای استاندارد قراردادی SCC).
            </li>
            <li>
              <b>Vercel (میزبانی وب):</b> اجرای برنامهٔ وب و مسیریابی درخواست‌ها را انجام می‌دهد (تحت چارچوب EU–US Data Privacy Framework و SCC).
            </li>
            <li>
              <b>سرویس‌های نقشه (OpenStreetMap / Overpass / Photon / Geoapify):</b> فقط نام شهر یا مختصات گردشده برای نمایش نقشه و پیشنهاد کافه فرستاده می‌شود و نام یا هویت شما ارسال نمی‌شود.
            </li>
            <li>
              <b>حافظهٔ مرورگر خودت (<code>localStorage</code>):</b> کلید ویرایش جواب (<code>edit_token</code>)، کلید مدیریت دورهمی (<code>admin_token</code>)، ایمیل اختیاری مهمان و آخرین پاسخ‌ها برای حالت سریع فقط روی دستگاه خودت ذخیره می‌شوند.
            </li>
          </ul>
        </section>

        <section aria-labelledby="p-retention" className="space-y-2">
          <h2 id="p-retention" className="text-lg font-bold text-ink">۶. داده‌ها چه مدت نگه داشته می‌شوند؟</h2>
          <ul className="list-disc pr-5 space-y-1.5 text-sm text-ink/90">
            <li>
              <b>جواب‌ها و دورهمی‌ها:</b> حداکثر <b>۹۰ روز</b> پس از پایان یا انقضای دورهمی نگهداری می‌شوند و پس از آن پاک می‌شوند (یا زودتر، هر زمان که خودت جوابت را پاک کنی یا برگزارکننده دورهمی را حذف کند).
            </li>
            <li>
              <b>پروفایل ذخیره‌شده و حافظهٔ مرورگر:</b> تا زمانی که خودت دکمهٔ «پاک کردن» را در صفحهٔ دورهمی نزنی یا درخواست حذف ندهی.
            </li>
            <li>
              <b>حساب کاربری (و در صورت ارسال، مدارک تأیید هویت):</b> تا زمان حذف حساب توسط خودت نگه داشته می‌شوند. با حذف حساب، همهٔ جواب‌های دورهمی تو پاک و اسمت از دورهمی‌هایی که ساخته‌ای برداشته می‌شود.
            </li>
          </ul>
        </section>

        <section aria-labelledby="p-rights" className="space-y-2">
          <h2 id="p-rights" className="text-lg font-bold text-ink">۷. حقوق تو و راه شکایت</h2>
          <p className="text-sm text-ink/90">
            تحت قانون حفاظت از داده‌های اروپا (GDPR / AVG) هر زمان حق داری داده‌هایت را ببینی یا خروجی بگیری (برای اعضا از مسیر <code>/api/account</code>)، آن‌ها را اصلاح یا پاک کنی، یا رضایتت را پس بگیری. کافی است از دکمه‌های ویرایش/پاک‌کردن در خود برنامه استفاده کنی یا به{' '}
            <a href="mailto:m.jaberi1212@gmail.com" dir="ltr" className="text-indigo-950 font-bold underline">
              m.jaberi1212@gmail.com
            </a>{' '}
            ایمیل بزنی تا حداکثر ظرف یک ماه رسیدگی شود.
          </p>
          <p className="text-sm text-ink/90">
            اگر فکر می‌کنی به حقوق حریم خصوصی تو رسیدگی درستی نشده، همیشه حق داری به نهاد ناظر بر حریم خصوصی در هلند (<b>Autoriteit Persoonsgegevens</b>) شکایت کنی:{' '}
            <a
              href="https://www.autoriteitpersoonsgegevens.nl"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="text-indigo-950 font-bold underline"
            >
              autoriteitpersoonsgegevens.nl
            </a>
          </p>
        </section>
      </article>
    </main>
  );
}
