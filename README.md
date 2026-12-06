# Практична робота № 6. Конвеєр обробки запиту, валідація даних та обробка помилок у NestJS

**Виконав:** Бартко Богдан Романович  
**Курс:** 4  
**Група:** КН 43  
**Дисципліна:** WEB-розробка  
**Рік:** 2026

## Мета роботи

- Побудувати повний конвеєр обробки HTTP-запиту в NestJS: middleware, pipes, controller, interceptor, exception filter.
- Реалізувати валідацію вхідних даних через DTO та `class-validator`.
- Налаштувати глобальний `ValidationPipe` з відсіканням зайвих полів і трансформацією типів.
- Створити власний pipe для очищення рядків від пробілів.
- Реалізувати middleware журналювання запитів, глобальний фільтр помилок і interceptor вимірювання часу.
- Перевірити роботу API реальними запитами та підтвердити відсутність помилок збірки.

## Варіант

Варіант 1 - техніка та гаджети. Сутність `Gadget` описується полями `id`, `title`, `slug`, `price`, `warrantyMonths`, `cpu`, `ramGb`.

Правила валідації для створення товару:

| Поле | Правила |
|---|---|
| `title` | рядок, не порожній, від 5 до 100 символів |
| `price` | додатне число, не більше двох знаків після коми |
| `warrantyMonths` | ціле число від 1 до 60 |
| `cpu` | рядок, не порожній, від 2 до 100 символів |
| `ramGb` | ціле число від 2 до 256 |

## База проєкту

Робота виконується на основі проєкту практичної роботи № 5 (`online-store-modular`). Збережено модульну структуру `SharedModule`, `GadgetsModule`, `OrdersModule`, маршрути `/gadgets` і `/orders`, сервіси, провайдери та життєвий цикл `OnModuleInit`.

До проєкту додано каталог `src/common` з наскрізними компонентами конвеєра запиту:

```text
online-store-validation/
├── src/
│   ├── common/
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   ├── interceptors/
│   │   │   └── timing.interceptor.ts
│   │   ├── middleware/
│   │   │   └── http-logger.middleware.ts
│   │   └── pipes/
│   │       └── trim.pipe.ts
│   ├── gadgets/
│   │   ├── dto/
│   │   │   ├── create-gadget.dto.ts
│   │   │   ├── list-gadgets-query.dto.ts
│   │   │   ├── update-gadget.dto.ts
│   │   │   └── index.ts
│   │   ├── gadget.entity.ts
│   │   ├── gadgets.controller.ts
│   │   ├── gadgets.module.ts
│   │   └── gadgets.service.ts
│   ├── orders/
│   ├── shared/
│   ├── app.module.ts
│   └── main.ts
├── http/
├── screenshots/
├── requests.http
└── package.json
```

![Структура проєкту у VS Code](screenshots/07-structure.png)

*Рисунок 1 - Структура проєкту: каталог `common` містить pipe, middleware, filter та interceptor.*

## Хід виконання

### 1. DTO та валідація вхідних даних

Для створення товару створено клас `CreateGadgetDto`. Кожне поле має набір декораторів `class-validator` з власними повідомленнями українською мовою:

```ts
export class CreateGadgetDto {
  @IsString({ message: 'title має бути рядком' })
  @IsNotEmpty({ message: 'title є обовʼязковим' })
  @MinLength(5, { message: 'title має містити щонайменше 5 символів' })
  @MaxLength(100, { message: 'title не може бути довшим за 100 символів' })
  readonly title: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'price має бути числом із двома знаками після коми' },
  )
  @IsPositive({ message: 'price має бути додатним числом' })
  readonly price: number;

  @IsInt({ message: 'warrantyMonths має бути цілим числом' })
  @Min(1, { message: 'warrantyMonths не може бути менше 1' })
  @Max(60, { message: 'warrantyMonths не може бути більше 60' })
  readonly warrantyMonths: number;

  @IsString({ message: 'cpu має бути рядком' })
  @IsNotEmpty({ message: 'cpu є обовʼязковим' })
  @MinLength(2, { message: 'cpu має містити щонайменше 2 символи' })
  @MaxLength(100, { message: 'cpu не може бути довшим за 100 символів' })
  readonly cpu: string;

  @IsInt({ message: 'ramGb має бути цілим числом' })
  @Min(2, { message: 'ramGb не може бути менше 2' })
  @Max(256, { message: 'ramGb не може бути більше 256' })
  readonly ramGb: number;
}
```

