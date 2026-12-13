# qarenly worker

Live price search for the qarenly site: the page calls the worker with `?q=<product>`, the worker reads the
three stores through the data provider, filters accessories, groups offers by version and returns JSON.

Deploy (needs the Cloudflare login on titotarek909050@gmail.com, which currently requires a device check on Ahmed's phone):

1. dash.cloudflare.com -> Workers & Pages -> Create -> Worker, name `qarenly`.
2. Paste `worker.js` in the editor, Deploy.
3. Settings -> Variables: add secret `APISH_KEY` = the provider key. (KV optional; without it there is no cache.)
4. Copy the URL `https://qarenly.<subdomain>.workers.dev`.
5. Put that URL in `assets/config.js` on the site (`window.QARENLY_API`), rebuild, commit.

Fallback if the worker is down: the site keeps the "اطلب بحث" path, which writes to data/requests.json and the
15-minute queue workflow answers it.
