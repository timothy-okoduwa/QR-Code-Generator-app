// Utility to generate a unique alphanumeric code combining base36 timestamp and random uppercase characters
// Example output: kfs28c-4FJ92A

const UPPER_ALPHANUMERIC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789" as const;

function generateRandomUppercase(length: number): string {
  let result = "";
  for (let i = 0; i < length; i += 1) {
    const index = Math.floor(Math.random() * UPPER_ALPHANUMERIC.length);
    result += UPPER_ALPHANUMERIC[index];
  }
  return result;
}

export function generateUniqueCode(): string {
  // Base36 timestamp yields a compact, time-ordered string (lowercase alphanumeric)
  const timestampBase36 = Date.now().toString(36);
  // Take last 6 chars to keep it concise while keeping temporal uniqueness characteristics
  const left = timestampBase36.slice(-6);
  const right = generateRandomUppercase(6);
  return `${left}-${right}`;
}

export default generateUniqueCode;
