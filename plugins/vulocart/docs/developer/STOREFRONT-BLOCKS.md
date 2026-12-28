# Storefront Blocks

What a shopper sees. There are two sets of blocks.

| Set | Folder | Rendered | Blocks |
|---|---|---|---|
| Server-rendered | `src/blocks/` (a `block.json` only), scripts and styles in `public/` | PHP, by `Storefront\Storefront` and `Storefront\Discovery` | 29 product, cart and cart-link blocks |
| React | `src/blocks/` | JavaScript, discovered by `Block.php` | `vulocart/checkout`, `vulocart/account`, `vulocart/order-tracking` |

## Server-rendered blocks

`Storefront\Storefront` registers every folder listed in `Storefront::BLOCKS` (and `Discovery` those in `Discovery::BLOCKS`) with `register_block_type()` and a render callback. Each is a `src/blocks/{name}/` folder holding only a `block.json`, which the build copies to `assets/js/block/{name}/`; `Block.php` leaves these out. Their block.json files name the handles `FrontendScripts::register_storefront_scripts()` registers: `public/js/{launch,view,cart,editor}.js` and `public/styles/storefront.scss`, minified into `assets/js/public/` and `assets/styles/public/`, so a change to them needs a build.

- They work in any block theme and are styled from the active theme's design tokens (`public/styles/storefront.scss`). Through the Shop pattern and the page content they also work in classic themes. See [Theme integration](#theme-integration).
- The shopper's choices live in the URL: `vc_q` (search), `vc_cat` (category), `vc_sort`, `vc_page`. Every state is linkable and needs no JavaScript. `public/js/view.js` only auto-submits the filters and powers the add-to-cart button.
- A product's page is the same shop page with `?product=<id>` (or a pretty URL, see below). While it shows a product, the page's own heading is hidden (`hide_title_on_product`) because the product prints its title.
- `Storefront\ProductView::make()` turns a `Product` into the flat array every block prints, so price, sale state, stock and the call-to-action label are decided in one place. `make_detail()` adds the gallery, description, specifications, FAQs and all the prices the shopper can choose. Money is formatted by `ProductView::money()`, following Settings → General's currency position and separators (`price_format()`); the browser's `formatMoney()` (`src/blocks/shared/money.ts`) reads the same format. Prices pass through `ProductView::shown_price()`, which adds or takes out tax as Settings → Tax → Display → **Prices in the shop** asks, and `suffix` carries the price suffix.
- Sort choices (`Storefront::sort_options()`): Newest, Price low to high, Price high to low, Name A to Z.

### Collection blocks

| Block | Purpose |
|---|---|
| `vulocart/product-collection` | Queries the catalog and lays products out as a grid or list. Attributes: `perPage`, `columns`, `layout`, `orderBy`, `category` |
| `vulocart/product-filters` | Result count, search, category and sort. Attributes: `showSearch`, `showCategories`, `showSort` |
| `vulocart/product-template` | Repeats the blocks inside it once per product |
| `vulocart/product-image` | The photo, linking to the product, with sale and sold-out badges |
| `vulocart/product-title` | The name, optionally as a link |
| `vulocart/product-price` | The price, with the original struck through on sale |
| `vulocart/product-summary` | The short description |
| `vulocart/product-add-to-cart` | Adds to the cart in one tap, or opens the product when a choice is needed (types in `ProductView::QUICK_ADD_TYPES`) |
| `vulocart/product-pagination` | Page links |
| `vulocart/product-no-results` | Shown when nothing matches |

### Product page blocks

