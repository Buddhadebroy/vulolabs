const path = require( 'path' );

/**
 * Builds a CopyWebpackPlugin pattern that vendors an npm package's files
 * from node_modules into this plugin's own assets/ output, for any
 * third-party component that defaults to loading its own script/style from
 * a CDN at runtime (TinyMCE from Tiny Cloud, for example) instead of being
 * served as a static asset. The WordPress.org Plugin Review team rejects a
 * plugin that calls a file from another host at runtime ("calling files
 * remotely") unless it is a genuine remote service (reCAPTCHA, Google
 * Maps) - a static script/stylesheet/font has to ship with the plugin
 * instead, which is what this is for.
 *
 * Generated fresh on every build, like every other file under assets/ -
 * never committed.
 *
 * @param {string} rootDir      The plugin's root directory (webpack.config.js's __dirname).
 * @param {string} packageName  The npm package to vendor, e.g. 'tinymce'.
 * @param {Object} [options]
 * @param {string} [options.to]      Destination under assets/, relative to rootDir.
 *                                   Defaults to `assets/js/vendor/<packageName>`, or, with
 *                                   `options.file`, to that same directory plus the file's
 *                                   own name.
 * @param {string} [options.file]    Vendor only this one file from inside the package
 *                                   (relative to the package root), instead of the whole
 *                                   package - for a package that ships one data/asset file
 *                                   a component needs (e.g. world-atlas's
 *                                   `countries-110m.json`) alongside much more that isn't used.
 * @param {string[]} [options.ignore]  Extra glob patterns to exclude, on top of the
 *                                     package metadata files already excluded by default.
 *                                     Ignored when `options.file` is set.
 * @return {Object} A copy-webpack-plugin pattern, ready to push into a plugin's own
 *                   `config.plugins` CopyWebpackPlugin instance.
 */
function vendorPackagePattern( rootDir, packageName, options = {} ) {
	if ( options.file ) {
		const to =
			options.to ||
			path.join(
				'assets/js/vendor',
				packageName,
				options.file
			);

		return {
			from: path.resolve(
				rootDir,
				'node_modules',
				packageName,
				options.file
			),

			to: path.resolve( rootDir, to ),
		};
	}

	const to =
		options.to ||
		path.join( 'assets/js/vendor', packageName );

	return {
		from: path.resolve( rootDir, 'node_modules', packageName ),

		to: path.resolve( rootDir, to ),

		globOptions: {
			ignore: [
				'**/*.md',
				'**/license.txt',
				'**/notices.txt',
				'**/package.json',
				'**/bower.json',
				'**/composer.json',
				...( options.ignore || [] ),
			],
		},
	};
}

module.exports = { vendorPackagePattern };
