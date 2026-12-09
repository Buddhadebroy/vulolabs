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

// zyra ships as one bundle, so importing any component pulls in everything it requires.
// `@react-pdf/renderer` (about 2.4 MiB) is only needed by zyra's `PickerInput`, which VuloBackup does
// not use, so it is resolved to an empty module. If a zyra component VuloBackup uses ever starts
// needing it, remove this alias: `false` fails at runtime, not at build.
config.resolve.alias['@react-pdf/renderer$'] = false;

// wordpress.org forbids loading code from other sites. zyra and @tinymce/tinymce-react bundle widgets
// that fetch from Google Maps, Mapbox, reCAPTCHA and TinyMCE Cloud. VuloBackup uses none of them, so
// their host names are replaced at build time (see the loader's docblock).
config.module.rules.unshift( {
	test: /\.(c|m)?js$/,
	include: /[\\/](?:@multivendorx[\\/]zyra|@tinymce[\\/]tinymce-react)[\\/]/,
	enforce: 'pre',
	use: require( 'path' ).resolve(
		__dirname,
		'../../tools/webpack/loaders/disable-remote-hosts.js'
	),
} );

/**
 * Vendors third-party npm packages this plugin needs to ship locally
 * instead of letting them load from a CDN at runtime - see
 * vendor-package.js for why. None yet - uncomment and add a
 * vendorPackagePattern(...) entry per package when one is needed (see
 * multivendorx/webpack.config.js for a real example). CopyWebpackPlugin
 * rejects an empty `patterns` array, so this stays commented out, not an
 * active no-op plugin, until it has something to copy.
 */
// config.plugins.push(
// 	new CopyWebpackPlugin( {
// 		patterns: [
// 			// vendorPackagePattern( __dirname, '<package>' ),
// 		],
// 	} )
// );

module.exports = config;
