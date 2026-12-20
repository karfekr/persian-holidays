<div dir="ltr" align=center>

[**فارسی**](README_FA.md) / [**English**](README.md)

</div>

<div dir="rtl">

# 📦 پکیج persian-holidays

موتور یکپارچه‌ی مناسبت‌ها و تعطیلات برای تقویم‌های جلالی (شمسی)، هجری قمری و میلادی؛ همراه با
داده‌های دوزبانه(فارسی و انگلیسی)، دسته‌بندی رسمی تعطیلات و پشتیبانی از مناسبت‌های ثابت، چندروزه و
پویا (قاعده‌محور).

## ✨ ویژگی‌ها

- **پشتیبانی از سه تقویم در یک پکیج**: جلالی، هجری قمری و میلادی
- **پشتیبانی از مناسبت‌های پیچیده**: شامل مناسبت‌هایی مانند عید پاک (میلادی) و چهارشنبه‌سوری (جلالی)
- **امکان وارد کردن داده‌های یک تقویم** برای کاهش حجم خروجی
- **بدون هیچ وابستگی(Zero Dependencies)**
- **سیستم Adapter منعطف**: یک Adapter سراسری تعریف کنید یا برای هر فراخوانی Adapter اختصاصی ارسال
  کنید
- **عناوین دوزبانه برای رویدادها**
- **فیلترهای دسته‌بندی منعطف و هم‌پوشان**

## 📦 نصب

<div dir="ltr">

```bash
npm install persian-holidays
```

</div>

## 🚀 نحوه استفاده

برای دسترسی به هر سه تقویم از `persian-holidays` استفاده کنید. اگر فقط یک تقویم لازم دارید،
همه‌ی توابع را از `persian-holidays/jalali`، `persian-holidays/gregorian` یا `persian-holidays/hijri`
وارد کنید. رابط همه‌ی مسیرها یکسان است. نام تقویم مربوط را به‌عنوان آرگومان اول بدهید.

<div dir="ltr">

```ts
import { getEvents, getMonthEvents } from "persian-holidays";

const nowruz = getEvents("jalali", 1, 1);
const ramadan = getMonthEvents("hijri", 9, { categories: ["religious", "shia"] });
```

</div>

مناسبت‌های ثابت و روزهای معلومِ بازه‌هایی با تاریخ شروع ثابت، بدون آداپتر هم برمی‌گردند.
اگر سال را مشخص نکنید، قواعد وابسته به سال نادیده گرفته می‌شوند. با تعیین سال، قواعد روز هفته
در کل تقویم انتخابی بررسی می‌شوند و به آداپتر نیاز دارند. پیش از فراخوانی `getYearEvents`
آداپتر را مطابق نمونه‌ی زیر تنظیم کنید.

### گزینه‌ها و نتیجه‌ی پرس‌وجو

<div dir="ltr">

```ts
type QueryOptions = {
  year?: number;
  categories?: CategoryType[];
  adapter?: AdapterType;
  trueHolidays?: boolean;
};

declare function getEvents(
  calendar: CalendarType,
  month: number,
  day: number,
  options?: QueryOptions,
): EventType[];
declare function getMonthEvents(
  calendar: CalendarType,
  month: number,
  options?: QueryOptions,
): EventType[];
declare function getYearEvents(
  calendar: CalendarType,
  year: number,
  options?: QueryOptions,
): EventType[];
```

</div>

- ماه باید عدد صحیح بین ۱ و ۱۲ و روز عدد صحیح بین ۱ و ۳۱ باشد. مقادیر نامعتبر باعث خطای
  `RangeError` می‌شوند. این بررسی وجود تاریخ در سال مشخص را تضمین نمی‌کند.
- تابع `getYearEvents` سال را از آرگومان دوم می‌گیرد. آداپترِ هر فراخوانی بر آداپتر سراسری اولویت دارد.
- اگر `categories` خالی باشد یا آن را ندهید، همه‌ی مناسبت‌ها برمی‌گردند. در غیر این صورت،
  تطابق با یکی از دسته‌ها کافی است. فهرست تقویم‌ها در `CALENDAR_TYPES` و مقادیر مجاز
  `CategoryType` در `CATEGORIES` قرار دارند.

<div dir="ltr">

`government`, `religious`, `shia`, `sunni`, `ancient`, `international`, `historical`,
`united_nations`, `world_health_organization`, `unesco`

</div>

- گزینه‌ی `trueHolidays: false` مقدار `isHolidayInIran` را در تمام نتایج به `false` تغییر می‌دهد
  و هیچ مناسبتی را حذف نمی‌کند. در حالت پیش‌فرض مقدار ثبت‌شده‌ی هر مناسبت حفظ می‌شود.

## 📘 ساختار مناسبت‌ها

<div dir="ltr">

```ts
type EventType = {
  id: string;
  title: BilingualTitle; // { fa: string; en: string }
  categories: CategoryType[];
  date: DateType; // { month: number; day: number }
  isHolidayInIran: boolean;
  calendar: CalendarType;
  type: OccasionType; // "fixed" | "relative"
};
```

