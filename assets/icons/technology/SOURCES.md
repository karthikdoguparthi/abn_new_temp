# Technology navigation icons

Icons shown beside each item in the **Technology** navigation dropdown (desktop mega menu and mobile drawer). They are mapped to pages in `js/app.js` (`menuIcons`).

## Source and licence

All nine icons come from **Lucide** v1.84.0 (`lucide-static` on npm, https://lucide.dev), an open-source icon set released under the **ISC License** (full text in `LICENSE-lucide.txt`). The ISC License permits use, copying, modification and distribution for any purpose, including commercial use, provided the copyright and permission notice are retained. Each SVG keeps a comment naming its Lucide source icon and licence.

Each icon is a hand-drawn vector made by the Lucide contributors. None is AI-generated, and none is a third-party product logo.

Only the presentation was changed to match the site's existing navigation icons: stroke colour `#f35009` (brand orange) and stroke width `1.7` instead of Lucide's defaults of `currentColor` and `2`. The geometry is unchanged.

| File | Dropdown item | Lucide icon | Why |
| --- | --- | --- | --- |
| `d365-sales-customer-service.svg` | Dynamics 365 Sales & Customer Service | `handshake` | Customer relationships, sales and service |
| `d365-finance-operations.svg` | Dynamics 365 Finance & Operations | `calculator` | Finance and accounting operations |
| `copilot-studio-ai.svg` | Copilot Studio & AI Applications | `bot-message-square` | Conversational AI assistants and agents |
| `microsoft-fabric.svg` | Microsoft Fabric | `layers` | Unified, layered data and analytics platform |
| `microsoft-purview.svg` | Microsoft Purview | `shield-check` | Data governance, protection and compliance |
| `knowledge-search.svg` | Enterprise Knowledge & Search | `book-search` | Searching an organisation's knowledge |
| `aws-bedrock.svg` | AWS & Amazon Bedrock | `cloud-cog` | Cloud platform services |
| `google-cloud-vertex.svg` | Google Cloud & Vertex AI | `brain-circuit` | Machine learning and AI models |
| `mobile-web.svg` | Mobile & Web Engineering | `monitor-smartphone` | Web and mobile applications |

## Why official product icons are not used here

The brief asked for official Microsoft, AWS and Google Cloud product icons only where their brand guidelines permit. As checked on 30 November 2026, they do not clearly permit use in a website's navigation:

- **Microsoft** (https://learn.microsoft.com/en-us/dynamics365/get-started/icons): icons may be used "in architectural diagrams, training materials, or documentation"; "Don't use Microsoft product icons to represent your product or service."
- **AWS** (https://aws.amazon.com/architecture/icons/, https://aws.amazon.com/trademark-guidelines/): architecture icons are offered for "architecture diagrams" and materials such as whitepapers and presentations. Other uses of AWS marks require AWS's prior written permission.
- **Google Cloud** (https://cloud.google.com/icons): the terms could not be confirmed.

Neutral open-source icons were therefore chosen. The earlier logo files in `assets/brands/` are no longer referenced by the dropdown but were left in place; `aws.svg` is still used by `css/platform-showcase.css`.
