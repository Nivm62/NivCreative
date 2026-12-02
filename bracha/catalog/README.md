# Bracha product catalog section

- `build_catalog.py` builds the section (native Elementor containers/widgets, scoped CSS/JS in `catalog.css` / `catalog.js`) and inserts it after the guides section of `../template/bracha_template_upgraded.json` -> `catalog_page.json`.
- `upload_assets.py` uploads `assets/` to the WP media library (-> `assets.json`).
- `push_preview.py publish <password>` updates the password-protected preview page (`.preview_id`). `push_preview.py live` copies the build into the live page 3691 **only after owner approval**.
- Backup of the live page before this work: `page3691.pre-catalog.elementor.json` (restore by posting it back as `_elementor_data`).

Build modes
- default: publish-safe. Neutral heading, price shown as "לקבלת מחיר", generic WhatsApp message (no price question).
- `--active`: launch prices, the Golden Launch subtitle and the price-question WhatsApp message. Use ONLY after Bracha confirms the offer and prices are current.
- `--preview`: adds a draft banner (preview page only).

Publish after approval: `python3 build_catalog.py [--active] && python3 push_preview.py live`.
