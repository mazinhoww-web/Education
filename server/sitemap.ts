import { storage } from "./storage";

const BASE_URL = process.env.BASE_URL || "https://listaescolar.com.br";

interface SitemapUrl {
    loc: string;
    lastmod?: string;
    changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
    priority?: number;
}

function formatDate(date: Date): string {
    return date.toISOString().split("T")[0];
}

function buildUrlEntry(url: SitemapUrl): string {
    let entry = `  <url>\n    <loc>${url.loc}</loc>\n`;

    if (url.lastmod) {
        entry += `    <lastmod>${url.lastmod}</lastmod>\n`;
    }
    if (url.changefreq) {
        entry += `    <changefreq>${url.changefreq}</changefreq>\n`;
    }
    if (url.priority !== undefined) {
        entry += `    <priority>${url.priority.toFixed(1)}</priority>\n`;
    }

    entry += `  </url>`;
    return entry;
}

export async function generateSitemap(): Promise<string> {
    const urls: SitemapUrl[] = [];
    const now = new Date();

    // Static pages
    urls.push({
        loc: BASE_URL,
        lastmod: formatDate(now),
        changefreq: "daily",
        priority: 1.0,
    });

    urls.push({
        loc: `${BASE_URL}/admin`,
        lastmod: formatDate(now),
        changefreq: "monthly",
        priority: 0.3,
    });

    urls.push({
        loc: `${BASE_URL}/marcas`,
        lastmod: formatDate(now),
        changefreq: "weekly",
        priority: 0.6,
    });

    // Dynamic school pages
    try {
        const schools = await storage.getSchools();

        for (const school of schools) {
            urls.push({
                loc: `${BASE_URL}/escola/${school.slug}`,
                lastmod: formatDate(school.updatedAt),
                changefreq: "weekly",
                priority: 0.8,
            });
        }
    } catch (error) {
        console.error("Error fetching schools for sitemap:", error);
    }

    // Build XML
    const urlEntries = urls.map(buildUrlEntry).join("\n");

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
                            http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${urlEntries}
</urlset>`;
}

export function generateRobotsTxt(): string {
    return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /portal
Disallow: /api/

Sitemap: ${BASE_URL}/sitemap.xml
`;
}

// Cache for sitemap (regenerate every 1 hour)
let sitemapCache: { content: string; timestamp: number } | null = null;
const SITEMAP_CACHE_TTL = 60 * 60 * 1000; // 1 hour

export async function getCachedSitemap(): Promise<string> {
    const now = Date.now();

    if (sitemapCache && (now - sitemapCache.timestamp) < SITEMAP_CACHE_TTL) {
        return sitemapCache.content;
    }

    const sitemap = await generateSitemap();
    sitemapCache = { content: sitemap, timestamp: now };

    return sitemap;
}

export function invalidateSitemapCache(): void {
    sitemapCache = null;
}
