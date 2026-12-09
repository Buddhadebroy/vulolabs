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