| Block | Purpose |
|---|---|
| `vulocart/product-details` | The single-product page; arrange the blocks inside it |
| `vulocart/product-breadcrumbs` | Home › Shop › Product |
| `vulocart/product-gallery` | Large image with thumbnails |
| `vulocart/product-purchase` | Price options, quantity, buy button and stock |
| `vulocart/product-stock` | Savings and availability |
| `vulocart/product-trust` | Shipping, returns and secure-checkout notes |
| `vulocart/product-facts` | SKU, brand, collection and type |
| `vulocart/product-content` | The long description |
| `vulocart/product-specs` | Details, specifications or shipping and returns as a card |
| `vulocart/product-faqs` | Questions and answers |
| `vulocart/product-rating` | Average stars and review count (card or product page); empty until a review is approved |
| `vulocart/product-reviews` | Rating breakdown, latest approved reviews and the review form. Needs the Product Reviews module; the form posts to `POST /reviews` (honeypot field `website`, five reviews an hour per address) and a new review stays `pending` until approved |
| `vulocart/product-related` | Other products: the ones picked on the product screen, then the same category, then (option) the newest. Attributes `heading`, `count`, `columns`, `fallback` |
| `vulocart/product-recently-viewed` | The products this browser looked at last (kept in `localStorage`), filled in by `public/js/view.js` through `GET /storefront/cards`. Hidden until there is something to show |
| `vulocart/product-share` | X, Facebook, WhatsApp and email links, copy-link and the device share sheet; no third-party script |
| `vulocart/product-compare` | Table of the products ticked with "Compare" (up to four, in `localStorage`), from `GET /storefront/compare`. The tick and the floating Compare link appear only once a page holds this block |
| `vulocart/product-extras` | Sections added by extensions, such as the Digital Product Passport. Filled through the `vulocart_storefront_product_sections` filter |

### Cart blocks

| Block | Purpose |
|---|---|
| `vulocart/cart` | The cart: items, quantities, summary and checkout button |
| `vulocart/cart-link` | A bag icon with the item count, for a header or navigation |

### Patterns and templates

`Storefront` registers a pattern category "VuloCart" and three patterns: **Shop page**, **Cart page**, **Checkout page**. When WordPress supports `register_block_template()` it also registers the templates `vulocart//page-shop`, `vulocart//page-cart`, `vulocart//page-checkout` and `vulocart//page-my-account` (theme header and footer around the block layouts). `Storefront::shop_markup()`, `cart_markup()` and `checkout_markup()` produce the block markup shared by the patterns and the templates.

## Theme integration

The storefront's design is the active theme's; switching themes restyles it with no setting. Done for the shop, category (the shop with `vc_cat`), product, cart, checkout and account pages.

**Design tokens.** `public/styles/storefront.scss` opens with `--vc-*` custom properties on `.vulocart-collection` and `.vulocart-product-details`. Each resolves from the theme (`--wp--preset--*`, `--wp--style--global--*`, `--wp--custom--*`) with a neutral fallback: text sizes, weights, line heights, accent / ink / surface colours, content and wide width, and the status colours. The rest of the stylesheet uses only these tokens, so it carries layout: grid, gaps, container queries.

- Body text and controls use the theme's size at that spot (`--vc-text-base: 1em`); smaller and larger steps are its font-size presets.
- The product title (`h1`) and section headings take the theme's heading styles. The card title keeps a card-sized scale, because a theme's `h3` is too large for a grid.
- Status colours (`--vc-sale`, `--vc-success`, `--vc-error`, `--vc-warning`) use a palette colour the theme names `sale`, `success`, `error` or `warning`, and otherwise a neutral that keeps AA contrast against light text. Core's default `vivid-*` colours are deliberately skipped: every theme inherits them, and `vivid-green-cyan` is too light for white text.

**Buttons and inputs.** Their look sits in `:where(…)` rules of zero specificity, so any rule a theme writes wins, and their layout (width, height, flex) sits in ordinary rules. A theme that declares its own `styles.elements.button` (most block themes; Twenty Twenty-Five does, Astra does not, even though it ships a theme.json) gets its whole button design from WordPress's global styles (`.wp-element-button`), so the defaults step aside entirely there - `Storefront::theme_styles_buttons()` adds `vulocart-theme-buttons` to the body, checking the theme's own JSON (`get_theme_data( [], [ 'with_supports' => false ] )`), unmerged with core's, so a theme that merely ships a theme.json without a button style still gets the defaults. Inputs have no theme.json element, so the neutral field (theme font, theme colours) applies wherever the theme does not style inputs itself.

The cart, checkout-empty state and checkout-engine's step buttons are built in JS, not PHP, so they cannot go through the Astra compat file's class swap (below). Two things cover them instead:

