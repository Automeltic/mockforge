#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('MockForge v1.0.0 installed successfully!');
console.log('');
console.log('Get started:');
console.log('  mockforge init           # Create a starter schema');
console.log('  mockforge generate -h    # See generate options');
console.log('  mockforge validate -h    # See validate options');
console.log('');

const binPath = path.join(__dirname, '../bin/mockforge.js');
if (!fs.existsSync(binPath)) {
  console.log('Note: Run "npm run build" to build the project.');
}
