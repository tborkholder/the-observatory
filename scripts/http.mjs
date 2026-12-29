export const security = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
};

export const types = {
  html: 'text/html', css: 'text/css', svg: 'image/svg+xml', xml: 'application/xml',
  mjs: 'text/javascript', json: 'application/json', txt: 'text/plain',
  pdf: 'application/pdf', png: 'image/png'
};
