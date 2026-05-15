const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, 'models');
const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));

files.forEach(file => {
  const filePath = path.join(modelsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  if (content.includes("module.exports = mongoose.model('")) {
    const regex = /module\.exports\s*=\s*mongoose\.model\('([^']+)',\s*([^)]+)\);/g;
    content = content.replace(regex, "module.exports = mongoose.models['$1'] || mongoose.model('$1', $2);");
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
