const createWebpackConfig = require(
	'../../tools/webpack/create-config'
);
const { vendorPackagePattern } = require(
	'../../tools/webpack/vendor-package'
);

// tinymce (for tinymceScriptSrc) and world-atlas (for world_atlas_url) - see
// FrontendScripts.php and vendor-package.js. Both used to load from a CDN at runtime.
module.exports = createWebpackConfig( __dirname, {
	vendorPatterns: [
		vendorPackagePattern( __dirname, 'tinymce' ),
		vendorPackagePattern( __dirname, 'world-atlas', {
			file: 'countries-110m.json',
		} ),
	],
} );
