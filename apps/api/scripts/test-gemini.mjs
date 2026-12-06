// Standalone Gemini image test — checks an API key without involving the app.
//
// Use it when generation fails in Banana Studio and you need to know whether the
// problem is your key, your quota, or the app. It prints the exact HTTP status
// and error body Google returned, and on success writes gemini-test.png next to
// wherever you ran it.
//
// Usage (from apps/api):
//   node scripts/test-gemini.mjs YOUR_API_KEY
//   node scripts/test-gemini.mjs YOUR_API_KEY gemini-3-pro-image
//
// Model ids, newest first:
//   gemini-3-pro-image         Nano Banana Pro
//   gemini-nano-banana-2.1     Nano Banana 2.1   (the app's default)
//   gemini-3.1-flash-image     Nano Banana 2
//   gemini-3.1-flash-lite-image  Nano Banana 2 Lite
//   gemini-2.5-flash-image     Nano Banana (legacy)

import { writeFile } from 'node:fs/promises';

const key = process.argv[2] || process.env.NANO_BANANA_API_KEY || process.env.GEMINI_API_KEY;
const model = process.argv[3] || 'gemini-nano-banana-2.1';
const base = 'https://generativelanguage.googleapis.com/v1beta';

if (!key) {
  console.error('❌ No API key. Run: node scripts/test-gemini.mjs YOUR_API_KEY [model]');
  process.exit(1);
}

const url = `${base}/models/${model}:generateContent`;
const prompt = 'A photorealistic red apple on a wooden table, soft daylight';

const bodies = [
  { contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'] } },
  { contents: [{ parts: [{ text: prompt }] }] },
];

console.log(`→ POST ${url}`);
console.log(`→ key: ...${key.slice(-6)}  model: ${model}\n`);

let ok = false;
for (const [i, body] of bodies.entries()) {
  console.log(`Attempt ${i + 1}: body = ${JSON.stringify(body.generationConfig ?? {})}`);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
    });
  } catch (e) {
    console.error(`   network error: ${e.message}`);
    continue;
  }

  const text = await res.text();
  console.log(`   HTTP ${res.status} ${res.statusText}`);

  if (!res.ok) {
    console.log(`   error body: ${text.slice(0, 600)}\n`);
    continue;
  }

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = {};
  }
  const part = (json.candidates ?? [])
    .flatMap((c) => c.content?.parts ?? [])
    .find((p) => p.inlineData?.data);

  if (!part) {
    console.log(`   ⚠️ 200 OK but no image part. Body: ${text.slice(0, 600)}\n`);
    continue;
  }

  await writeFile('gemini-test.png', Buffer.from(part.inlineData.data, 'base64'));
  console.log(`   ✅ SUCCESS — wrote gemini-test.png (${part.inlineData.mimeType})\n`);
  ok = true;
  break;
}

if (!ok) {
  console.log('❌ All attempts failed. Common causes:');
  console.log('   • 400 "API key not valid"        → wrong/disabled key');
  console.log('   • 404 model not found            → try another id from the list at the top');
  console.log('   • 429 quota / billing            → enable billing or wait');
  console.log('   • 403 permission / not enabled   → enable the Generative Language API for the key’s project');
  process.exit(2);
}
