# MAKAN customer app

The iOS and Android projects package a customer-only build of the website with Capacitor. The app shares the website’s Supabase project and customer flows, including guest browsing, property search and photos, saved properties, inquiries, and account settings. The Account tab offers a preview with sample data.

## Run locally

From the repository root, with Node.js 22 or newer:

```sh
npm ci --prefix web
npm ci --prefix mobile
npm --prefix mobile run dev
```

The browser preview is at http://127.0.0.1:3010.

## Run on a device or simulator

```sh
npm --prefix mobile run sync
npm --prefix mobile run open:ios
npm --prefix mobile run open:android
```

Use the build and run controls in Xcode or Android Studio. Run `sync` after changing shared web code. The app uses assets bundled with each build and connects directly to Supabase for live data.

For real email confirmation and password recovery, add `com.makan.customer://auth/**` to the Supabase Auth redirect allowlist. The app uses PKCE, so open the email link on the same device that requested it. Browser preview email flows also need the preview origin on the allowlist. Store distribution requires signing under the project owner’s developer accounts.
