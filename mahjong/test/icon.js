const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 192, height: 192 } });
  await p.setContent('<body style="margin:0"><svg width="192" height="192" viewBox="0 0 192 192"><rect width="192" height="192" rx="38" fill="#14503c"/><rect x="52" y="30" width="96" height="128" rx="14" fill="#c9a227"/><rect x="44" y="22" width="96" height="128" rx="14" fill="#fbf6e6"/><circle cx="92" cy="86" r="34" fill="#b32020"/><circle cx="92" cy="86" r="21" fill="#fbf6e6"/><circle cx="92" cy="86" r="10" fill="#14639c"/></svg></body>');
  await p.screenshot({ path: __dirname + '/../app/res/drawable/icon.png', omitBackground: true });
  await b.close();
})();