</div>

در پرس‌وجوی ماهانه و سالانه، برای هر تاریخ منطبق یک ردیف برمی‌گردد. یک شناسه می‌تواند در چند تاریخ تکرار شود.

## ⚙️ پیکربندی Adapter

### چرا Adapter؟

برای محاسبه‌ی مناسبت‌های پویا، موتور به دو اطلاعات اساسی نیاز دارد:

1. اولین روز هفته‌ی یک ماه مشخص چیست؟
2. آن ماه چند روز دارد؟

به‌جای وابسته شدن به یک کتابخانه‌ی خاص برای مدیریت تاریخ، این مسئولیت از طریق Adapter به کاربر
واگذار شده است.

هر شیئی که رابط زیر را پیاده‌سازی کند، یک Adapter معتبر محسوب می‌شود:

<div dir="ltr">

```ts
interface AdapterType {
  firstWeekdayOfMonth(
    calendar: "jalali" | "gregorian" | "hijri",
    year: number,
    month: number,
  ): number;

  monthLength(calendar: "jalali" | "gregorian" | "hijri", year: number, month: number): number;
}
```

</div>

شماره‌ی روزهای هفته از ۰ (یکشنبه) تا ۶ (شنبه) است. برای حذف آداپتر سراسری از `clearAdapter()`
استفاده کنید. هر دو تابع `setAdapter()` و `clearAdapter()` حافظه‌ی پنهان قواعد را پاک می‌کنند.
اگر رفتار همان شیء آداپتر را تغییر دادید، `clearRuleCache()` را فراخوانی کنید.

### 🔧 نمونه آداپتر با استفاده از `@internationalized/date`

<div dir="ltr">

```ts
import { getYearEvents, setAdapter } from "persian-holidays";
import {
  CalendarDate,
  PersianCalendar,
  IslamicUmalquraCalendar,
  GregorianCalendar,
  getDayOfWeek,
} from "@internationalized/date";

const CALENDARS = {
  jalali: new PersianCalendar(),
  hijri: new IslamicUmalquraCalendar(),
  gregorian: new GregorianCalendar(),
};

setAdapter({
  firstWeekdayOfMonth(calendar, year, month) {
    return getDayOfWeek(new CalendarDate(CALENDARS[calendar], year, month, 1), "en-US", "sun");
  },
  monthLength(calendar, year, month) {
    const cal = CALENDARS[calendar];
    return cal.getDaysInMonth(new CalendarDate(cal, year, month, 1));
  },
});

const allOf1403 = getYearEvents("jalali", 1403);
```

</div>

## 🤝 مشارکت و حمایت

برای ثبت مناسبت، `pnpm run add:event` را اجرا کنید. تقویم را انتخاب کنید و تاریخ ثابت را به‌شکل `MM-DD` وارد کنید یا قاعده‌ی تاریخ متغیر را انتخاب کنید. نام فارسی و انگلیسی را بنویسید، شماره‌ی دسته را انتخاب کنید و با `y` یا `n` وضعیت تعطیلی رسمی در ایران را مشخص کنید. اسکریپت مناسبت را در فایل YAML مربوط در `data/` ذخیره می‌کند.

### مناسبت‌های چندروزه

برای مناسبت چندروزه یک رکورد با `type: relative` بنویسید. اگر تاریخ آغاز مشخص است،
در `rule` از `base: fixed-date` و فیلدهای `month`، `day` و `durationDays` استفاده کنید.
مثلاً برای هفته‌ای که از اول فوریه شروع می‌شود، مقدارها به‌ترتیب `2`، `1` و `7` هستند.
روز شروع هم جزو مدت مناسبت است.

برای هفت روز بعد از اولین سه‌شنبه‌ی مه، قاعده‌ی `nth-weekday-of-month` را با `month: 5`،
`weekday: 2`، `occurrence: first`، `offsetDays: 1` و `durationDays: 7` تعریف کنید.
قاعده‌ی روز هفته به سال و آداپتر نیاز دارد. برای عبور از ماهی با طول متغیر، سال را مشخص کنید
و برای ماه‌های متغیر شمسی و قمری آداپتر هم بدهید. پس از ویرایش فایل‌های YAML دستور `pnpm build:json` را اجرا کنید.

شما می‌توانید از ادامه‌ی توسعه‌ی این پروژه با روش‌های زیر حمایت کنید:

- مشارکت مستقیم در توسعه‌ی پروژه
- افزودن مناسبت‌های جدید از طریق Issue یا Pull Request
- گزارش باگ‌ها یا پیشنهاد قابلیت‌های جدید
- دنبال کردن وب‌سایت و کانال‌های تلگرام کرفکر

<div align=center>

[![Website](https://img.shields.io/badge/Website-karfekr.ir-orange)](https://karfekr.ir)
[![Telegram Channel](https://img.shields.io/endpoint?color=neon&label=Karfekr&style=flat-square&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2Fkarfekr)](https://t.me/karfekr)

</div>

</div>
