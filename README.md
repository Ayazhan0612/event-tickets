# BiletHub + Freedom Pay (Қазақстан)

Бұл бумада **Freedom Pay (`api.freedompay.kz`)** төлем шлюзіне қосылатын дайын Node.js бэкенд-сервері және `index.html` фронтенді бар.

## Іске қосу жолы
1. [Freedom Pay](https://freedompay.kz/) жүйесінен **Merchant ID** және **Secret Key** алыңыз (тест режимінде де істейді).
2. `.env.example` файлын `.env` деп көшіріп, ішіне өз `FREEDOM_MERCHANT_ID` және `FREEDOM_SECRET_KEY` мәндеріңізді жазыңыз.
3. Терминалда іске қосыңыз:
   ```bash
   npm install
   npm start
   ```
4. Сервер `http://localhost:3000` (немесе Render/Railway-ға жүктесеңіз сол HTTPS сілтемеде) іске қосылады.
