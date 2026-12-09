=== VuloCart - AI-Native Commerce Engine for WordPress ===
Contributors: vulolabs
Tags: ecommerce, commerce, headless commerce, rest api, cart
Donate link: https://vulolabs.com/donate/?utm_source=wporg&utm_medium=plugindescription&utm_campaign=vulocartwporg
Requires at least: 6.4
Tested up to: 7.2
Requires PHP: 8.0
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

An AI-native, API-first commerce engine - products, cart, checkout, orders and payments, as a headless-ready REST core for WordPress.

== Description ==

VuloCart is a commerce engine built around its own REST API (`vulocart/v1`): products, cart, checkout, orders, shipping, taxes, payments and customers, usable from WordPress admin, a storefront theme, blocks, or any other client. It needs no other VuloLabs product to install, activate, or use.

== Installation ==

1. Install and activate VuloCart.
2. Add products and configure shipping, taxes and a payment method from the VuloCart admin.
3. Add the storefront blocks to a page, or integrate against the REST API directly.

== Frequently Asked Questions ==

= Does VuloCart require WooCommerce? =

No. VuloCart is its own commerce engine with its own database tables and REST API.

= Can I use VuloCart headless? =

Yes. Every feature is available over the `vulocart/v1` REST API, so it can drive a separate frontend or app.

== Source Code ==

The admin app, storefront blocks and SDK under `assets/js/` (`index.js`, `vendors.js`, `storefront.js`, `vulocart-sdk.js`) are compiled with webpack. Their human-readable source - everything under `src/`, plus `webpack.config.js` - is public:

[Source](https://github.com/vulolabs/vulolabs/tree/main/plugins/vulocart) | [Developer docs](https://github.com/vulolabs/vulolabs/tree/main/plugins/vulocart/docs/developer) | [User docs](https://github.com/vulolabs/vulolabs/tree/main/plugins/vulocart/docs/user)

== Changelog ==

= 1.0.0 =
* First release.
