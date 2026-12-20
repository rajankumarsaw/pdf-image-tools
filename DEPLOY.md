# Deploying this site

Live site: https://vercel-two-mu.vercel.app (alias of the `vercel` project on Vercel, team `rajankumarsaw`, Hobby/free plan).

There is **no Git integration**: Vercel does not build from this repository. Every change goes live only when someone runs the Vercel CLI from a folder that contains the code **and** the model file. This file is the whole procedure.

---

## 1. What the deploy folder needs

| Path | Where it comes from |
| --- | --- |
| every tracked file in this repo | `git clone` |
| `api/isnet.onnx` (178,648,008 bytes) | `node scripts/fetch-model.js` (downloads from the rembg release, verifies size + sha256) |
| `node_modules` | not needed locally; Vercel installs from `package.json` on its side |

`api/isnet.onnx` is **not** in the repository (178 MB binary). `vercel.json` lists it under `includeFiles` for `api/remove-bg-isnet.js`, so the file must exist before you deploy or the function deploys without its model and background removal fails with `Load model ... failed: File doesn't exist`.

## 2. Fresh deploy, start to finish

```bash
git clone https://github.com/rajankumarsaw/pdf-image-tools.git work
cd work
node scripts/fetch-model.js          # -> api/isnet.onnx, 178648008 bytes
npx --yes vercel@latest link --yes --project vercel --token "$VERCEL_TOKEN"
npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN"
```

`vercel link` writes `.vercel/project.json` (project id `prj_eRHe6kaPr3bmft7heAs1Xhu18RUw`, team id `team_9FFulWRR5l5PhJtM8QhSDia5`). It is gitignored; run it once per fresh clone.

A deploy from a fresh clone was tested on 21 Dec 2026 and produced exactly two functions:
`api/remove-bg-isnet` 382.4 MB and `api/visits` 400 KB.

## 3. Deploying from an existing folder

```bash
cd work
git pull
node scripts/fetch-model.js          # no-op when the model is already there
npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN"
```

Check the result:

```bash
npx --yes vercel@latest inspect <deployment-url> --token "$VERCEL_TOKEN" | sed -n '/Builds/,/^$/p'
```

Expect two functions only. If `api/lib` or `api/remove-bg` show up again, a helper file was added under `api/` (every `.js` in `api/` becomes a function) or the u2net endpoint came back. Shared code lives in `lib/core.js` on purpose.

## 4. Vercel auth

The CLI needs a token: `--token "$VERCEL_TOKEN"`. It is a personal Vercel token for the `rajankumarsaw` account, created at vercel.com/account/tokens. Ask the owner's Instinct for it (it belongs in the vault, not in this repo and not in chat). Keep it in an env var or a file outside the repo; never commit it.

## 5. Storage: why this matters (read before adding files to `api/`)

The free plan includes 10 GB of Function Storage, and **every retained deployment keeps its own copy of its function bundles**. On 20 Dec 2026 the account hit 100% because each deployment weighed 978 MB:

| function | size | why |
| --- | --- | --- |
| `api/lib` | 214 MB | a helper file sitting in `api/`, so Vercel built it as its own function (onnxruntime, no routes needed) |
| `api/remove-bg` | 382 MB | u2net model + onnxruntime |
| `api/remove-bg-isnet` | 382 MB | isnet model + onnxruntime |
| `api/visits` | 0.4 MB | blob counter |

Fix that is now in the repo: shared code moved to `lib/core.js`, the u2net endpoint and its model removed, so one deployment is ~382 MB. The browser still has its own fallback model (imgly), so if the server call fails the tool keeps working.

Keep at most **two** deployments: the live one and one backup.

```bash
TEAM=team_9FFulWRR5l5PhJtM8QhSDia5
PROJ=prj_eRHe6kaPr3bmft7heAs1Xhu18RUw
# list, newest first
curl -s -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v6/deployments?teamId=$TEAM&projectId=$PROJ&limit=50" \
  | jq -r '.deployments[] | "\(.uid) \(.target // "-") \(.url)"'
# delete one (never the deployment that holds the vercel-two-mu alias)
curl -s -X DELETE -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v13/deployments/<uid>?teamId=$TEAM"
```

Which deployment holds the alias:

```bash
curl -s -H "Authorization: Bearer $VERCEL_TOKEN" \
  "https://api.vercel.com/v4/aliases?teamId=$TEAM&limit=20" | jq -r '.aliases[] | "\(.alias) -> \(.deploymentId)"'
```

`vercel-two-mu.vercel.app` and `vercel-rajankumarsaw.vercel.app` must both point at the newest production deployment.

## 6. Live checks after a deploy

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://vercel-two-mu.vercel.app/
curl -s -H "Authorization: Bearer $VERCEL_TOKEN" https://vercel-two-mu.vercel.app/api/visits
```

Background removal, end to end:

```bash
# any small jpeg, base64 encoded
B64=$(base64 -w0 photo.jpg)
curl -s -X POST -H "content-type: application/json" -d "{\"jpeg\":\"$B64\"}" \
  https://vercel-two-mu.vercel.app/api/remove-bg-isnet \
  -o /tmp/mask.json -w "http=%{http_code} time=%{time_total}s\n"
# expect http=200 and a JSON body with "alpha" (base64 of 1024*1024 bytes)
```

In the UI: Home → Image edit → Choose File → Remove background. Status should read
"Background removed on the server (N s). Now pick a new background."
If it says "Server not reachable, using this device..." the function failed; check
`vercel logs <deployment-url>` and that `api/isnet.onnx` was present at deploy time.

Preview deployments are behind Vercel's deployment protection on the Hobby plan, so a
preview URL cannot be opened without logging in. Verify on production.

## 7. Other commands

```bash
npx --yes vercel@latest logs <deployment-url> --token "$VERCEL_TOKEN"   # runtime errors
npx --yes vercel@latest ls --token "$VERCEL_TOKEN"                       # recent deployments
```

Netlify is not usable right now: free credits are exhausted until 4 Jan 2027. `netlify.toml` and
`netlify/functions/` are leftovers from that setup.