![DTO для створення товару](screenshots/08-dto-create.png)

*Рисунок 2 - `CreateGadgetDto` з правилами валідації варіанта 1.*

Для часткового оновлення створено `UpdateGadgetDto`: усі поля позначені `@IsOptional()`, але зберігають ті самі обмеження, що й при створенні. Це дозволяє оновлювати окремі поля без передавання повного об'єкта.

![DTO для оновлення товару](screenshots/09-dto-update.png)

*Рисунок 3 - `UpdateGadgetDto`: необов'язкові поля з тими самими правилами.*

### 2. Глобальний ValidationPipe та власний TrimPipe

У `main.ts` зареєстровано два глобальні pipe. Порядок важливий: спочатку `TrimPipe` очищує рядки, потім `ValidationPipe` перевіряє вже нормалізовані значення.

```ts
app.useGlobalPipes(
  new TrimPipe(),
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

Параметри `ValidationPipe`:

- `whitelist: true` - видаляє поля, яких немає в DTO;
- `forbidNonWhitelisted: true` - не просто видаляє, а повертає помилку 400 на зайве поле;
- `transform: true` - перетворює вхідні значення до типів DTO, зокрема рядок запиту в число.

![Глобальний конвеєр у main.ts](screenshots/10-main-pipeline.png)

*Рисунок 4 - Реєстрація `TrimPipe`, `ValidationPipe`, `GlobalExceptionFilter` і `TimingInterceptor` у `main.ts`.*

`TrimPipe` рекурсивно обробляє рядки, масиви та вкладені об'єкти. Порожні рядки після очищення не перетворюються на `null`, тому подальша валідація `@IsNotEmpty()` працює коректно.

![Власний TrimPipe](screenshots/11-trim-pipe.png)

*Рисунок 5 - `TrimPipe` очищує рядки та рекурсивно обходить об'єкти й масиви.*

### 3. Middleware журналювання запитів

`HttpLoggingMiddleware` підключено в `AppModule` для всіх маршрутів. Middleware фіксує метод, URL, IP-адресу клієнта та час виконання, а запис у журнал робить у події `finish`, коли відповідь уже сформована.

```ts
export class HttpLoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction): void {
    const { method, originalUrl, ip } = request;
    const startedAt = process.hrtime.bigint();

    response.on('finish', () => {
      const durationMs =
        Number(process.hrtime.bigint() - startedAt) / 1_000_000;

      this.logger.log(
        `${method} ${originalUrl} ${response.statusCode} +${durationMs.toFixed(2)}ms [${ip ?? 'unknown'}]`,
      );
    });

