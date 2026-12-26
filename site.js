// The website the comics come from. This is the only place its address is written.
const HOST = 'batcave.biz';
const SITE = `https://${HOST}`;

module.exports = {
  HOST,
  SITE,
  // The reader runs at this address, so the site treats its requests like normal browsing.
  READER_PAGE: `${SITE}/robots.txt`,
  // The app was first named after the site. Only used to find history and downloads from that time.
  OLD_DATA_FOLDER: `${HOST.split('.')[0]}-reader`,
};
