'use strict';
const path = require('node:path');
const { readInventory, verifyInventory } = require('./local-site.cjs');
module.exports = async () => {
  const root = path.join(__dirname, 'site');
  const inventory = readInventory(root, require('./site-digest.json').sha256);
  if (inventory.manifest.publisherCommit !== require('./release-source.json').publisherCommit)
    throw Error('The local site is from another release');
  await verifyInventory(root, inventory);
};