    next();
  }
}
```

![Middleware журналювання](screenshots/12-middleware.png)

*Рисунок 6 - `HttpLoggingMiddleware` пише рядок журналу після завершення відповіді.*

![Підключення middleware в AppModule](screenshots/13-app-module.png)

*Рисунок 7 - `AppModule` реалізує `NestModule` і застосовує middleware до маршруту `*`.*

### 4. Глобальний фільтр помилок

`GlobalExceptionFilter` перехоплює всі `HttpException` і формує єдиний формат відповіді для помилок валідації, незнайдених сутностей і стандартних помилок NestJS:

```json
{
  "success": false,
  "statusCode": 400,
  "timestamp": "2026-12-06T06:54:45.900Z",
  "path": "/gadgets",
  "method": "POST",
  "error": "Bad Request",
  "message": [
    "property hackerField should not exist",
    "price має бути додатним числом"
  ]
}
```

Фільтр також розбирає `message`, яке `ValidationPipe` повертає масивом, і зводить його до масиву рядків. Помилка журналюється методом `Logger.warn`.

![Глобальний фільтр помилок](screenshots/14-exception-filter.png)

*Рисунок 8 - `GlobalExceptionFilter` формує уніфіковане тіло помилки та пише попередження в журнал.*

### 5. Interceptor вимірювання часу

`TimingInterceptor` вимірює час виконання маршруту та додає заголовок `X-Response-Time`. Замір завершується як при успішній відповіді, так і при помилці, тому заголовок присутній і в успішних, і в неуспішних запитах.

```ts
intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
  const http = context.switchToHttp();
  const request = http.getRequest<Request>();
  const response = http.getResponse<Response>();
  const startedAt = process.hrtime.bigint();

  const finish = (): void => {
    const durationMs =
      Number(process.hrtime.bigint() - startedAt) / 1_000_000;

    if (!response.headersSent) {
      response.setHeader('X-Response-Time', `${durationMs.toFixed(2)}ms`);
    }
  };

  return next.handle().pipe(tap({ next: finish, error: finish }));
}
```

![Interceptor вимірювання часу](screenshots/15-timing-interceptor.png)

*Рисунок 9 - `TimingInterceptor` додає заголовок `X-Response-Time` і журналює тривалість.*

### 6. Валідація query-параметрів

Для списку товарів створено `ListGadgetsQueryDto`. Параметр `limit` приходить рядком, тому використано `@Type(() => Number)` з `class-transformer`, а далі - звичайні числові правила `class-validator`:

```ts
export class ListGadgetsQueryDto {
  @IsOptional()
  @IsString({ message: 'search має бути рядком' })
  @MaxLength(100, { message: 'search не може бути довшим за 100 символів' })
  readonly search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'limit має бути цілим числом' })
  @Min(1, { message: 'limit не може бути менше 1' })
  @Max(100, { message: 'limit не може бути більше 100' })
  readonly limit?: number;
}
```

![DTO для query-параметрів](screenshots/16-query-dto.png)

*Рисунок 10 - `ListGadgetsQueryDto` перетворює `limit` у число та перевіряє діапазон.*

## Результати тестування

Усі запити виконано через REST Client у VS Code. Повний набір запитів міститься у файлі `requests.http`.

| № | Запит | Очікуваний результат | Фактичний результат |
|---|---|---|---|
| 1 | `POST /gadgets` з валідними даними та пробілами | 201, очищені `title` і `cpu`, заголовок `X-Response-Time` | 201, `title` і `cpu` без пробілів, `X-Response-Time: 6.85ms` |
| 2 | `POST /gadgets` із полем `hackerField` і від'ємною ціною | 400, повідомлення про заборонене поле та ціну | 400, `property hackerField should not exist`, `price має бути додатним числом` |
| 3 | `POST /gadgets` з некоректними типами | 400 у форматі фільтра | 400, шість повідомлень валідації в масиві `message` |
| 4 | `GET /gadgets?limit=1` | 200, масив з одного елемента | 200, один товар |
| 4а | `GET /gadgets?limit=abc` | 400, помилка перетворення в число | 400, `limit має бути цілим числом` |
| 5 | `GET /gadgets/missing-id` | 404 у тому самому форматі | 404, `Сутність з ID missing-id не знайдена` |

### Тест 1. Створення товару з валідними даними

Запит містить зайві пробіли в полях `title` і `cpu`. У відповіді ці поля вже очищені, статус 201, заголовок `X-Response-Time` присутній.

![Тест 1 - створення товару](screenshots/01-test1-created.png)

*Рисунок 11 - `POST /gadgets`: 201 Created, очищені `title` і `cpu`, `X-Response-Time: 6.85ms`.*

### Тест 2. Заборонене поле та невалідна ціна

Поле `hackerField` відсутнє в DTO, тому `forbidNonWhitelisted` повертає помилку. Від'ємна ціна додатково не проходить `@IsPositive`.

![Тест 2 - заборонене поле](screenshots/02-test2-forbidden.png)

*Рисунок 12 - `POST /gadgets` з `hackerField`: 400 Bad Request і два повідомлення.*

### Тест 3. Некоректні типи даних

У запиті `price` передано рядком, `warrantyMonths` дорівнює 0, `ramGb` - рядок. Фільтр повертає всі помилки одним масивом у єдиному форматі.

![Тест 3 - некоректні типи](screenshots/03-test3-types.png)

*Рисунок 13 - `POST /gadgets` з некоректними типами: 400 і перелік усіх порушень.*

### Тест 4. Трансформація query-параметра

`limit=1` надходить рядком, `@Type(() => Number)` перетворює його в число, і сервіс повертає один елемент.

![Тест 4 - query limit](screenshots/04-test4-query.png)

*Рисунок 14 - `GET /gadgets?limit=1`: 200 OK і масив з одного товару.*

### Тест 4а. Некоректний query-параметр

Значення `abc` не перетворюється в число, тому повертається 400 з повідомленнями про тип і діапазон.

![Тест 4а - некоректний limit](screenshots/05-test4a-limit-invalid.png)

*Рисунок 15 - `GET /gadgets?limit=abc`: 400 Bad Request у форматі глобального фільтра.*

### Тест 5. Неіснуючий товар

`GET /gadgets/missing-id` повертає 404 у тому самому форматі, що й помилки валідації. Це підтверджує, що фільтр перехоплює не лише помилки `ValidationPipe`, а й `NotFoundException` сервісу.

![Тест 5 - 404](screenshots/06-test404.png)

*Рисунок 16 - `GET /gadgets/missing-id`: 404 Not Found з уніфікованим тілом.*

## Журнал сервера

Під час виконання запитів у консолі сервера видно роботу всіх компонентів конвеєра: middleware, interceptor і фільтра.

![Журнал сервера](screenshots/18-server-logs.png)

*Рисунок 17 - Журнал `npm run start:prod`: рядки `[HTTP]`, `[TIMING]` і попередження `[GlobalExceptionFilter]` для 400.*

## Перевірка в браузері

Маршрут `GET /gadgets` відкрито в Chrome. Панель Console не містить помилок, сторінка повертає JSON з товарами.

![Консоль браузера без помилок](screenshots/19-browser-console.png)

*Рисунок 18 - Chrome DevTools Console: повідомлень про помилки немає.*

## Збірка проєкту

```bash
npm run build
```

Збірка завершується без помилок, код виходу 0.

![Успішна збірка](screenshots/17-build.png)

*Рисунок 19 - `npm run build`: компіляція TypeScript без помилок, `EXIT CODE: 0`.*

## Інструкція запуску

1. Встановити залежності:

```bash
npm install
```

2. Запустити сервер у режимі розробки:

```bash
npm run start:dev
```

3. Відкрити `requests.http` у VS Code з розширенням REST Client і виконати потрібний запит або звернутися до API безпосередньо:

```http
GET http://localhost:3000/gadgets

