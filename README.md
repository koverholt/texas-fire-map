# texas-fire-map

Map of large fire incidents in Texas

![Texas Fire Map](https://github.com/koverholt/texas-fire-map/blob/main/images/texas-fire-map.png?raw=true)

Data from https://fsapps.nwcg.gov/afm/

## Deployment

Frontend (`site/`) deploys automatically to Cloudflare Pages (`istexasonfire.com`) on push to `main`.

Backend (`src/`) deploys automatically to Cloud Run via Cloud Build trigger on push to `main`, or manually via:

```
gcloud run deploy texas-fire-map --source src/ --region us-central1 --allow-unauthenticated
```
