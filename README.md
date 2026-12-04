# The Alliance Church South Africa, Middelburg: website

This repository holds the church website. When anything here changes, the website updates by itself in about 1–2 minutes.

- **To add or remove gallery photos**, open the [gallery](gallery/) folder and follow the instructions there.
- **To add or change events on the calendar** (for example next year's calendar), open the [calendar](calendar/) folder and follow the instructions there.
- **To check that an update has finished**, open the **Actions** tab. A green tick means the website is live.

---

## One-time setup (only needed once, when the repository is first created)

### 1. Create the repository
1. Sign in to GitHub and click **+** (top right) → **New repository**.
2. Give it a name, for example `tacsa-website`.
3. Choose **Public**. Free GitHub accounts can only publish websites from public repositories.
4. Tick **Add a README file**, then click **Create repository**.

### 2. Upload the website files
1. In the new repository, click **Add file** → **Upload files**.
2. Open the unzipped website folder on your computer, select **everything inside it**, and drag it onto the GitHub page. Folders must be dragged in; the "choose your files" button can't pick folders.
3. When GitHub asks whether to replace `README.md`, allow it.
4. Click **Commit changes** and wait for the upload to finish.

### 3. Turn on the website
1. Go to **Settings** → **Pages** (left menu).
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Go to the **Actions** tab → click **Publish website** (left) → **Run workflow** → **Run workflow**.
4. When it shows a green tick, the website address appears in **Settings → Pages**, usually `https://<your-username>.github.io/<repository-name>/`.

### 4. Check the hidden folder made it
In the repository's file list you should see a folder called **`.github`**. On a Mac this folder is hidden in Finder, so it can be missed during upload. If it isn't there:

1. Click **Add file** → **Create new file**.
2. In the name box, type exactly: `.github/workflows/publish-website.yml`
3. Paste in everything from the grey box below, then click **Commit changes**.
4. Repeat step 3 above (**Actions → Publish website → Run workflow**).

```yaml
name: Publish website

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install image resizer
        run: npm install --no-save --no-package-lock sharp@0.33.5

      - name: Build site and gallery
        run: node scripts/build-gallery.mjs --out _site

      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

### Using your own domain (optional)
To use an address like `www.yourchurch.co.za`, go to **Settings → Pages → Custom domain**, type the address, and follow GitHub's instructions for updating the domain's DNS settings with your domain provider.
