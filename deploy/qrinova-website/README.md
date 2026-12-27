# Qrinova — 2 Ayrı Cloud Run (`*.run.app`) Servisi

1. **QR Login + Admin + Menyular (`qrinova-login`):** `https://qrinova-login-<hash>.europe-west2.run.app` (`APP_MODE=app`)
2. **Təqdimat Saytı (`qrinova-website`):** `https://qrinova-website-<hash>.europe-west2.run.app` (`APP_MODE=website` — `/login`, `/admin`, `/api/*` tam bağlıdır)

## 1) Təqdimat Saytını Ayrı `*.run.app` Servisinə Deploy

```bash
gcloud run deploy qrinova-website \
  --source deploy/qrinova-website \
  --region europe-west2 \
  --allow-unauthenticated \
  --set-env-vars QR_APP_URL="https://qrinova-login-<hash>.europe-west2.run.app"
```

## 2) AI Studio Remix ilə 2-ci `*.run.app` URL Yaratmaq

1. Bu layihəni **Publish** edin → 1-ci `*.run.app` URL (**QR Login + Menyular**) yaranır.
2. **Remix** düyməsi ilə layihənin 2-ci kopyasını yaradın.
3. Yeni layihədə **Settings → Secrets / Environment** bölməsində təyin edin:
   - `APP_MODE=website`
   - `QR_APP_URL=https://<1-ci-login-servisiniz>.run.app`
4. Yeni layihəni **Publish** edin → 2-ci ayrıca `*.run.app` URL (**yalnız Təqdimat Saytı**) yaranır.

## Yeniləmə

Əsas layihədə təqdimat saytında dəyişiklik etdikdən sonra bu paketi yeniləmək üçün kök qovluqda işlədin:

```bash
npm run sync:website
```
