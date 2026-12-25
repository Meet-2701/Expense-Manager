#!/usr/bin/env node
/**
 * Prints the two secrets the passcode gate needs.
 *
 *   npm run passcode:hash
 *
 * Prompts without echoing your passcode. Non-interactive alternative:
 *   PASSCODE="..." npm run passcode:hash
 */
import { createInterface } from "node:readline";
import { randomBytes } from "node:crypto";
import { hashPasscode } from "../src/lib/passcode.ts";

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });

    const write = rl._writeToOutput.bind(rl);
    rl._writeToOutput = (text) => {
      if (text.includes(question)) write(text);
    };

    rl.question(question, (answer) => {
      process.stdout.write("\n");
      rl.close();
      resolve(answer);
    });
  });
}

const provided = process.env.PASSCODE;
const passcode = provided ?? (await askHidden("Passcode: "));

if (!passcode || passcode.length < 6) {
  console.error("Use at least 6 characters.");
  process.exit(1);
}

const hash = await hashPasscode(passcode);
const secret = randomBytes(32).toString("base64url");

console.log(`
Add these two lines to .env.local (never commit it):

PASSCODE_HASH="${hash}"
AUTH_SECRET="${secret}"

Then restart the dev server. On Vercel, add the same two variables to the project.
`);
