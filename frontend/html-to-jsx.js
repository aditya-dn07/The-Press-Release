import fs from 'node:fs';

const htmlPath = '/Users/apple/Downloads/Jan-2026/PR Template/index.html';
let html = fs.readFileSync(htmlPath, 'utf8');

// Extract the content between <body> and </body> (excluding scripts if any, but let's just grab the tags we need)
const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/);
if (!bodyMatch) {
  console.error("Could not find body tag");
  process.exit(1);
}

let content = bodyMatch[1];

// Convert class to className
content = content.replace(/class="/g, 'className="');
content = content.replace(/for="/g, 'htmlFor="');

// Fix inline styles
content = content.replace(/style="([^"]+)"/g, (match, styleString) => {
  const styles = {};
  styleString.split(';').forEach(style => {
    if (!style.trim()) return;
    const parts = style.split(':');
    if (parts.length >= 2) {
      let key = parts[0].trim();
      let value = parts.slice(1).join(':').trim();
      
      // Convert key to camelCase
      key = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
      styles[key] = value;
    }
  });
  return `style={${JSON.stringify(styles)}}`;
});

// Fix image paths
content = content.replace(/src="assets\//g, 'src="/assets/');

// Self-close tags
const selfClosingTags = ['img', 'input', 'br', 'hr', 'link', 'meta'];
selfClosingTags.forEach(tag => {
  const regex = new RegExp(`<${tag}([^>]*?)(?<!/)>`, 'g');
  content = content.replace(regex, `<${tag}$1 />`);
});

// Also make sure img tags that were already self-closed don't get double self-closed.
// The previous step might be slightly imperfect for already closed tags like <img ... />, so let's fix it.
content = content.replace(/\/\s*\/\s*>/g, '/>');

// Finally, build the page.tsx content
const tsxContent = `import Link from "next/link";
import Image from "next/image";

export default function Home() {
  return (
    <>
      ${content}
    </>
  );
}
`;

fs.writeFileSync('./src/app/page.tsx', tsxContent);
console.log("Converted successfully.");
