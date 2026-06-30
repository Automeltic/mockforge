#!/usr/bin/env node

require('reflect-metadata');
require('dotenv').config();

const { CLI } = require('../dist/index');

async function main() {
  const cli = new CLI();
  await cli.run(process.argv);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
