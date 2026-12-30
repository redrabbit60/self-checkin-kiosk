const TERMS_BY_SITE = { jp: '/terms/ja.html', kr: '/terms/ko.html' };

export const termsPdfHrefFor = (siteId) => TERMS_BY_SITE[siteId];
