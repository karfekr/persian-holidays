<div dir="ltr" align="center">

[**فارسی**](CONTRIBUTING.fa.md) / [**English**](CONTRIBUTING.md)

</div>

<div dir="rtl">

# مشارکت در <span dir="ltr">persian-holidays</span>

از اینکه به دقیق و به‌روز نگه داشتن <code dir="ltr">persian-holidays</code> کمک می‌کنید سپاسگزاریم! این
راهنما سیاست پذیرش مناسبت‌ها، روش افزودن یا ویرایش رویدادها و دستورهای اعتبارسنجی پروژه را پوشش می‌دهد.

## سیاست پذیرش مناسبت‌ها

برای حفظ اعتبار و یکدستی داده‌ها، مشارکت‌ها باید از این اصول پیروی کنند:

- **فقط مناسبت‌های رسمی.** از ثبت مناسبت‌های غیررسمی، تجاری یا ترندهای موقت خودداری کنید.
- **مناسبت‌های جهانی:** فقط مناسبت‌های تصویب‌شده توسط **سازمان ملل متحد و نهادهای زیرمجموعه‌ی آن**
  (مانند <span dir="ltr">UN</span>، <span dir="ltr">WHO</span> و <span dir="ltr">UNESCO</span>)
  اضافه می‌شوند. داده‌های جهانی در حال حاضر تا **دسامبر ۲۰۲۶** به‌روز هستند و به‌صورت دوره‌ای
  به‌روزرسانی خواهند شد.
- **ایران:** فقط مناسبت‌هایی اضافه می‌شوند که به‌صورت رسمی توسط **دولت کنونی ایران** به رسمیت
  شناخته شده‌اند.
- **احترام به تنوع دینی و فرهنگی در ایران:** برای احترام به پیروان سایر ادیان ساکن ایران،
  مناسبت‌های **ایران باستان** و مناسبت‌های **اهل سنت** نیز پشتیبانی می‌شوند.

اگر مطمئن نیستید که یک مناسبت واجد شرایط است یا نه، پیش از ارسال PR یک Issue با استفاده از
[قالب پیشنهاد مناسبت](.github/ISSUE_TEMPLATE/suggest_holiday.md) باز کنید.

## شروع سریع

پیش‌نیازها: **<span dir="ltr">Node.js</span> نسخه ۱۸ به بالا** و **<span dir="ltr">pnpm</span>**.

1. مخزن را Fork کنید و یک شاخه (branch) جدید برای تغییرات خود بسازید.
2. وابستگی‌ها را با <code dir="ltr">pnpm install</code> نصب کنید (این دستور قلاب‌های Git را نیز از
   طریق <code dir="ltr">simple-git-hooks</code> فعال می‌کند).
3. داده‌های مناسبت را در پوشه‌ی <code dir="ltr">data/</code> اضافه یا ویرایش کنید (بخش‌های زیر را
   ببینید) یا تغییرات کد را اعمال کنید.