- `applyThemeTokens()` (`src/blocks/checkout-engine/themeTokens.ts`, ported into `public/js/cart.js` for the cart) reads the real computed style of a bare, classless `<button>` - not one carrying `.wp-element-button` - and writes its background/text colour onto `--vc-accent` / `--vc-on-accent`. A classless probe reflects what the theme actually renders for an unstyled button (Astra's own blue, for instance); probing a `.wp-element-button`-classed element instead would read core's own `:root :where(.wp-element-button)` default on a theme like Astra, because that core rule and a plugin fallback rule matching the same class are both zero-specificity, and the tie is broken by source order - not by which theme the class "belongs to" - so core can win it regardless.
- For the same reason, the CSS fallback that paints these buttons never targets `.wp-element-button` itself: it targets a dedicated plugin class instead (`.vulocart-cart__button`, `.vulocart-checkout-empty__button`, `.is-primary` scoped under `.vulocart-checkout-step-actions`, `.vulocart-account-primary`), gated by `body:not(.vulocart-theme-buttons)` and given real (non-`:where()`) specificity, so it reliably beats core's zero-specificity default without risking an override of a theme's own real button rule (which only applies when the theme-detection gate says the theme has none).

**Spacing.** A theme's content styles (`.entry-content p`, `.entry-content ul`) outrank a single class, so the margins and padding of the storefront's lists and stacks are pinned at two-class strength near the top of the stylesheet.

**Classic themes.** The blocks render inside the theme's own page template through the page content; there is no `template_include` takeover.

- Without a block layout to inherit, the shop and product page get `.vulocart-classic` (`Storefront::classic_class()`), which caps them at the theme's wide width.
- On a product page the theme's page title is blanked (`hide_classic_title_on_product`, main loop only), and `body.vulocart-product-view` hides the empty heading that leaves.

**Template overrides.** The markup lives in `templates/`, rendered by `Storefront\Template::render( $name, $vars )`, which looks in the child theme, then the parent theme, then the plugin. To change one, copy it to `{theme}/vulocart/{name}`. Each file's header lists its variables, and which `data-*` attributes and field names the scripts need.

| Page | Templates |
|---|---|
| Shop and category | `shop/filters.php`, `shop/product-card.php`, `shop/pagination.php`, `shop/no-results.php` |
| Product | `product/breadcrumbs.php`, `product/gallery.php`, `product/purchase.php`, `product/stock.php`, `product/trust.php`, `product/facts.php`, `product/section.php`, `product/spec-table.php`, `product/faqs.php`, `product/reviews.php`, `product/image.php`, `product/title.php`, `product/price.php`, `product/summary.php`, `product/add-to-cart.php`, `product/rating.php`, `product/related.php`, `product/not-found.php` |

`product/image.php`, `product/title.php`, `product/price.php`, `product/summary.php`, `product/add-to-cart.php` and `product/rating.php` are each a single card field, so overriding one changes every card that field appears on - the product page, the shop grid, related products, recently viewed and compare, since all of them render the same `vulocart/product-*` blocks (`Discovery::cards_html()` builds a card from the same five blocks).

`Storefront::stars( $rating )` is public so an overridden template can draw the rating stars.

**Theme compatibility files.** `Storefront\ThemeCompat` loads `templates/compat/{theme}.php` (hooks) and `templates/compat/{theme}.css` (added inline after the storefront stylesheet) only while that theme, or a child of it, is active. A child theme's own file wins over its parent's.

- `astra.css` points the accent, ink and surface tokens at Astra's `--ast-global-color-*` for the shop, product and cart wrappers.
- `astra.php` turns off Astra's page title on product pages. It also swaps `wp-element-button` for Astra's `ast-button` on server-rendered VuloCart blocks, because core's `:root :where(.wp-element-button)` default would otherwise beat Astra's `button` rule and the buttons would not take Astra's Customizer colours.

## Product permalinks

`Storefront\Permalinks` decides where a product's page lives, chosen under Settings → Permalinks (the option `vulocart_permalinks`):

| Structure | Example |
|---|---|
| `shop` (default) | `/shop/blue-bottle/` on the shop page |
| `base` | `/product/blue-bottle/` with a base of your choice |
| `plain` | `?product=12` |

The plain form keeps working whichever is chosen and redirects to the pretty address (`redirect_plain_links`). Changing the structure schedules a rewrite rules flush.

## React blocks

`Block.php` globs `assets/js/block/*/block.json`, so a new `src/blocks/{name}/` folder is picked up after a build with no PHP change.

- **`vulocart/checkout`** (`customize`, `layout`, `steps`, `fields`): the checkout. The block can override the site's layout, steps and optional fields for its page. See [CHECKOUT-ENGINE](CHECKOUT-ENGINE.md).
- **`vulocart/account`**: the customer account, or one order for a guest following the link in an email. A guest also gets **Create an account** while `canSignUp` is on (`POST /customer/register`, `classes/Customer/Registration.php`): the shopper is emailed a link to set a password and is never signed in by the form. An unpaid order shows a payment form (see [PAYMENT-FRAMEWORK](PAYMENT-FRAMEWORK.md#paying-an-existing-order)). Modules add tabs with `vulocart_account_tabs`. What is open is in the address (`?tab=…`, `?vc_order=…`), so Back and bookmarks work. `parts.tsx` holds what the page looks like, without axios or `vulocartFrontendData`, so the editor previews use the same pieces. In a block theme, a page with the slug `my-account` gets the `page-my-account` template: the page's own content at the theme's wide width. Below 50rem of width the menu becomes a row that scrolls sideways.
- **`vulocart/order-tracking`**: a guest enters the order number and access token (`GET /orders/track`) and sees the order. It is built from the account block's pieces (`GuestCards` in `account/parts.tsx`, `OrderDetail` in `account/Orders.tsx`) and its stylesheet `vulocart-account`, so change how an order looks there; it can be paid here too.

`Block::enqueue_frontend_config()` adds `vulocartFrontendData` to every frontend page, as an inline script on the `vulocart-frontend-data` handle in the head: the REST root and namespace (`apiUrl`, `restUrl`), the checkout settings (`checkoutMode`, `checkoutDelivery`, `checkoutSteps`, `checkoutFields`, `checkoutExtras`, guest checkout, phone and terms requirements), the signed-in user, the listing template and columns, and the page URLs `checkoutPageUrl`, `cartPageUrl`, `productsPageUrl` and `shopPageUrl` (found by looking for the first published page that contains the block; cached in a transient that is cleared on every `save_post`). The action `vulocart_frontend_config_printed` fires on `wp_head` so Pro can enqueue its own storefront script.

### Previews in the block editor

The React blocks and `vulocart/cart` draw a preview with sample products inside `<Disabled>`, in the page's own markup and styles. `Preview.tsx` in the block's folder draws it; order tracking uses the page's own form (`TrackingPreview` in `TrackingForm.tsx`), and the cart is in `public/js/editor.js`.

- `Block::enqueue_editor_config()` adds `window.vulocartEditorData` (type `EditorData` in `src/blocks/shared/editorData.ts`): the currency, the checkout settings, and the checkout steps, payment methods and account tabs, asked from our own REST routes with `rest_do_request()`. `vulocartFrontendData` does not exist in the editor.
- `block.json` names the page's stylesheet as `editorStyle` (`vulocart-checkout-engine`, `vulocart-account`). `Block::register_block_styles()` registers those handles on `init`.
- **A preview must not import `axios`** or anything that reads `vulocartFrontendData` while loading: the editor script does not get `vendors.js`, so the block would not register and WordPress would call it unsupported.

All view scripts depend on the shared `vendors.js` chunk (`enqueue_shared_vendors_chunk()`), otherwise a block that imports `axios` silently fails to mount.

## Related

- [CATALOG](CATALOG.md) - the data these blocks show
- [CHECKOUT-ENGINE](CHECKOUT-ENGINE.md)
- [User guide: storefront](../user/CHECKOUT.md)

Product pages saved before the reviews and related blocks existed still get both at the end of the details. Place the block yourself to move it, or return `false` from `vulocart_auto_product_reviews` / `vulocart_auto_related_products` to drop the automatic one.

The share links go under the buy button, and recently viewed after the related products, on product pages that do not place those blocks; the filters `vulocart_auto_product_share` and `vulocart_auto_recently_viewed` turn each off. `vulocart_product_page_sections` lets another plugin add sections under the details (vulocart-pro's Upsells and Stock Alerts modules use it). The class is `Storefront\Discovery`; its public `views_for()` and `cards_html()` give an extension the shop's own cards.
