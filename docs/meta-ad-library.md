# Meta Ad Library

Studio → **Ad references** and Workspace → **Ads** search active ads by sector, keyword or brand, and country. Language follows the chosen country by default (for example, France → French), and can be changed to a specific language or any language. Other inspiration filters include creative format, Meta platform, delivery date range, and exact phrase matching. Ads without a downloadable image have a **View ad on Meta** action; image import is available only when the provider supplies an image URL.

Set `META_ACCESS_TOKEN` in the backend environment and restart the backend. The existing spelling `META_ACCEESS_TOKEN` is also accepted. Never configure this as a public frontend variable. The token is sent only to `graph.facebook.com` in the Authorization header. API snapshot URLs and pagination URLs are not returned to the browser because they can contain credentials.

The official API is preferred when a Meta token is configured. Without one, the existing `SCRAPECREATORS_API_KEY` integration remains available for basic image-reference searches; advanced filters require the official Meta API. A configured but expired Meta token produces an explicit service error; it does not silently switch providers.

Meta requires Ad Library API authorization in addition to a valid token. Its coverage includes political and issue ads globally and all ad types delivered in the EU and UK within the last year; a country search is not a guarantee of worldwide commercial coverage. See [Meta's Ad Library API documentation](https://www.facebook.com/ads/library/api/).

The integration uses Graph API `v25.0`, requests active ads, returns public ad permalinks and text, and caches searches for five minutes. It does not extract image or video files from Meta's snapshot pages.
