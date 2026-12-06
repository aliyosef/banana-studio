// Standalone image+text (reference-editing) test — tells an app problem apart
// from a model problem. Pass a model id as the 5th argument to try another one.
// Usage: node scripts/test-gemini-ref.mjs YOUR_KEY "path/to/image" "edit prompt"
import { readFile, writeFile } from 'node:fs/promises';

const key = process.argv[2];
const imgPath = process.argv[3];
const prompt = process.argv[4] ?? 'Add a bright clean studio background to this image, keep the subject.';
const model = process.argv[5] ?? 'gemini-nano-banana-2.1';
const base = 'https://generativelanguage.googleapis.com/v1beta';

if (!key || !imgPath) { console.error('Usage: node scripts/test-gemini-ref.mjs KEY IMAGE_PATH [prompt]'); process.exit(1); }

const buf = await readFile(imgPath);
const b64 = buf.toString('base64');
const ext = imgPath.split('.').pop().toLowerCase();
const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';
console.log(`image: ${imgPath} (${(buf.length/1024).toFixed(0)}KB, ${mime}), prompt: "${prompt}"`);

const body = {
  contents: [{ parts: [{ inlineData: { mimeType: mime, data: b64 } }, { text: prompt }] }],
  generationConfig: { responseModalities: ['IMAGE'] },
};

const res = await fetch(`${base}/models/${model}:generateContent`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
  body: JSON.stringify(body),
});
const text = await res.text();
console.log(`HTTP ${res.status}`);
let json = {};
try {
  json = JSON.parse(text);
} catch {
  json = {}; // Not JSON — the raw body is printed below.
}
const part = (json.candidates ?? []).flatMap((c) => c.content?.parts ?? []).find((p) => p.inlineData?.data);
if (part) {
  await writeFile('gemini-ref-out.png', Buffer.from(part.inlineData.data, 'base64'));
  console.log('✅ SUCCESS — wrote gemini-ref-out.png');
} else {
  const c = json.candidates?.[0];
  console.log('❌ no image. finishReason:', c?.finishReason, '| finishMessage:', c?.finishMessage);
  console.log('promptFeedback:', JSON.stringify(json.promptFeedback ?? null));
}
