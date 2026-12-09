const CopyWebpackPlugin = require( 'copy-webpack-plugin' );
const createWebpackConfig = require(
	'../../tools/webpack/create-config'
);
const { vendorPackagePattern } = require(
	'../../tools/webpack/vendor-package'
);

const config = createWebpackConfig(
	__dirname
);

/**
 * Vendors the `tinymce` npm package into `assets/js/vendor/tinymce`, so
 * `tinymceScriptSrc` (passed to zyra's TextAreaInput via the
 * `tinymce_api_section` setting's sibling localizer key, see
 * FrontendScripts.php) can point at a copy this plugin ships, instead of
 * `@tinymce/tinymce-react` defaulting to Tiny Cloud's CDN - see
 * vendor-package.js for why.
 */
config.plugins.push(
	new CopyWebpackPlugin( {
		patterns: [
			vendorPackagePattern( __dirname, 'tinymce' ),

			// The dashboard's visitor map (src/dashboard/visitorsMap.tsx)
			// fetched this from jsDelivr's CDN at runtime; it now reads
			// `world_atlas_url` (see FrontendScripts.php) instead.
			vendorPackagePattern( __dirname, 'world-atlas', {
				file: 'countries-110m.json',
			} ),
		],
	} )
);

module.exports = config;
