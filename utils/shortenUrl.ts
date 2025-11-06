/**
 * URL Shortener Service using Third-Party APIs
 * Optimized for direct redirects without preview pages
 */

export interface ShortenUrlResult {
  shortUrl: string;
  originalUrl: string;
  shortCode: string;
  provider: string;
}

/**
 * Validates and normalizes a URL
 */
function validateAndNormalizeUrl(url: string): string | null {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) return null;

  try {
    let urlToValidate = trimmedUrl;
    if (
      !trimmedUrl.startsWith("http://") &&
      !trimmedUrl.startsWith("https://")
    ) {
      urlToValidate = "https://" + trimmedUrl;
    }

    const urlObj = new URL(urlToValidate);
    return urlObj.href;
  } catch (e) {
    return null;
  }
}

/**
 * Shorten URL using Is.gd API (Free, no preview page, no API key)
 * Best option for direct redirects
 */
async function shortenWithIsGd(url: string): Promise<string> {
  const response = await fetch(
    `https://is.gd/create.php?format=json&url=${encodeURIComponent(url)}`
  );

  if (!response.ok) {
    throw new Error("Is.gd service unavailable");
  }

  const data = await response.json();

  if (data.errorcode) {
    throw new Error(data.errormessage || "Is.gd returned an error");
  }

  return data.shorturl;
}

/**
 * Shorten URL using V.gd API (Free, no preview page, no API key)
 * Sister service to Is.gd
 */
async function shortenWithVGd(url: string): Promise<string> {
  const response = await fetch(
    `https://v.gd/create.php?format=json&url=${encodeURIComponent(url)}`
  );

  if (!response.ok) {
    throw new Error("V.gd service unavailable");
  }

  const data = await response.json();

  if (data.errorcode) {
    throw new Error(data.errormessage || "V.gd returned an error");
  }

  return data.shorturl;
}

/**
 * Shorten URL using Clck.ru API (Free, direct redirect, no API key)
 */
async function shortenWithClckRu(url: string): Promise<string> {
  const response = await fetch(
    `https://clck.ru/--?url=${encodeURIComponent(url)}`
  );

  if (!response.ok) {
    throw new Error("Clck.ru service unavailable");
  }

  const shortUrl = await response.text();

  if (!shortUrl || shortUrl.includes("error")) {
    throw new Error("Clck.ru returned an error");
  }

  return shortUrl.trim();
}

/**
 * Shorten URL using TinyURL API (Free, but has preview page by default)
 * Note: TinyURL now shows a preview page before redirecting
 */
async function shortenWithTinyUrl(url: string): Promise<string> {
  const response = await fetch(
    `https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`
  );

  if (!response.ok) {
    throw new Error("TinyURL service unavailable");
  }

  return await response.text();
}

/**
 * Shorten URL using Bitly API (Requires API token, but most reliable)
 * Get your token at: https://app.bitly.com/settings/api/
 */
async function shortenWithBitly(
  url: string,
  apiToken: string
): Promise<string> {
  const response = await fetch("https://api-ssl.bitly.com/v4/shorten", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      long_url: url,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Bitly API error");
  }

  const data = await response.json();
  return data.link;
}

/**
 * Shorten URL using Ulvis API (Free, direct redirect)
 */
async function shortenWithUlvis(url: string): Promise<string> {
  const response = await fetch("https://ulvis.net/api.php", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `url=${encodeURIComponent(url)}`,
  });

  if (!response.ok) {
    throw new Error("Ulvis service unavailable");
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(data.error);
  }

  return data.data.url;
}

/**
 * Main function to shorten a URL
 * Prioritizes services with direct redirects (no preview pages)
 */
export async function shortenUrl(
  originalUrl: string,
  options?: {
    provider?: "isgd" | "vgd" | "clckru" | "tinyurl" | "bitly" | "ulvis";
    bitlyToken?: string;
  }
): Promise<ShortenUrlResult> {
  // Validate URL
  const normalizedUrl = validateAndNormalizeUrl(originalUrl);

  if (!normalizedUrl) {
    throw new Error(
      "Invalid URL format. Please enter a valid URL like https://example.com"
    );
  }

  let shortUrl: string;
  let provider: string;

  try {
    // Use specified provider or default to trying multiple
    switch (options?.provider) {
      case "bitly":
        if (!options.bitlyToken) {
          throw new Error("Bitly token required");
        }
        shortUrl = await shortenWithBitly(normalizedUrl, options.bitlyToken);
        provider = "Bitly";
        break;

      case "vgd":
        shortUrl = await shortenWithVGd(normalizedUrl);
        provider = "V.gd";
        break;

      case "clckru":
        shortUrl = await shortenWithClckRu(normalizedUrl);
        provider = "Clck.ru";
        break;

      case "tinyurl":
        shortUrl = await shortenWithTinyUrl(normalizedUrl);
        provider = "TinyURL";
        break;

      case "ulvis":
        shortUrl = await shortenWithUlvis(normalizedUrl);
        provider = "Ulvis";
        break;

      case "isgd":
      default:
        // Try Is.gd first (most reliable, no preview page)
        try {
          shortUrl = await shortenWithIsGd(normalizedUrl);
          provider = "Is.gd";
        } catch (e) {
          // Fallback to V.gd
          try {
            shortUrl = await shortenWithVGd(normalizedUrl);
            provider = "V.gd";
          } catch (e2) {
            // Fallback to Clck.ru
            try {
              shortUrl = await shortenWithClckRu(normalizedUrl);
              provider = "Clck.ru";
            } catch (e3) {
              // Final fallback to Ulvis
              shortUrl = await shortenWithUlvis(normalizedUrl);
              provider = "Ulvis";
            }
          }
        }
        break;
    }

    // Extract short code from URL
    const shortCode = shortUrl.split("/").pop() || "";

    return {
      shortUrl,
      originalUrl: normalizedUrl,
      shortCode,
      provider,
    };
  } catch (error) {
    throw new Error(
      `Failed to shorten URL: ${
        error instanceof Error ? error.message : "Unknown error"
      }`
    );
  }
}

/**
 * Legacy function for backward compatibility
 */
export function processUrl(originalUrl: string): {
  url: string;
  shortCode: string;
} {
  const normalizedUrl = validateAndNormalizeUrl(originalUrl);

  if (!normalizedUrl) {
    throw new Error(
      "Invalid URL format. Please enter a valid URL like https://example.com"
    );
  }

  // Generate a display-only short code (not functional)
  const shortCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  return {
    url: normalizedUrl,
    shortCode,
  };
}
