# Content backup

`.github/workflows/backup-content.yml` runs `backup-content.mjs` every night at 03:17 UTC, and on demand from the Actions tab. It copies all published Prismic content, and the original media files that content uses, into a private Cloudflare R2 bucket. The script uses only Node built-ins and reads Prismic's public API, so no packages are installed and no Prismic token is needed.

## What is in the bucket

```text
snapshots/<UTC timestamp>/documents.json.gz   every published document, all types and languages
snapshots/<UTC timestamp>/repository.json     type names, tags, languages and refs
snapshots/<UTC timestamp>/custom-types.json   full content type definitions, from prismic/customtypes/
snapshots/<UTC timestamp>/shared-slices.json  shared slice definitions, from prismic/slices/ (none today)
snapshots/<UTC timestamp>/manifest.json       counts, plus each asset's original URL and key
assets/<host>/<path>                          original files from the Prismic media library
```

Each run adds a new snapshot folder. Each media file is uploaded once, the first time a document uses it: Prismic gives every upload its own path, so these files never change. Nothing is ever overwritten, which is what lets the bucket lock (see Setup) work.

Not included: unpublished drafts and Prismic releases (the public API only serves published content), and media library files no document uses.

## Content types

Restoring into a new Prismic repository needs the content types first, so their full definitions are saved in git under `prismic/customtypes/` (and `prismic/slices/` for shared slices) and copied into every snapshot. They live in git rather than being downloaded each night because Prismic's Custom Types API only accepts write tokens, and the nightly backup holds no Prismic token.

You can change content types in Prismic whenever you like: the content keeps being backed up either way. Each night the backup compares the saved definitions with what Prismic serves, and flags a type or field that was added or removed (or a new slice). To bring the saved definitions up to date:

1. Put a Prismic write token in `.env.local` as `PRISMIC_WRITE_TOKEN` (Prismic → Settings → API & Security → Write APIs), if it isn't there already.
2. Run `pnpm backup:types`. It only reads from Prismic, and rewrites `prismic/customtypes/` and `prismic/slices/`.
3. Commit the changes, ideally in the same PR as any code that uses the new fields.

Or ask Claude to "refresh the backup's content types". The nightly check can't see a change to a field's settings (for example a new option in a select field), or changes to a type with no published documents beyond its name, so refresh after changing a type even if the backup stays quiet.

## When it fails

GitHub emails the person who last changed the workflow's schedule when a scheduled run fails. A run fails if:

- Prismic or R2 can't be reached, a secret is missing, or `prismic/customtypes/` is empty.
- A media file couldn't be downloaded (the snapshot is still uploaded).
- The number of documents fell by more than 2% since the last backup (the snapshot is still uploaded). That means content was deleted: check Prismic.
- Content types changed in Prismic since they were last saved (the snapshot is still uploaded). Follow [Content types](#content-types) above; the run's annotations list what changed.

Check that **GitHub → Settings → Notifications → Actions** has email turned on for failed workflows, or none of these reach you.

GitHub says nothing when a run never happens, for example when it turns off scheduled workflows in a public repository after 60 days without a commit, or skips a scheduled run when it's busy. So each run also reports to [Healthchecks.io](https://healthchecks.io), which emails you if it hasn't heard of a successful run for two days, and when a run fails. If the workflow was turned off, re-enable it from the Actions tab.

## Setup

One-off, in the Cloudflare dashboard (the account that already serves sketchplanations.com):

1. **R2 Object Storage → Overview**: enable R2. Cloudflare asks for a payment method, but this backup stays inside the free tier (10 GB of storage; the first full backup is about 1 GB, and each nightly snapshot adds about 1 MB).
2. **Create bucket**: name it, for example, `sketchplanations-backup`. Location: Automatic. Leave public access off.
3. **R2 Object Storage → Overview → Account Details → API Tokens → Manage → Create Account API token** (an account token keeps working if your own login changes): permission **Object Read and Write**, applied to **that bucket only**, no expiry or a long one (note the date). Copy the **Access Key ID** and **Secret Access Key** (the secret is shown only once) and your **Account ID** (under Account Details on the R2 overview page).

At [Healthchecks.io](https://healthchecks.io) (free account; alerts go to the email you sign up with):

4. **Add Check**: name it `Sketchplanations backup`. Set the schedule to **Simple**, period **1 day**, grace time **1 day**: it then alerts only after two days without a successful run, so one skipped GitHub run doesn't wake you. Copy its **ping URL** (`https://hc-ping.com/…`). Treat it as a secret: anyone with it could report fake successful runs.

Then in GitHub, **Settings → Environments → New environment**, name it `backup`. Under **Deployment branches and tags**, choose **Selected branches and tags** and add `main`, so only workflows running on `main` can read its secrets. Then under **Environment secrets → Add environment secret**, add:

| Secret                         | Value                          |
| ------------------------------ | ------------------------------ |
| `BACKUP_R2_ACCOUNT_ID`         | Cloudflare account ID          |
| `BACKUP_R2_BUCKET`             | Bucket name                    |
| `BACKUP_R2_ACCESS_KEY_ID`      | Access Key ID from the token   |
| `BACKUP_R2_SECRET_ACCESS_KEY`  | Secret Access Key from the token |
| `BACKUP_HEALTHCHECK_URL`       | Healthchecks.io ping URL         |

Run **Actions → Back up content → Run workflow** once to make the first full copy (a few minutes). The check on Healthchecks.io should then show as up.

### Then lock the bucket

Leave the bucket unlocked until the first manual run and one nightly run have both succeeded and the files look right, so a bad first attempt can still be deleted. Then, **don't skip this**: in the bucket's **Settings → Bucket lock rules → Add rule**, add a rule named `keep-backups` with no prefix (the whole bucket) and a retention of 365 days. From then on nothing in the bucket can be deleted or overwritten for a year, even by someone holding a valid token.

## Restoring

Download what you need with any S3 tool pointed at `https://<account id>.r2.cloudflarestorage.com`, or from the bucket's page in the Cloudflare dashboard. For example, with the AWS CLI and a read token:

```bash
aws s3 sync s3://sketchplanations-backup ./restore --endpoint-url https://<account id>.r2.cloudflarestorage.com
```

`documents.json.gz` is the raw Prismic API response for each document, so it can be read directly or re-imported with Prismic's Migration API. Image fields in it point at `images.prismic.io` URLs; `manifest.json` maps each of those to its file in `assets/`.

## Running it locally

```bash
node scripts/backup/backup-content.mjs --out /tmp/sketchplanations-backup
```

This downloads everything (about 1 GB) into that folder without touching the bucket.