POST http://localhost:3000/gadgets
Content-Type: application/json

{
  "title": "Ноутбук ASUS ROG Strix 16",
  "price": 52999.5,
  "warrantyMonths": 24,
  "cpu": "Intel Core i9-14900HX",
  "ramGb": 32
}
```

4. Зібрати та запустити застосунок у production-режимі:

```bash
npm run build
npm run start:prod
```

Сервер працює на порту 3000. Перевірка списку товарів: `http://localhost:3000/gadgets`.

## Висновки

У роботі побудовано повний конвеєр обробки запиту NestJS. Middleware журналює кожен запит, pipe очищує та перевіряє дані, controller передає керування сервісу, interceptor вимірює час і додає заголовок `X-Response-Time`, а глобальний фільтр зводить усі помилки до єдиного формату.

Глобальний `ValidationPipe` з `whitelist` і `forbidNonWhitelisted` захищає API від зайвих полів, а `transform` дозволяє коректно працювати з query-параметрами. Власний `TrimPipe` усуває проблему пробілів у текстових полях до етапу валідації.

Тестування підтвердило очікувану поведінку для валідних даних, заборонених полів, некоректних типів, query-параметрів і незнайдених сутностей. Збірка проєкту завершується без помилок, сервер працює стабільно, а консоль браузера не містить повідомлень про помилки.