4. دستورهای اعتبارسنجی را اجرا کنید (بخش [اعتبارسنجی](#اعتبارسنجی)).
5. با قالب [Conventional Commits](https://www.conventionalcommits.org/) کامیت کنید (توسط
   <code dir="ltr">commitlint</code> بررسی می‌شود)؛ برای نمونه
   <code dir="ltr">feat(data): add UN World Day</code> یا
   <code dir="ltr">fix(data): correct Jalali date</code>.
6. یک Pull Request باز کنید، تغییرات را توضیح دهید و برای هر مناسبت جدید یا ویرایش‌شده یک منبع رسمی
   ذکر کنید.

## افزودن مناسبت با <code dir="ltr">scripts/add-event.mjs</code>

اسکریپت تعاملی پروژه شما را در ساخت یک مناسبت معتبر YAML راهنمایی می‌کند و آن را به فایل مناسب
اضافه می‌کند:

<div dir="ltr">

```bash
pnpm run add:event
# or directly:
node scripts/add-event.mjs
```

</div>

### این اسکریپت چه کاری انجام می‌دهد

- تقویم (<code dir="ltr">jalali</code>، <code dir="ltr">gregorian</code>،
  <code dir="ltr">hijri</code>)، نوع رویداد (<code dir="ltr">fixed</code> یا
  <code dir="ltr">relative</code>)، تاریخ یا قاعده، عنوان فارسی و انگلیسی، دسته‌بندی و وضعیت تعطیلی
  در ایران (<code dir="ltr">isHolidayInIran</code>) را می‌پرسد.
- ارقام فارسی و عربی را در ورودی‌های عددی به‌صورت خودکار نرمال‌سازی می‌کند.
- یک شناسه‌ی یکتای <code dir="ltr">id</code> می‌سازد
  (<code dir="ltr">&lt;calendar&gt;-MM-DD-&lt;hex&gt;</code> برای رویدادهای ثابت و
  <code dir="ltr">&lt;calendar&gt;-relative-&lt;hex&gt;</code> برای رویدادهای قاعده‌محور).
- فایل مقصد را به‌صورت خودکار انتخاب می‌کند:
  - رویدادهای ثابت ← <code dir="ltr">data/&lt;calendar&gt;/fixed/&lt;MM&gt;.yml</code>
  - بازه‌های چندروزه با قاعده‌ی <code dir="ltr">fixed-date</code> ←
    <code dir="ltr">data/&lt;calendar&gt;/multi-day.yml</code>
  - سایر قواعد پویا ← <code dir="ltr">data/&lt;calendar&gt;/relative.yml</code>
- ورودی را با <code dir="ltr">scripts/event-schema.mjs</code> اعتبارسنجی می‌کند و پیش از نوشتن،
  صحت ساختار YAML جدید را بررسی می‌کند.

### چه زمانی از <code dir="ltr">add-event.mjs</code> استفاده کنیم و چه زمانی YAML را مستقیم ویرایش کنیم

برای افزودن مناسبت‌های استانداردِ تک‌دسته‌ای از <code dir="ltr">pnpm run add:event</code> استفاده کنید
تا محل فایل، قالب شناسه و فیلدهای ضروری به‌صورت خودکار رعایت شوند.

در موارد زیر فایل YAML را **به‌صورت مستقیم** ویرایش کنید:

- اختصاص **بیش از یک دسته‌بندی** (اسکریپت فقط یک دسته‌بندی می‌پرسد).
- ویرایش یا حذف یک مناسبت **موجود**.
- تنظیم <code dir="ltr">offsetDays</code> غیرصفر برای قاعده‌ی <code dir="ltr">computus</code> در
  تقویم میلادی (اسکریپت <code dir="ltr">offsetDays</code> را قرار نمی‌دهد).
- افزودن <code dir="ltr">offsetDays</code> / <code dir="ltr">durationDays</code> به قاعده‌ی
  <code dir="ltr">month-weekday</code> (اسکریپت بازه را فقط برای <code dir="ltr">fixed-date</code>
  و <code dir="ltr">nth-weekday-of-month</code> می‌پرسد).
- استفاده از شناسه‌ی خوانای سفارشی برای یک رویداد پویا (<code dir="ltr">relative</code>).

> **توجه:** <code dir="ltr">add-event.mjs</code> فایل‌های <code dir="ltr">src/data/*.json</code> را
> بازسازی نمی‌کند و بررسی تکراری بودن عنوان را انجام نمی‌دهد. همیشه پس از اجرای آن دستور
> <code dir="ltr">pnpm run build:json</code> را اجرا کنید (قلاب <code dir="ltr">pre-commit</code> نیز
> این کار را به‌صورت خودکار انجام می‌دهد).

## قراردادهای فایل‌های داده

تمام داده‌های منبع در پوشه‌ی <code dir="ltr">data/</code> قرار دارند. **فایل‌های
<code dir="ltr">src/data/*.json</code> را دستی ویرایش نکنید**؛ این فایل‌ها با دستور
<code dir="ltr">pnpm run build:json</code> تولید می‌شوند.

<div dir="ltr">

```text
data/
  gregorian/   # fixed/01.yml … 12.yml, multi-day.yml, relative.yml
  hijri/       # fixed/01.yml … 12.yml, multi-day.yml, relative.yml
  jalali/      # fixed/01.yml … 12.yml, multi-day.yml, relative.yml
```

</div>

### فیلدهای ضروری هر مناسبت

هر فایل شامل یک آرایه‌ی سطح بالای <code dir="ltr">events:</code> است. نمونه‌ای از یک مناسبت ثابت:

<div dir="ltr">

```yaml
- id: jalali-01-01-example
  type: fixed
  month: 1
  day: 1
  title:
    fa: عنوان مناسبت
    en: Occasion Title
  categories:
    - ancient
  isHolidayInIran: true
```

</div>

قواعد اعتبارسنجی که توسط <code dir="ltr">scripts/event-schema.mjs</code> و
<code dir="ltr">scripts/build-json.mjs</code> اعمال می‌شوند:

- **<code dir="ltr">id</code>**: باید در کل تقویم‌ها یکتا باشد.
  - رویدادهای ثابت باید از الگوی <code dir="ltr">&lt;calendar&gt;-MM-DD-&lt;alphanumeric&gt;</code>
    پیروی کنند و تقویم، ماه و روز با پوشه، نام فایل و تاریخ رویداد هماهنگ باشد.
  - رویدادهای پویا در صورت استفاده از الگوی <code dir="ltr">MM-DD</code> باید با تاریخ شروع
    <code dir="ltr">fixed-date</code> مطابقت داشته باشند؛ شناسه‌های توصیفی (مانند
    <code dir="ltr">gregorian-easter</code>) و <code dir="ltr">gregorian-relative-&lt;hex&gt;</code>
    نیز مجازند.
- **<code dir="ltr">type</code>**: برابر با <code dir="ltr">fixed</code> یا
  <code dir="ltr">relative</code>.
- **تاریخ / قاعده**:
  - <code dir="ltr">fixed</code>: عدد صحیح <code dir="ltr">month</code> (۱ تا ۱۲) و
    <code dir="ltr">day</code> در بازه‌ی مجاز تقویم (<code dir="ltr">jalali</code>: ۳۱ روز برای ماه‌های
    ۱ تا ۶ و ۳۰ روز برای ۷ تا ۱۲؛ <code dir="ltr">hijri</code>: ۳۰ روز؛
    <code dir="ltr">gregorian</code>: حداکثر استاندارد شامل ۲۹ فوریه).
  - <code dir="ltr">relative</code>: مقدار <code dir="ltr">rule.base</code> باید یکی از
    <code dir="ltr">fixed-date</code>، <code dir="ltr">nth-weekday-of-month</code>،
    <code dir="ltr">month-weekday</code>، <code dir="ltr">month-end</code>،
    <code dir="ltr">day-candidates</code> یا <code dir="ltr">computus</code> (فقط میلادی) باشد.
    روزهای هفته از <code dir="ltr">0</code> (یکشنبه) تا <code dir="ltr">6</code> (شنبه) هستند و
    <code dir="ltr">occurrence</code> یکی از <code dir="ltr">first</code>،
    <code dir="ltr">second</code>، <code dir="ltr">third</code>، <code dir="ltr">fourth</code> یا
    <code dir="ltr">last</code> است (برای <code dir="ltr">month-end</code> فقط
    <code dir="ltr">last</code> مجاز است).
- **<code dir="ltr">title</code>**: هر دو کلید <code dir="ltr">fa</code> و
  <code dir="ltr">en</code> باید رشته‌ی غیرخالی باشند.
  - <code dir="ltr">title.en</code> نباید شامل نویسه‌های فارسی/عربی باشد.
  - <code dir="ltr">title.fa</code> نباید شامل نویسه‌های لاتین باشد یا به اضافه‌ی معلق (`‌ی`،
    نیم‌فاصله + `ی`) ختم شود.
- **<code dir="ltr">categories</code>**: آرایه‌ی غیرخالی از مقادیر مجاز
  [`CATEGORIES`](src/types/index.ts) مطابق با [شِمای داده](scripts/event-schema.mjs).
  هر مناسبت می‌تواند چند دسته داشته باشد. برچسب سازمانی باید بر پایه‌ی منابع رسمی و
  تعیین، هماهنگی یا برگزاری مشترک مناسبت توسط سازمان باشد. برای مناسبت‌های
  به‌رسمیت‌شناخته‌شده‌ی سازمان ملل از `united_nations` استفاده کنید.
  فهرست و منابع در [گزارش بررسی انتساب سازمانی](docs/un-attribution-audit.md) آمده است.

- **<code dir="ltr">isHolidayInIran</code>**: مقدار بولی (<code dir="ltr">true</code> یا
  <code dir="ltr">false</code>).
- **جلوگیری از تکرار**: شناسه‌ی تکراری در کل مجموعه داده و ترکیب تکراری
  <code dir="ltr">(title.fa, title.en)</code> روی یک تاریخ ثابت در یک تقویم رد می‌شوند.

## اعتبارسنجی

پیش از باز کردن Pull Request این دستورها را اجرا کنید:

| دستور                                                      |                                                                                             کاربرد |
| :--------------------------------------------------------- | -------------------------------------------------------------------------------------------------: |
| <code dir="ltr">pnpm run build:json</code>                 |                      اعتبارسنجی تمام فایل‌های YAML و بازسازی <code dir="ltr">src/data/*.json</code> |
| <code dir="ltr">node scripts/build-json.mjs --check</code> |                            بررسی به‌روز بودن <code dir="ltr">src/data/*.json</code> بدون نوشتن فایل |
| <code dir="ltr">pnpm run lint</code>                       | اجرای بررسی قالب‌بندی و lint با Biome (و <code dir="ltr">pnpm run lint:fix</code> برای اصلاح خودکار) |
| <code dir="ltr">pnpm run typecheck</code>                  |                                                                   بررسی نوع‌ها برای کد منبع و تست‌ها |
| <code dir="ltr">pnpm run build</code>                      |    بازسازی داده‌های JSON و ساخت خروجی <code dir="ltr">dist/</code> با <code dir="ltr">tsdown</code> |
| <code dir="ltr">pnpm exec vitest run</code>                |                 اجرای یک‌باره‌ی تست‌ها (<code dir="ltr">pnpm run test</code> حالت watch را باز می‌کند) |
| <code dir="ltr">pnpm run test:bundle</code>                |                                                         بررسی نقاط ورود tree-shaken برای ESM و CJS |

برای اجرای یکجای همه‌ی بررسی‌ها:

<div dir="ltr">

```bash
pnpm run prepublishOnly
```

</div>

### قلاب‌های Git

این قلاب‌ها با <code dir="ltr">pnpm install</code> به‌صورت خودکار نصب می‌شوند:

- **<code dir="ltr">pre-commit</code>**: دستور <code dir="ltr">build:json</code> را اجرا می‌کند،
  <code dir="ltr">src/data</code> را stage می‌کند و سپس <code dir="ltr">lint-staged</code> و
  <code dir="ltr">pnpm run lint</code> را اجرا می‌کند.
- **<code dir="ltr">commit-msg</code>**: پیام کامیت را با <code dir="ltr">commitlint</code> بررسی
  می‌کند.
- **<code dir="ltr">pre-push</code>**: دستور
  <code dir="ltr">pnpm run build &amp;&amp; pnpm run test</code> را اجرا می‌کند.

</div>
