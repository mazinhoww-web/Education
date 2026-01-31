import type { Express, RequestHandler } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import {
  insertSchoolSchema,
  insertGradeSchema,
  insertMaterialCategorySchema,
  insertMaterialListSchema,
  insertMaterialItemSchema,
  insertPurchaseEventSchema,
  insertShareEventSchema,
  insertInternalEventSchema,
  insertSubstitutionRuleSchema,
  insertSchoolUserSchema,
} from "@shared/schema";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { getCachedSitemap, generateRobotsTxt } from "./sitemap";
import { createStorageCache, getCacheHeaders } from "./cache";

// Create cached storage layer
const cachedStorage = createStorageCache(storage);

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  await setupAuth(app);
  registerAuthRoutes(app);

  // SEO Routes - sitemap.xml and robots.txt
  app.get("/sitemap.xml", async (req, res) => {
    try {
      const sitemap = await getCachedSitemap();
      res.set("Content-Type", "application/xml");
      res.set(getCacheHeaders("dynamic"));
      res.send(sitemap);
    } catch (error) {
      console.error("Error generating sitemap:", error);
      res.status(500).send("Error generating sitemap");
    }
  });

  app.get("/robots.txt", (req, res) => {
    res.set("Content-Type", "text/plain");
    res.set(getCacheHeaders("dynamic"));
    res.send(generateRobotsTxt());
  });

  app.get("/api/schools", async (req, res) => {
    try {
      const schools = await cachedStorage.getSchools();
      res.set(getCacheHeaders("dynamic"));
      res.json(schools);
    } catch (error) {
      console.error("Error fetching schools:", error);
      res.status(500).json({ error: "Failed to fetch schools" });
    }
  });

  app.get("/api/schools/search", async (req, res) => {
    try {
      const { q, cep } = req.query;
      const query = (q || cep) as string;
      if (!query || typeof query !== "string") {
        return res.status(400).json({ error: "Query parameter (q or cep) is required" });
      }
      const schools = await cachedStorage.searchSchools(query);
      res.json(schools);
    } catch (error) {
      console.error("Error searching schools:", error);
      res.status(500).json({ error: "Failed to search schools" });
    }
  });

  app.get("/api/schools/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const school = await cachedStorage.getSchoolBySlug(slug);
      if (!school) {
        return res.status(404).json({ error: "School not found" });
      }
      res.json(school);
    } catch (error) {
      console.error("Error fetching school:", error);
      res.status(500).json({ error: "Failed to fetch school" });
    }
  });

  app.post("/api/schools", async (req, res) => {
    try {
      const validatedData = insertSchoolSchema.parse(req.body);
      const school = await storage.createSchool(validatedData);
      res.status(201).json(school);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating school:", error);
      res.status(500).json({ error: "Failed to create school" });
    }
  });

  app.patch("/api/schools/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid school ID" });
      }
      const validatedData = insertSchoolSchema.partial().parse(req.body);
      const school = await storage.updateSchool(id, validatedData);
      if (!school) {
        return res.status(404).json({ error: "School not found" });
      }
      res.json(school);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error updating school:", error);
      res.status(500).json({ error: "Failed to update school" });
    }
  });

  app.get("/api/grades", async (req, res) => {
    try {
      const grades = await cachedStorage.getGrades();
      res.set(getCacheHeaders("dynamic"));
      res.json(grades);
    } catch (error) {
      console.error("Error fetching grades:", error);
      res.status(500).json({ error: "Failed to fetch grades" });
    }
  });

  app.post("/api/grades", async (req, res) => {
    try {
      const validatedData = insertGradeSchema.parse(req.body);
      const grade = await storage.createGrade(validatedData);
      res.status(201).json(grade);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating grade:", error);
      res.status(500).json({ error: "Failed to create grade" });
    }
  });

  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await cachedStorage.getMaterialCategories();
      res.set(getCacheHeaders("dynamic"));
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/categories", async (req, res) => {
    try {
      const validatedData = insertMaterialCategorySchema.parse(req.body);
      const category = await storage.createMaterialCategory(validatedData);
      res.status(201).json(category);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating category:", error);
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  app.get("/api/materials/:schoolId/:gradeId/:year", async (req, res) => {
    try {
      const schoolId = parseInt(req.params.schoolId);
      const gradeId = parseInt(req.params.gradeId);
      const year = parseInt(req.params.year);

      if (isNaN(schoolId) || isNaN(gradeId) || isNaN(year)) {
        return res.status(400).json({ error: "Invalid parameters" });
      }

      const materialList = await storage.getMaterialList(schoolId, gradeId, year);
      if (!materialList) {
        const defaultItems = [
          { id: -1, name: "Caderno brochura 96 folhas", description: "Capa dura, pautado", quantity: 2, unit: "un", estimatedPrice: "12.90", affiliateLink: null, isOptional: false, categoryId: null },
          { id: -2, name: "Lápis grafite nº 2", description: "Pacote com 12 unidades", quantity: 1, unit: "pct", estimatedPrice: "8.50", affiliateLink: null, isOptional: false, categoryId: null },
          { id: -3, name: "Borracha branca", description: null, quantity: 2, unit: "un", estimatedPrice: "2.00", affiliateLink: null, isOptional: false, categoryId: null },
          { id: -4, name: "Apontador com depósito", description: null, quantity: 1, unit: "un", estimatedPrice: "3.50", affiliateLink: null, isOptional: false, categoryId: null },
          { id: -5, name: "Caixa de lápis de cor 12 cores", description: null, quantity: 1, unit: "cx", estimatedPrice: "15.90", affiliateLink: null, isOptional: false, categoryId: null },
          { id: -6, name: "Cola branca 90g", description: null, quantity: 2, unit: "un", estimatedPrice: "4.50", affiliateLink: null, isOptional: false, categoryId: null },
          { id: -7, name: "Tesoura sem ponta", description: "Escolar, cabo ergonômico", quantity: 1, unit: "un", estimatedPrice: "8.00", affiliateLink: null, isOptional: false, categoryId: null },
          { id: -8, name: "Régua 30cm", description: "Transparente", quantity: 1, unit: "un", estimatedPrice: "3.00", affiliateLink: null, isOptional: false, categoryId: null },
        ];
        return res.json({
          id: 0,
          schoolId,
          gradeId,
          year,
          version: 1,
          title: "Lista de Materiais Sugerida",
          description: "Lista genérica de materiais escolares. A escola ainda não cadastrou uma lista específica.",
          isActive: true,
          isOfficial: false,
          isMock: true,
          items: defaultItems,
        });
      }
      res.json(materialList);
    } catch (error) {
      console.error("Error fetching material list:", error);
      res.status(500).json({ error: "Failed to fetch material list" });
    }
  });

  app.post("/api/materials", async (req, res) => {
    try {
      const validatedData = insertMaterialListSchema.parse(req.body);
      const materialList = await storage.createMaterialList(validatedData);
      res.status(201).json(materialList);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating material list:", error);
      res.status(500).json({ error: "Failed to create material list" });
    }
  });

  app.patch("/api/materials/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid material list ID" });
      }
      const validatedData = insertMaterialListSchema.partial().parse(req.body);
      const materialList = await storage.updateMaterialList(id, validatedData);
      if (!materialList) {
        return res.status(404).json({ error: "Material list not found" });
      }
      res.json(materialList);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error updating material list:", error);
      res.status(500).json({ error: "Failed to update material list" });
    }
  });

  app.post("/api/materials/:listId/items", async (req, res) => {
    try {
      const listId = parseInt(req.params.listId);
      if (isNaN(listId)) {
        return res.status(400).json({ error: "Invalid material list ID" });
      }
      const validatedData = insertMaterialItemSchema.parse({
        ...req.body,
        materialListId: listId,
      });
      const item = await storage.createMaterialItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating material item:", error);
      res.status(500).json({ error: "Failed to create material item" });
    }
  });

  app.patch("/api/items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid item ID" });
      }
      const validatedData = insertMaterialItemSchema.partial().parse(req.body);
      const item = await storage.updateMaterialItem(id, validatedData);
      if (!item) {
        return res.status(404).json({ error: "Material item not found" });
      }
      res.json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error updating material item:", error);
      res.status(500).json({ error: "Failed to update material item" });
    }
  });

  app.delete("/api/items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid item ID" });
      }
      await storage.deleteMaterialItem(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting material item:", error);
      res.status(500).json({ error: "Failed to delete material item" });
    }
  });

  app.post("/api/events/purchase", async (req, res) => {
    try {
      const validatedData = insertPurchaseEventSchema.parse(req.body);
      const event = await storage.createPurchaseEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating purchase event:", error);
      res.status(500).json({ error: "Failed to create purchase event" });
    }
  });

  app.post("/api/events/share", async (req, res) => {
    try {
      const validatedData = insertShareEventSchema.parse(req.body);
      const event = await storage.createShareEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating share event:", error);
      res.status(500).json({ error: "Failed to create share event" });
    }
  });

  app.get("/api/metrics", async (req, res) => {
    try {
      const params = {
        schoolId: req.query.schoolId ? parseInt(req.query.schoolId as string) : undefined,
        gradeId: req.query.gradeId ? parseInt(req.query.gradeId as string) : undefined,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      };
      const metrics = await storage.getMetrics(params);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching metrics:", error);
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  app.post("/api/events/internal", async (req, res) => {
    try {
      const validatedData = insertInternalEventSchema.parse(req.body);
      const event = await storage.createInternalEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating internal event:", error);
      res.status(500).json({ error: "Failed to create internal event" });
    }
  });

  app.get("/api/events/internal", async (req, res) => {
    try {
      const params = {
        eventType: req.query.eventType as string | undefined,
        sessionId: req.query.sessionId as string | undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      };
      const events = await storage.getInternalEvents(params);
      res.json(events);
    } catch (error) {
      console.error("Error fetching internal events:", error);
      res.status(500).json({ error: "Failed to fetch internal events" });
    }
  });

  app.post("/api/materials/:schoolId/:gradeId/:year/new-version", async (req, res) => {
    try {
      const schoolId = parseInt(req.params.schoolId);
      const gradeId = parseInt(req.params.gradeId);
      const year = parseInt(req.params.year);

      if (isNaN(schoolId) || isNaN(gradeId) || isNaN(year)) {
        return res.status(400).json({ error: "Invalid parameters" });
      }

      const newList = await storage.createNewListVersion(schoolId, gradeId, year);
      res.status(201).json(newList);
    } catch (error) {
      console.error("Error creating new list version:", error);
      res.status(500).json({ error: "Failed to create new list version" });
    }
  });

  app.get("/api/materials/:schoolId/:gradeId/:year/history", async (req, res) => {
    try {
      const schoolId = parseInt(req.params.schoolId);
      const gradeId = parseInt(req.params.gradeId);
      const year = parseInt(req.params.year);

      if (isNaN(schoolId) || isNaN(gradeId) || isNaN(year)) {
        return res.status(400).json({ error: "Invalid parameters" });
      }

      const history = await storage.getListVersionHistory(schoolId, gradeId, year);
      res.json(history);
    } catch (error) {
      console.error("Error fetching list history:", error);
      res.status(500).json({ error: "Failed to fetch list history" });
    }
  });

  app.get("/api/items/:id/substitutes", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid item ID" });
      }
      const substitutes = await storage.getSubstitutesForItem(id);
      res.json(substitutes);
    } catch (error) {
      console.error("Error fetching substitutes:", error);
      res.status(500).json({ error: "Failed to fetch substitutes" });
    }
  });

  app.post("/api/substitution-rules", async (req, res) => {
    try {
      const validatedData = insertSubstitutionRuleSchema.parse(req.body);
      const rule = await storage.createSubstitutionRule(validatedData);
      res.status(201).json(rule);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating substitution rule:", error);
      res.status(500).json({ error: "Failed to create substitution rule" });
    }
  });

  app.get("/api/portal/school", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const schoolUser = await storage.getSchoolUserByUserId(userId);
      if (!schoolUser) {
        return res.status(403).json({ error: "No school access", code: "NO_SCHOOL_ACCESS" });
      }

      const school = await storage.getSchoolById(schoolUser.schoolId);
      if (!school) {
        return res.status(404).json({ error: "School not found" });
      }

      res.json({ school, role: schoolUser.role });
    } catch (error) {
      console.error("Error fetching school portal:", error);
      res.status(500).json({ error: "Failed to fetch school data" });
    }
  });

  app.get("/api/portal/lists", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const schoolUser = await storage.getSchoolUserByUserId(userId);
      if (!schoolUser) {
        return res.status(403).json({ error: "No school access" });
      }

      const year = parseInt(req.query.year as string) || new Date().getFullYear();
      const lists = await storage.getMaterialListsBySchool(schoolUser.schoolId, year);
      res.json(lists);
    } catch (error) {
      console.error("Error fetching school lists:", error);
      res.status(500).json({ error: "Failed to fetch school lists" });
    }
  });

  app.patch("/api/portal/lists/:listId/official", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const schoolUser = await storage.getSchoolUserByUserId(userId);
      if (!schoolUser || !["admin", "editor"].includes(schoolUser.role)) {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const listId = parseInt(req.params.listId);
      if (isNaN(listId)) {
        return res.status(400).json({ error: "Invalid list ID" });
      }

      const list = await storage.getMaterialListById(listId);
      if (!list || list.schoolId !== schoolUser.schoolId) {
        return res.status(403).json({ error: "Access denied to this list" });
      }

      const { isOfficial } = req.body;
      const updatedList = await storage.updateMaterialList(listId, { isOfficial: !!isOfficial });
      res.json(updatedList);
    } catch (error) {
      console.error("Error updating list official status:", error);
      res.status(500).json({ error: "Failed to update list" });
    }
  });

  app.post("/api/portal/lists/:listId/duplicate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const schoolUser = await storage.getSchoolUserByUserId(userId);
      if (!schoolUser || !["admin", "editor"].includes(schoolUser.role)) {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      const listId = parseInt(req.params.listId);
      const { targetYear } = req.body;

      if (isNaN(listId) || !targetYear) {
        return res.status(400).json({ error: "Invalid parameters" });
      }

      const list = await storage.getMaterialListById(listId);
      if (!list || list.schoolId !== schoolUser.schoolId) {
        return res.status(403).json({ error: "Access denied to this list" });
      }

      const newList = await storage.duplicateListToYear(listId, targetYear);
      res.status(201).json(newList);
    } catch (error) {
      console.error("Error duplicating list:", error);
      res.status(500).json({ error: "Failed to duplicate list" });
    }
  });

  app.post("/api/portal/school-users", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const schoolUser = await storage.getSchoolUserByUserId(userId);
      if (!schoolUser || schoolUser.role !== "admin") {
        return res.status(403).json({ error: "Admin access required" });
      }

      const validatedData = insertSchoolUserSchema.parse({
        ...req.body,
        schoolId: schoolUser.schoolId,
      });
      const newUser = await storage.createSchoolUser(validatedData);
      res.status(201).json(newUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating school user:", error);
      res.status(500).json({ error: "Failed to create school user" });
    }
  });

  app.get("/api/analytics/top-items-by-school", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const data = await storage.getTopClickedItemsBySchool(limit);
      res.json(data);
    } catch (error) {
      console.error("Error fetching top items by school:", error);
      res.status(500).json({ error: "Failed to fetch data" });
    }
  });

  app.get("/api/analytics/top-items-by-region", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const data = await storage.getTopClickedItemsByRegion(limit);
      res.json(data);
    } catch (error) {
      console.error("Error fetching top items by region:", error);
      res.status(500).json({ error: "Failed to fetch data" });
    }
  });

  app.get("/api/analytics/grade-engagement", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 20;
      const data = await storage.getGradeEngagement(limit);
      res.json(data);
    } catch (error) {
      console.error("Error fetching grade engagement:", error);
      res.status(500).json({ error: "Failed to fetch data" });
    }
  });

  app.get("/api/brands/dashboard", async (req, res) => {
    try {
      const data = await storage.getBrandsDashboard();
      res.json(data);
    } catch (error) {
      console.error("Error fetching brands dashboard:", error);
      res.status(500).json({ error: "Failed to fetch dashboard data" });
    }
  });

  return httpServer;
}
