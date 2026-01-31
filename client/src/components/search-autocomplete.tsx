import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, MapPin, Building2, X, Clock, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type School = {
    id: number;
    name: string;
    slug: string;
    cep: string;
    address: string;
    city: string;
    state: string;
    region?: string;
};

interface SearchAutocompleteProps {
    onSelect: (school: School) => void;
    onSearch: (query: string) => void;
    placeholder?: string;
    className?: string;
}

const RECENT_SEARCHES_KEY = "lista-escolar-recent-searches";
const MAX_RECENT_SEARCHES = 5;

export function SearchAutocomplete({
    onSelect,
    onSearch,
    placeholder = "Buscar escola por nome, cidade ou CEP...",
    className,
}: SearchAutocompleteProps) {
    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [recentSearches, setRecentSearches] = useState<string[]>([]);

    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    // Load recent searches
    useEffect(() => {
        try {
            const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
            if (stored) {
                setRecentSearches(JSON.parse(stored));
            }
        } catch {
            // Ignore errors
        }
    }, []);

    // Debounced search query
    const [debouncedQuery, setDebouncedQuery] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedQuery(query);
        }, 300);
        return () => clearTimeout(timer);
    }, [query]);

    // Fetch suggestions
    const { data: suggestions, isLoading } = useQuery<School[]>({
        queryKey: ["school-suggestions", debouncedQuery],
        queryFn: async () => {
            if (!debouncedQuery || debouncedQuery.length < 2) return [];
            const response = await fetch(`/api/schools/search?q=${encodeURIComponent(debouncedQuery)}`);
            if (!response.ok) throw new Error("Failed to fetch suggestions");
            return response.json();
        },
        enabled: debouncedQuery.length >= 2,
        staleTime: 2 * 60 * 1000, // 2 minutes
    });

    // Save to recent searches
    const saveRecentSearch = useCallback((searchQuery: string) => {
        const trimmed = searchQuery.trim();
        if (!trimmed) return;

        const updated = [
            trimmed,
            ...recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase()),
        ].slice(0, MAX_RECENT_SEARCHES);

        setRecentSearches(updated);
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    }, [recentSearches]);

    // Handle selection
    const handleSelect = useCallback((school: School) => {
        saveRecentSearch(school.name);
        setQuery(school.name);
        setIsOpen(false);
        onSelect(school);
    }, [onSelect, saveRecentSearch]);

    // Handle search
    const handleSearch = useCallback((searchQuery?: string) => {
        const q = searchQuery ?? query;
        if (q.trim()) {
            saveRecentSearch(q);
            onSearch(q);
        }
        setIsOpen(false);
    }, [query, onSearch, saveRecentSearch]);

    // Handle keyboard navigation
    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        const items = suggestions || [];

        switch (e.key) {
            case "ArrowDown":
                e.preventDefault();
                setHighlightedIndex((prev) =>
                    prev < items.length - 1 ? prev + 1 : prev
                );
                break;
            case "ArrowUp":
                e.preventDefault();
                setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
                break;
            case "Enter":
                e.preventDefault();
                if (highlightedIndex >= 0 && items[highlightedIndex]) {
                    handleSelect(items[highlightedIndex]);
                } else {
                    handleSearch();
                }
                break;
            case "Escape":
                setIsOpen(false);
                inputRef.current?.blur();
                break;
        }
    }, [suggestions, highlightedIndex, handleSelect, handleSearch]);

    // Handle click outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Scroll highlighted item into view
    useEffect(() => {
        if (highlightedIndex >= 0 && listRef.current) {
            const item = listRef.current.children[highlightedIndex] as HTMLElement;
            item?.scrollIntoView({ block: "nearest" });
        }
    }, [highlightedIndex]);

    const showSuggestions = isOpen && (suggestions?.length || recentSearches.length > 0);
    const hasSuggestions = suggestions && suggestions.length > 0;

    return (
        <div ref={containerRef} className={cn("relative", className)}>
            <div className="relative flex gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                        ref={inputRef}
                        data-testid="search-autocomplete-input"
                        type="text"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setIsOpen(true);
                            setHighlightedIndex(-1);
                        }}
                        onFocus={() => setIsOpen(true)}
                        onKeyDown={handleKeyDown}
                        placeholder={placeholder}
                        className="pl-10 pr-10"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => {
                                setQuery("");
                                inputRef.current?.focus();
                            }}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
                <Button
                    data-testid="search-autocomplete-button"
                    onClick={() => handleSearch()}
                    disabled={!query.trim()}
                >
                    Buscar
                </Button>
            </div>

            {/* Dropdown */}
            {showSuggestions && (
                <div className="absolute z-50 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-80 overflow-auto">
                    <ul ref={listRef} className="py-1">
                        {/* Loading state */}
                        {isLoading && query.length >= 2 && (
                            <li className="px-4 py-3 text-sm text-muted-foreground flex items-center gap-2">
                                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                Buscando...
                            </li>
                        )}

                        {/* Suggestions */}
                        {hasSuggestions && suggestions.map((school, index) => (
                            <li
                                key={school.id}
                                data-testid={`suggestion-${school.id}`}
                                className={cn(
                                    "px-4 py-3 cursor-pointer transition-colors",
                                    highlightedIndex === index
                                        ? "bg-primary/10"
                                        : "hover:bg-muted/50"
                                )}
                                onClick={() => handleSelect(school)}
                                onMouseEnter={() => setHighlightedIndex(index)}
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                        <div className="font-medium truncate">{school.name}</div>
                                        <div className="text-sm text-muted-foreground flex items-center gap-1">
                                            <MapPin className="w-3 h-3 flex-shrink-0" />
                                            <span className="truncate">
                                                {school.city} - {school.state} | CEP: {school.cep}
                                            </span>
                                        </div>
                                    </div>
                                    {school.region && (
                                        <Badge variant="secondary" className="flex-shrink-0">
                                            {school.region}
                                        </Badge>
                                    )}
                                </div>
                            </li>
                        ))}

                        {/* No results */}
                        {!isLoading && query.length >= 2 && !hasSuggestions && (
                            <li className="px-4 py-3 text-sm text-muted-foreground text-center">
                                Nenhuma escola encontrada para "{query}"
                            </li>
                        )}

                        {/* Recent searches (show when no query) */}
                        {!query && recentSearches.length > 0 && (
                            <>
                                <li className="px-4 py-2 text-xs font-medium text-muted-foreground border-b flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    Buscas recentes
                                </li>
                                {recentSearches.map((search, index) => (
                                    <li
                                        key={`recent-${index}`}
                                        className="px-4 py-2 cursor-pointer hover:bg-muted/50 flex items-center gap-2"
                                        onClick={() => {
                                            setQuery(search);
                                            handleSearch(search);
                                        }}
                                    >
                                        <Clock className="w-4 h-4 text-muted-foreground" />
                                        <span>{search}</span>
                                    </li>
                                ))}
                            </>
                        )}

                        {/* Quick search tips */}
                        {!query && recentSearches.length === 0 && (
                            <li className="px-4 py-3 text-sm text-muted-foreground">
                                <div className="flex items-center gap-2 mb-2">
                                    <TrendingUp className="w-4 h-4" />
                                    <span className="font-medium">Dicas de busca</span>
                                </div>
                                <ul className="text-xs space-y-1 ml-6">
                                    <li>• Digite o nome da escola</li>
                                    <li>• Busque por cidade (ex: "São Paulo")</li>
                                    <li>• Use o CEP da região</li>
                                </ul>
                            </li>
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default SearchAutocomplete;
