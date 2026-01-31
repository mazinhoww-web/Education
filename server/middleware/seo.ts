import type { Express, Request, Response, NextFunction } from "express";
import { storage } from "../storage";

interface SEOMetadata {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  canonicalUrl: string;
  jsonLd?: object;
}

const BASE_URL = process.env.BASE_URL || "https://listaescolar.com.br";
const DEFAULT_OG_IMAGE = `${BASE_URL}/og-image.png`;

function getDefaultMetadata(): SEOMetadata {
  return {
    title: "Lista Escolar - Materiais Escolares Organizados",
    description: "Encontre listas de materiais escolares por escola e série. Busque por CEP, compare preços e compre com links diretos.",
    ogTitle: "Lista Escolar - Materiais Escolares Organizados",
    ogDescription: "Encontre listas de materiais escolares por escola e série. Busque por CEP, compare preços e compre com links diretos.",
    ogImage: DEFAULT_OG_IMAGE,
    ogUrl: BASE_URL,
    canonicalUrl: BASE_URL,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "Lista Escolar",
      "url": BASE_URL,
      "description": "Plataforma para encontrar listas de materiais escolares",
      "potentialAction": {
        "@type": "SearchAction",
        "target": `${BASE_URL}/?q={search_term_string}`,
        "query-input": "required name=search_term_string"
      }
    }
  };
}

async function getSchoolMetadata(slug: string): Promise<SEOMetadata | null> {
  try {
    const school = await storage.getSchoolBySlug(slug);
    if (!school) return null;

    const schoolUrl = `${BASE_URL}/escola/${school.slug}`;
    
    return {
      title: `${school.name} - Lista de Materiais Escolares | Lista Escolar`,
      description: `Veja a lista de materiais escolares da ${school.name} em ${school.city}, ${school.state}. Encontre todos os itens necessários com preços estimados.`,
      ogTitle: `${school.name} - Lista de Materiais`,
      ogDescription: `Lista de materiais escolares da ${school.name}. Veja itens por série, preços estimados e compre online.`,
      ogImage: DEFAULT_OG_IMAGE,
      ogUrl: schoolUrl,
      canonicalUrl: schoolUrl,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "EducationalOrganization",
        "name": school.name,
        "address": {
          "@type": "PostalAddress",
          "streetAddress": school.address,
          "addressLocality": school.city,
          "addressRegion": school.state,
          "postalCode": school.cep,
          "addressCountry": "BR"
        },
        "url": schoolUrl
      }
    };
  } catch (error) {
    console.error("Error generating school metadata:", error);
    return null;
  }
}

function generateMetaTags(metadata: SEOMetadata): string {
  const jsonLdScript = metadata.jsonLd 
    ? `<script type="application/ld+json">${JSON.stringify(metadata.jsonLd)}</script>` 
    : "";

  return `
    <title>${metadata.title}</title>
    <meta name="description" content="${metadata.description}" />
    <link rel="canonical" href="${metadata.canonicalUrl}" />
    
    <!-- Open Graph -->
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${metadata.ogTitle}" />
    <meta property="og:description" content="${metadata.ogDescription}" />
    <meta property="og:image" content="${metadata.ogImage}" />
    <meta property="og:url" content="${metadata.ogUrl}" />
    <meta property="og:site_name" content="Lista Escolar" />
    <meta property="og:locale" content="pt_BR" />
    
    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${metadata.ogTitle}" />
    <meta name="twitter:description" content="${metadata.ogDescription}" />
    <meta name="twitter:image" content="${metadata.ogImage}" />
    
    ${jsonLdScript}
  `;
}

export async function getMetadataForPath(path: string): Promise<SEOMetadata> {
  // Check if it's a school page
  const schoolMatch = path.match(/^\/escola\/([^\/]+)/);
  if (schoolMatch) {
    const schoolMeta = await getSchoolMetadata(schoolMatch[1]);
    if (schoolMeta) return schoolMeta;
  }

  // Admin pages
  if (path.startsWith("/admin")) {
    return {
      ...getDefaultMetadata(),
      title: "Admin - Lista Escolar",
      description: "Painel de administração da Lista Escolar"
    };
  }

  // Metrics page
  if (path.startsWith("/admin/metrics")) {
    return {
      ...getDefaultMetadata(),
      title: "Métricas - Lista Escolar",
      description: "Métricas e analytics da plataforma Lista Escolar"
    };
  }

  // Portal page
  if (path.startsWith("/portal")) {
    return {
      ...getDefaultMetadata(),
      title: "Portal da Escola - Lista Escolar",
      description: "Portal para escolas gerenciarem suas listas de materiais"
    };
  }

  // Brands dashboard
  if (path.startsWith("/marcas")) {
    return {
      ...getDefaultMetadata(),
      title: "Dashboard de Marcas - Lista Escolar",
      description: "Dashboard de analytics e demanda para marcas e fornecedores"
    };
  }

  return getDefaultMetadata();
}

export function injectMetaTags(html: string, metadata: SEOMetadata): string {
  const metaTags = generateMetaTags(metadata);
  
  // Remove existing meta tags that we'll replace
  let modifiedHtml = html
    .replace(/<title>.*?<\/title>/i, "")
    .replace(/<meta[^>]*name="description"[^>]*>/gi, "")
    .replace(/<meta[^>]*property="og:[^"]*"[^>]*>/gi, "")
    .replace(/<meta[^>]*name="twitter:[^"]*"[^>]*>/gi, "")
    .replace(/<link[^>]*rel="canonical"[^>]*>/gi, "")
    .replace(/<script[^>]*type="application\/ld\+json"[^>]*>.*?<\/script>/gis, "");

  // Inject new meta tags in head
  modifiedHtml = modifiedHtml.replace("</head>", `${metaTags}</head>`);

  return modifiedHtml;
}

export { SEOMetadata, getDefaultMetadata, generateMetaTags };
