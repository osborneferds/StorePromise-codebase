# Shopify CLI setup for the existing StorePromise app

This is a one-time local authentication step. It links the code to the **existing** StorePromise app in your Shopify Developer Dashboard. It must not create a second app.

## Before starting

- Install Node.js 22 LTS.
- Have access to the Shopify Partner/Developer organization that owns StorePromise.
- In the StorePromise app's **Settings**, copy its **Client ID**. Do not copy or share the Client secret.
- Keep the Client ID private to your own terminal session. It is not the Client secret, but there is no reason to post it in chat.

## 1. Clone the repository

PowerShell:

```powershell
git clone https://github.com/osborneferds/StorePromise-codebase.git
cd StorePromise-codebase
```

## 2. Install or update Shopify CLI

```powershell
npm install -g @shopify/cli@latest
shopify version
```

## 3. Scaffold the official React Router app and link the existing app

Replace the placeholder with the Client ID copied from the StorePromise app Settings page:

```powershell
shopify app init --template=reactRouter --client-id YOUR_STOREPROMISE_CLIENT_ID --path .\shopify-app
```

Complete any browser sign-in prompt using the Shopify account that owns the existing app. The `--client-id` option tells Shopify CLI to link this project to the existing app rather than create another app record.

If the command reports that the target directory already exists, stop and inspect it. Do not delete the existing repository files.

## 4. Confirm the link

```powershell
cd .\shopify-app
shopify app info
```

Confirm the displayed app is **StorePromise**. Do not run `shopify app deploy`, `shopify app release`, or change the active version yet.

## 5. Return the safe output

Send the terminal output from `shopify app info` and the names of files created under `shopify-app`. Redact any token, secret, access token, or environment variable value. Never send the Client secret or the contents of a real `.env` file.

## Important

- This setup does not publish the app.
- Do not deploy or release an app version at this stage.
- The app's current active version remains unchanged unless you explicitly run a deploy/release command.
- The scanner code currently in the repository will be integrated into the generated Shopify app after the scaffold is linked and inspected.
