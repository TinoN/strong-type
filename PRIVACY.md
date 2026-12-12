# Static site privacy

The [privacy notice](public/privacy.html) describes the release site, not the local diagnostic harness. Practice runs in the tab. The site sends no keystrokes or results and has no accounts, ads or rankings. Reloading clears the active round. Browser storage keeps finished game IDs, best first-try counts, which games counted toward each Skill Key, stars and badges earned before Skill Keys, the next game, Four Elements practice preferences and whether sound is on and at what volume, until cleared or evicted. It stores no typed text, key logs or timings. If journey storage fails, play continues in this tab only.

## Hosting

Cloudflare receives request details, including IP addresses, to deliver and protect the site. Disabled Worker logs do not mean zero provider processing.

- The Free plan lists [31 days of request and security event history](https://developers.cloudflare.com/waf/analytics/security-events/#limits). A single query covers up to 30 days. [Aggregate Worker metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/#metrics-retention) are visible for up to three months. These are not deletion deadlines for network data or backups. See Cloudflare’s [retention policy](https://www.cloudflare.com/privacypolicy/) and [processing terms](https://www.cloudflare.com/cloudflare-customer-dpa/).
- A [security challenge](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/challenge-passage/) can set a clearance cookie. The 30-minute setting allows for clock differences and extra validation time for some requests.
- [Network error reports](https://developers.cloudflare.com/network-error-logging/) can include a page URL and connection details. Cloudflare derives approximate location and drops the reporting IP when processing finishes in that pipeline. [IP Geolocation](https://developers.cloudflare.com/network/ip-geolocation/) can add a country header. Practice needs neither feature.

Keep optional tracking, logs and traces off. Check the served page for unexpected scripts, cookies, requests or storage after hosting changes. Update the notice if these data flows change. Review any future save changes, score uploads or public rankings separately before enabling them.
