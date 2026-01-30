import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq, and, sql, desc, asc, like, inArray } from "drizzle-orm";
import {
  schools,
  grades,
  materialCategories,
  materialLists,
  materialItems,
  purchaseEvents,
  shareEvents,
  type School,
  type InsertSchool,
  type Grade,
  type InsertGrade,
  type MaterialCategory,
  type InsertMaterialCategory,
  type MaterialList,
  type InsertMaterialList,
  type MaterialItem,
  type InsertMaterialItem,
  type PurchaseEvent,
  type InsertPurchaseEvent,
  type ShareEvent,
  type InsertShareEvent,
} from "@shared/schema";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

export interface IStorage {
  getSchools(): Promise<School[]>;
  getSchoolById(id: number): Promise<School | undefined>;
  getSchoolBySlug(slug: string): Promise<School | undefined>;
  searchSchoolsByCep(cep: string): Promise<School[]>;
  createSchool(school: InsertSchool): Promise<School>;
  updateSchool(id: number, school: Partial<InsertSchool>): Promise<School | undefined>;
  
  getGrades(): Promise<Grade[]>;
  getGradeById(id: number): Promise<Grade | undefined>;
  createGrade(grade: InsertGrade): Promise<Grade>;
  
  getMaterialCategories(): Promise<MaterialCategory[]>;
  createMaterialCategory(category: InsertMaterialCategory): Promise<MaterialCategory>;
  
  getMaterialList(schoolId: number, gradeId: number, year: number): Promise<(MaterialList & { items: MaterialItem[] }) | undefined>;
  getMaterialListById(id: number): Promise<MaterialList | undefined>;
  createMaterialList(list: InsertMaterialList): Promise<MaterialList>;
  updateMaterialList(id: number, list: Partial<InsertMaterialList>): Promise<MaterialList | undefined>;
  
  getMaterialItemsByListId(listId: number): Promise<MaterialItem[]>;
  createMaterialItem(item: InsertMaterialItem): Promise<MaterialItem>;
  updateMaterialItem(id: number, item: Partial<InsertMaterialItem>): Promise<MaterialItem | undefined>;
  deleteMaterialItem(id: number): Promise<void>;
  
  createPurchaseEvent(event: InsertPurchaseEvent): Promise<PurchaseEvent>;
  createShareEvent(event: InsertShareEvent): Promise<ShareEvent>;
  
  getMetrics(params: {
    schoolId?: number;
    gradeId?: number;
    startDate?: Date;
    endDate?: Date;
  }): Promise<{
    totalPurchases: number;
    totalShares: number;
    topItems: { itemName: string; count: number }[];
    purchasesBySchool: { schoolId: number; schoolName: string; count: number }[];
  }>;
}

export class DbStorage implements IStorage {
  async getSchools(): Promise<School[]> {
    return await db.select().from(schools).where(eq(schools.isActive, true));
  }

  async getSchoolById(id: number): Promise<School | undefined> {
    const result = await db.select().from(schools).where(eq(schools.id, id)).limit(1);
    return result[0];
  }

  async getSchoolBySlug(slug: string): Promise<School | undefined> {
    const result = await db.select().from(schools).where(eq(schools.slug, slug)).limit(1);
    return result[0];
  }

  async searchSchoolsByCep(cep: string): Promise<School[]> {
    const cleanCep = cep.replace(/\D/g, "");
    return await db.select().from(schools).where(
      and(
        like(schools.cep, `${cleanCep}%`),
        eq(schools.isActive, true)
      )
    );
  }

  async createSchool(school: InsertSchool): Promise<School> {
    const result = await db.insert(schools).values(school).returning();
    return result[0];
  }

  async updateSchool(id: number, school: Partial<InsertSchool>): Promise<School | undefined> {
    const result = await db
      .update(schools)
      .set({ ...school, updatedAt: new Date() })
      .where(eq(schools.id, id))
      .returning();
    return result[0];
  }

  async getGrades(): Promise<Grade[]> {
    return await db.select().from(grades).orderBy(asc(grades.order));
  }

  async getGradeById(id: number): Promise<Grade | undefined> {
    const result = await db.select().from(grades).where(eq(grades.id, id)).limit(1);
    return result[0];
  }

  async createGrade(grade: InsertGrade): Promise<Grade> {
    const result = await db.insert(grades).values(grade).returning();
    return result[0];
  }

  async getMaterialCategories(): Promise<MaterialCategory[]> {
    return await db.select().from(materialCategories).orderBy(asc(materialCategories.order));
  }

  async createMaterialCategory(category: InsertMaterialCategory): Promise<MaterialCategory> {
    const result = await db.insert(materialCategories).values(category).returning();
    return result[0];
  }

