import type { Express } from "express";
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
} from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/schools", async (req, res) => {
    try {
      const schools = await storage.getSchools();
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
      const schools = await storage.searchSchools(query);
      res.json(schools);
    } catch (error) {
      console.error("Error searching schools:", error);
      res.status(500).json({ error: "Failed to search schools" });
    }
  });

  app.get("/api/schools/:slug", async (req, res) => {
    try {
      const { slug } = req.params;
      const school = await storage.getSchoolBySlug(slug);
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
      const grades = await storage.getGrades();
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
      const categories = await storage.getMaterialCategories();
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
        return res.status(404).json({ error: "Material list not found" });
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

  return httpServer;
}
