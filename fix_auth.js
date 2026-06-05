const fs = require('fs');
const path = require('path');
const dir = 'tests/apitests';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.spec.ts'));

files.forEach(f => {
  const fp = path.join(dir, f);
  let content = fs.readFileSync(fp, 'utf8');
  // Replace the empty Bearer we accidentally created
  content = content.replace(/`Bearer `/g, '`Bearer ${process.env.TEST_AUTH_TOKEN}`');
  // Just in case there are any original AUTH_TOKEN left
  content = content.replace(/`Bearer AUTH_TOKEN`/g, '`Bearer ${process.env.TEST_AUTH_TOKEN}`');
  content = content.replace(/Bearer invalid_token_123/g, 'Bearer invalid_token_123'); // Leave this alone, it's for invalid token testing
  fs.writeFileSync(fp, content);
});
console.log("Done");
