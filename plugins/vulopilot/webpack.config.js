const createWebpackConfig = require(
	'../../tools/webpack/create-config'
);

// `@react-pdf/renderer` (~2.4 MiB) is only needed by zyra's `PickerInput`
// (a template picker with PDF preview), which nothing in src/ or
// modules/ imports or declares a `type: 'picker'` field for (confirmed
// by grep). After any zyra upgrade touching PickerInput, re-grep
// (PickerInput/templateSelector/showPdfButton/`type: 'picker'`).
module.exports = createWebpackConfig( __dirname, {
	reactPdfRenderer: false,
} );
