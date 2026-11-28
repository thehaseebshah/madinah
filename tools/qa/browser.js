// Prefer Playwright's browser; allow an installed Chromium on other workspaces.
const { existsSync } = require('node:fs');
const { chromium } = require('playwright');
exports.launch = (options = {}) => {
  const executablePath = process.env.CHROMIUM_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  return chromium.launch({ ...options, ...(executablePath ? { executablePath } : { channel: 'chromium' }) });
};