  async getMaterialList(schoolId: number, gradeId: number, year: number): Promise<(MaterialList & { items: MaterialItem[] }) | undefined> {
    const listResult = await db
      .select()
      .from(materialLists)
      .where(
        and(
          eq(materialLists.schoolId, schoolId),
          eq(materialLists.gradeId, gradeId),
          eq(materialLists.year, year),
          eq(materialLists.isActive, true)
        )
      )
      .orderBy(desc(materialLists.version))
      .limit(1);

    if (!listResult[0]) return undefined;

    const items = await this.getMaterialItemsByListId(listResult[0].id);
    return { ...listResult[0], items };
  }

  async getMaterialListById(id: number): Promise<MaterialList | undefined> {
    const result = await db.select().from(materialLists).where(eq(materialLists.id, id)).limit(1);
    return result[0];
  }

  async createMaterialList(list: InsertMaterialList): Promise<MaterialList> {
    const result = await db.insert(materialLists).values(list).returning();
    return result[0];
  }

  async updateMaterialList(id: number, list: Partial<InsertMaterialList>): Promise<MaterialList | undefined> {
    const result = await db
      .update(materialLists)
      .set({ ...list, updatedAt: new Date() })
      .where(eq(materialLists.id, id))
      .returning();
    return result[0];
  }

  async getMaterialItemsByListId(listId: number): Promise<MaterialItem[]> {
    return await db
      .select()
      .from(materialItems)
      .where(eq(materialItems.materialListId, listId))
      .orderBy(asc(materialItems.order));
  }

  async createMaterialItem(item: InsertMaterialItem): Promise<MaterialItem> {
    const result = await db.insert(materialItems).values(item).returning();
    return result[0];
  }

  async updateMaterialItem(id: number, item: Partial<InsertMaterialItem>): Promise<MaterialItem | undefined> {
    const result = await db
      .update(materialItems)
      .set({ ...item, updatedAt: new Date() })
      .where(eq(materialItems.id, id))
      .returning();
    return result[0];
  }

  async deleteMaterialItem(id: number): Promise<void> {
    await db.delete(materialItems).where(eq(materialItems.id, id));
  }

  async createPurchaseEvent(event: InsertPurchaseEvent): Promise<PurchaseEvent> {
    const result = await db.insert(purchaseEvents).values(event).returning();
    return result[0];
  }

  async createShareEvent(event: InsertShareEvent): Promise<ShareEvent> {
    const result = await db.insert(shareEvents).values(event).returning();
    return result[0];
  }

  async getMetrics(params: {
    schoolId?: number;
    gradeId?: number;
    startDate?: Date;
    endDate?: Date;
  }): Promise<{
    totalPurchases: number;
    totalShares: number;
    topItems: { itemName: string; count: number }[];
    purchasesBySchool: { schoolId: number; schoolName: string; count: number }[];
  }> {
    const conditions = [];
    
    if (params.schoolId) {
      conditions.push(eq(purchaseEvents.schoolId, params.schoolId));
    }
    if (params.gradeId) {
      conditions.push(eq(purchaseEvents.gradeId, params.gradeId));
    }

    const purchaseCount = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(purchaseEvents)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    const shareConditions = [];
    if (params.schoolId) {
      shareConditions.push(eq(shareEvents.schoolId, params.schoolId));
    }
    if (params.gradeId) {
      shareConditions.push(eq(shareEvents.gradeId, params.gradeId));
    }

    const shareCount = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(shareEvents)
      .where(shareConditions.length > 0 ? and(...shareConditions) : undefined);

    const topItemsResult = await db
      .select({
        itemName: purchaseEvents.itemName,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(purchaseEvents)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(purchaseEvents.itemName)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    const purchasesBySchoolResult = await db
      .select({
        schoolId: purchaseEvents.schoolId,
        schoolName: schools.name,
        count: sql<number>`cast(count(*) as int)`,
      })
      .from(purchaseEvents)
      .leftJoin(schools, eq(purchaseEvents.schoolId, schools.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(purchaseEvents.schoolId, schools.name)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    return {
      totalPurchases: purchaseCount[0]?.count || 0,
      totalShares: shareCount[0]?.count || 0,
      topItems: topItemsResult.map(r => ({ itemName: r.itemName, count: r.count })),
      purchasesBySchool: purchasesBySchoolResult
        .filter(r => r.schoolId !== null && r.schoolName !== null)
        .map(r => ({
          schoolId: r.schoolId!,
          schoolName: r.schoolName!,
          count: r.count,
        })),
    };
  }
}

export const storage = new DbStorage();
