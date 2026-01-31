import memoizee from "memoizee";
import type { School, Grade, MaterialCategory } from "@shared/schema";

// Cache TTL configurations (in milliseconds)
const CACHE_TTL = {
    SHORT: 2 * 60 * 1000,      // 2 minutes - for frequently changing data
    MEDIUM: 10 * 60 * 1000,    // 10 minutes - for moderately stable data
    LONG: 60 * 60 * 1000,      // 1 hour - for rarely changing data
    VERY_LONG: 24 * 60 * 60 * 1000, // 24 hours - for static data
};

// Type for the storage interface functions we're caching
type AsyncFunction<T> = (...args: any[]) => Promise<T>;

// Create a memoized version of a function with configurable TTL
function createCachedFunction<T>(
    fn: AsyncFunction<T>,
    options: {
        maxAge: number;
        normalizer?: (args: any[]) => string;
        preFetch?: boolean;
    }
): AsyncFunction<T> {
    return memoizee(fn, {
        promise: true,
        maxAge: options.maxAge,
        normalizer: options.normalizer,
        preFetch: options.preFetch ?? 0.33, // Refresh at 33% of TTL remaining
    });
}

// Cache factory that accepts storage methods
export function createStorageCache(storage: {
    getSchools: () => Promise<School[]>;
    getGrades: () => Promise<Grade[]>;
    getMaterialCategories: () => Promise<MaterialCategory[]>;
    getSchoolBySlug: (slug: string) => Promise<School | undefined>;
    searchSchools: (query: string) => Promise<School[]>;
}) {
    // Schools list - medium cache since schools don't change often
    const cachedGetSchools = createCachedFunction(
        storage.getSchools.bind(storage),
        { maxAge: CACHE_TTL.MEDIUM }
    );

    // Grades - very long cache since these rarely change
    const cachedGetGrades = createCachedFunction(
        storage.getGrades.bind(storage),
        { maxAge: CACHE_TTL.VERY_LONG }
    );

    // Material Categories - very long cache
    const cachedGetMaterialCategories = createCachedFunction(
        storage.getMaterialCategories.bind(storage),
        { maxAge: CACHE_TTL.VERY_LONG }
    );

    // School by slug - medium cache with slug as key
    const cachedGetSchoolBySlug = createCachedFunction(
        storage.getSchoolBySlug.bind(storage),
        {
            maxAge: CACHE_TTL.MEDIUM,
            normalizer: (args) => args[0], // Use slug as cache key
        }
    );

    // Search schools - short cache since results depend on query
    const cachedSearchSchools = createCachedFunction(
        storage.searchSchools.bind(storage),
        {
            maxAge: CACHE_TTL.SHORT,
            normalizer: (args) => args[0], // Use query as cache key
        }
    );

    return {
        getSchools: cachedGetSchools,
        getGrades: cachedGetGrades,
        getMaterialCategories: cachedGetMaterialCategories,
        getSchoolBySlug: cachedGetSchoolBySlug,
        searchSchools: cachedSearchSchools,
    };
}

// HTTP Cache headers helper
export function getCacheHeaders(type: "static" | "dynamic" | "private" | "no-cache"): Record<string, string> {
    switch (type) {
        case "static":
            return {
                "Cache-Control": "public, max-age=31536000, immutable",
            };
        case "dynamic":
            return {
                "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
                "Vary": "Accept-Encoding",
            };
        case "private":
            return {
                "Cache-Control": "private, max-age=60",
            };
        case "no-cache":
        default:
            return {
                "Cache-Control": "no-store, no-cache, must-revalidate",
                "Pragma": "no-cache",
            };
    }
}

// Simple in-memory cache for API responses (as fallback without memoizee)
class SimpleCache<T> {
    private cache: Map<string, { value: T; expiry: number }> = new Map();

    get(key: string): T | undefined {
        const item = this.cache.get(key);
        if (!item) return undefined;
        if (Date.now() > item.expiry) {
            this.cache.delete(key);
            return undefined;
        }
        return item.value;
    }

    set(key: string, value: T, ttlMs: number): void {
        this.cache.set(key, {
            value,
            expiry: Date.now() + ttlMs,
        });
    }

    delete(key: string): void {
        this.cache.delete(key);
    }

    clear(): void {
        this.cache.clear();
    }

    // Clean up expired entries
    cleanup(): void {
        const now = Date.now();
        for (const [key, item] of this.cache.entries()) {
            if (now > item.expiry) {
                this.cache.delete(key);
            }
        }
    }
}

// Export a global cache instance for ad-hoc caching
export const globalCache = new SimpleCache<any>();

// Periodic cleanup (every 5 minutes)
setInterval(() => {
    globalCache.cleanup();
}, 5 * 60 * 1000);

export { CACHE_TTL };
