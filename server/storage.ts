import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq, and, sql, desc, asc, like, or, ilike, isNotNull } from "drizzle-orm";
import {
  schools,
  grades,
  materialCategories,
  materialLists,
  materialItems,
  purchaseEvents,
  shareEvents,
  internalEvents,
  substitutionRules,
  schoolUsers,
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
  type InternalEvent,
  type InsertInternalEvent,
  type SubstitutionRule,
  type InsertSubstitutionRule,
  type SchoolUser,
  type InsertSchoolUser,
} from "@shared/schema";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

export interface IStorage {
  getSchools(): Promise<School[]>;
  getSchoolsWithLists(): Promise<School[]>;
  getSchoolById(id: number): Promise<School | undefined>;
  getSchoolBySlug(slug: string): Promise<School | undefined>;
  searchSchools(query: string): Promise<School[]>;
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

  createInternalEvent(event: InsertInternalEvent): Promise<InternalEvent>;
  getInternalEvents(params: { eventType?: string; sessionId?: string; limit?: number }): Promise<InternalEvent[]>;

  createNewListVersion(schoolId: number, gradeId: number, year: number): Promise<MaterialList>;
  duplicateListToYear(listId: number, targetYear: number): Promise<MaterialList>;
  getListVersionHistory(schoolId: number, gradeId: number, year: number): Promise<MaterialList[]>;

  getSubstitutesForItem(itemId: number): Promise<MaterialItem[]>;
  createSubstitutionRule(rule: InsertSubstitutionRule): Promise<SubstitutionRule>;

  getSchoolUserByUserId(userId: string): Promise<SchoolUser | undefined>;
  getSchoolUsersBySchool(schoolId: number): Promise<SchoolUser[]>;
  createSchoolUser(user: InsertSchoolUser): Promise<SchoolUser>;
  getMaterialListsBySchool(schoolId: number, year: number): Promise<MaterialList[]>;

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

  getTopClickedItemsBySchool(limit?: number): Promise<{
    schoolId: number;
    schoolName: string;
    itemName: string;
    clicks: number;
  }[]>;

  getTopClickedItemsByRegion(limit?: number): Promise<{
    state: string;
    city: string;
    itemName: string;
    clicks: number;
  }[]>;

  getGradeEngagement(limit?: number): Promise<{
    gradeId: number;
    gradeName: string;
    educationLevel: string;
    totalEvents: number;
    buyClicks: number;
    cartAdds: number;
    shares: number;
  }[]>;

  getBrandsDashboard(): Promise<{
    totalDemand: number;
    topCategories: { categoryName: string; demand: number }[];
    demandByState: { state: string; demand: number }[];
    demandByEducationLevel: { level: string; demand: number }[];
    topItems: { itemName: string; brand: string | null; demand: number; avgPrice: string | null }[];
  }>;
}

export class DbStorage implements IStorage {
  async getSchools(): Promise<School[]> {
    return await db.select().from(schools).where(eq(schools.isActive, true));
  }

  async getSchoolsWithLists(): Promise<School[]> {
    const currentYear = new Date().getFullYear();
    const result = await db
      .selectDistinct({
        id: schools.id,
        name: schools.name,
        slug: schools.slug,
        cep: schools.cep,
        address: schools.address,
        city: schools.city,
        state: schools.state,
        region: schools.region,
        phone: schools.phone,
        email: schools.email,
        website: schools.website,
        isActive: schools.isActive,
        createdAt: schools.createdAt,
        updatedAt: schools.updatedAt,
      })
      .from(schools)
      .innerJoin(
        materialLists,
        and(
          eq(materialLists.schoolId, schools.id),
          eq(materialLists.isActive, true),
          eq(materialLists.year, currentYear)
        )
      )
      .where(eq(schools.isActive, true));
    return result;
  }

  async getSchoolById(id: number): Promise<School | undefined> {
    const result = await db.select().from(schools).where(eq(schools.id, id)).limit(1);
    return result[0];
  }

  async getSchoolBySlug(slug: string): Promise<School | undefined> {
    const result = await db.select().from(schools).where(eq(schools.slug, slug)).limit(1);
    return result[0];
  }

  async searchSchools(query: string): Promise<School[]> {
    const cleanQuery = query.trim();
    if (!cleanQuery) return [];

    const cleanCep = cleanQuery.replace(/\D/g, "");
    const isCepSearch = cleanCep.length >= 5;
    const isNameSearch = /[a-zA-ZÀ-ÿ]/.test(cleanQuery);

    // Combined search: both name/city AND CEP-like patterns
    const conditions = [];

    // CEP search
    if (cleanCep.length >= 5) {
      conditions.push(like(schools.cep, `${cleanCep.substring(0, 5)}%`));
    }

    // Name/City search (at least 2 characters)
    if (cleanQuery.length >= 2) {
      // Search in name
      conditions.push(ilike(schools.name, `%${cleanQuery}%`));
      // Search in city
      conditions.push(ilike(schools.city, `%${cleanQuery}%`));
      // Search in address
      conditions.push(ilike(schools.address, `%${cleanQuery}%`));
      // Search in region
      conditions.push(ilike(schools.region, `%${cleanQuery}%`));
    }

    if (conditions.length === 0) return [];

    // Build relevance ordering
    // Priority: exact match > starts with > contains
    const relevanceCase = sql`
      CASE 
        WHEN LOWER(${schools.name}) = LOWER(${cleanQuery}) THEN 0
        WHEN LOWER(${schools.name}) LIKE LOWER(${cleanQuery + '%'}) THEN 1
        WHEN LOWER(${schools.city}) = LOWER(${cleanQuery}) THEN 2
        WHEN LOWER(${schools.city}) LIKE LOWER(${cleanQuery + '%'}) THEN 3
        WHEN ${schools.cep} LIKE ${cleanCep + '%'} THEN 4
        ELSE 5
      END
    `;

    const result = await db
      .select()
      .from(schools)
      .where(
        and(
          eq(schools.isActive, true),
          or(...conditions)
        )
      )
      .orderBy(relevanceCase, schools.state, schools.city, schools.name)
      .limit(50);

    return result;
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

  async createInternalEvent(event: InsertInternalEvent): Promise<InternalEvent> {
    const result = await db.insert(internalEvents).values(event).returning();
    return result[0];
  }

  async getInternalEvents(params: { eventType?: string; sessionId?: string; limit?: number }): Promise<InternalEvent[]> {
    const conditions = [];
    if (params.eventType) {
      conditions.push(eq(internalEvents.eventType, params.eventType));
    }
    if (params.sessionId) {
      conditions.push(eq(internalEvents.sessionId, params.sessionId));
    }
    return await db
      .select()
      .from(internalEvents)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(internalEvents.createdAt))
      .limit(params.limit || 100);
  }

  async createNewListVersion(schoolId: number, gradeId: number, year: number): Promise<MaterialList> {
    const existingLists = await db
      .select()
      .from(materialLists)
      .where(
        and(
          eq(materialLists.schoolId, schoolId),
          eq(materialLists.gradeId, gradeId),
          eq(materialLists.year, year)
        )
      )
      .orderBy(desc(materialLists.version));

    const nextVersion = existingLists.length > 0 ? existingLists[0].version + 1 : 1;
    const activeList = existingLists.find(l => l.isActive);

    await db
      .update(materialLists)
      .set({ isActive: false, updatedAt: new Date() })
      .where(
        and(
          eq(materialLists.schoolId, schoolId),
          eq(materialLists.gradeId, gradeId),
          eq(materialLists.year, year),
          eq(materialLists.isActive, true)
        )
      );

    const newListResult = await db
      .insert(materialLists)
      .values({
        schoolId,
        gradeId,
        year,
        version: nextVersion,
        title: activeList?.title,
        description: activeList?.description,
        isActive: true,
        publishedAt: new Date(),
      })
      .returning();

    const newList = newListResult[0];

    if (activeList) {
      const existingItems = await db
        .select()
        .from(materialItems)
        .where(eq(materialItems.materialListId, activeList.id));

      if (existingItems.length > 0) {
        await db.insert(materialItems).values(
          existingItems.map(item => ({
            materialListId: newList.id,
            categoryId: item.categoryId,
            name: item.name,
            brand: item.brand,
            description: item.description,
            quantity: item.quantity,
            unit: item.unit,
            estimatedPrice: item.estimatedPrice,
            affiliateLink: item.affiliateLink,
            affiliatePartner: item.affiliatePartner,
            order: item.order,
            isOptional: item.isOptional,
            isSubstitutable: item.isSubstitutable,
            isAvailable: item.isAvailable,
            metadata: item.metadata,
          }))
        );
      }
    }

    return newList;
  }

  async duplicateListToYear(listId: number, targetYear: number): Promise<MaterialList> {
    const originalList = await this.getMaterialListById(listId);
    if (!originalList) throw new Error("List not found");

    const newListResult = await db
      .insert(materialLists)
      .values({
        schoolId: originalList.schoolId,
        gradeId: originalList.gradeId,
        year: targetYear,
        version: 1,
        title: originalList.title ? `${originalList.title} (Cópia)` : null,
        description: originalList.description,
        isActive: false, // Start inactive
        publishedAt: new Date(),
      })
      .returning();

    const newList = newListResult[0];

    const existingItems = await db
      .select()
      .from(materialItems)
      .where(eq(materialItems.materialListId, listId));

    if (existingItems.length > 0) {
      await db.insert(materialItems).values(
        existingItems.map(item => ({
          materialListId: newList.id,
          categoryId: item.categoryId,
          name: item.name,
          brand: item.brand,
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          estimatedPrice: item.estimatedPrice,
          affiliateLink: item.affiliateLink,
          affiliatePartner: item.affiliatePartner,
          order: item.order,
          isOptional: item.isOptional,
          isSubstitutable: item.isSubstitutable,
          isAvailable: item.isAvailable,
          metadata: item.metadata,
        }))
      );
    }

    return newList;
  }

  async getListVersionHistory(schoolId: number, gradeId: number, year: number): Promise<MaterialList[]> {
    return await db
      .select()
      .from(materialLists)
      .where(
        and(
          eq(materialLists.schoolId, schoolId),
          eq(materialLists.gradeId, gradeId),
          eq(materialLists.year, year)
        )
      )
      .orderBy(desc(materialLists.version));
  }

  async getSubstitutesForItem(itemId: number): Promise<MaterialItem[]> {
    const item = await db.select().from(materialItems).where(eq(materialItems.id, itemId)).limit(1);
    if (!item[0] || !item[0].isSubstitutable) {
      return [];
    }

    const rules = await db
      .select()
      .from(substitutionRules)
      .where(eq(substitutionRules.materialItemId, itemId))
      .orderBy(asc(substitutionRules.priority));

    if (rules.length > 0) {
      const allSubstitutes: MaterialItem[] = [];

      for (const rule of rules) {
        const conditions = [
          eq(materialItems.categoryId, rule.categoryId),
          eq(materialItems.isAvailable, true),
          sql`${materialItems.id} != ${itemId}`,
        ];

        if (rule.minPrice) {
          conditions.push(sql`${materialItems.estimatedPrice} >= ${rule.minPrice}`);
        }
        if (rule.maxPrice) {
          conditions.push(sql`${materialItems.estimatedPrice} <= ${rule.maxPrice}`);
        }
        if (!rule.allowBrandChange && item[0].brand) {
          conditions.push(eq(materialItems.brand, item[0].brand));
        }

        const ruleSubstitutes = await db
          .select()
          .from(materialItems)
          .where(and(...conditions))
          .orderBy(asc(materialItems.estimatedPrice))
          .limit(3);

        allSubstitutes.push(...ruleSubstitutes);
      }

      const uniqueSubstitutes = allSubstitutes.filter(
        (sub, idx, arr) => arr.findIndex(s => s.id === sub.id) === idx
      );
      return uniqueSubstitutes.slice(0, 5);
    }

    if (!item[0].categoryId) {
      return [];
    }

    const substitutes = await db
      .select()
      .from(materialItems)
      .where(
        and(
          eq(materialItems.categoryId, item[0].categoryId),
          eq(materialItems.isAvailable, true),
          sql`${materialItems.id} != ${itemId}`
        )
      )
      .orderBy(asc(materialItems.estimatedPrice))
      .limit(5);

    return substitutes;
  }

  async createSubstitutionRule(rule: InsertSubstitutionRule): Promise<SubstitutionRule> {
    const result = await db.insert(substitutionRules).values(rule).returning();
    return result[0];
  }

  async getSchoolUserByUserId(userId: string): Promise<SchoolUser | undefined> {
    const result = await db
      .select()
      .from(schoolUsers)
      .where(and(eq(schoolUsers.userId, userId), eq(schoolUsers.isActive, true)))
      .limit(1);
    return result[0];
  }

  async getSchoolUsersBySchool(schoolId: number): Promise<SchoolUser[]> {
    return await db
      .select()
      .from(schoolUsers)
      .where(and(eq(schoolUsers.schoolId, schoolId), eq(schoolUsers.isActive, true)));
  }

  async createSchoolUser(user: InsertSchoolUser): Promise<SchoolUser> {
    const result = await db.insert(schoolUsers).values(user).returning();
    return result[0];
  }

  async getMaterialListsBySchool(schoolId: number, year: number): Promise<MaterialList[]> {
    return await db
      .select()
      .from(materialLists)
      .where(
        and(
          eq(materialLists.schoolId, schoolId),
          eq(materialLists.year, year)
        )
      )
      .orderBy(desc(materialLists.isActive), desc(materialLists.version));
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

  async getTopClickedItemsBySchool(limit: number = 20): Promise<{
    schoolId: number;
    schoolName: string;
    itemName: string;
    clicks: number;
  }[]> {
    const result = await db
      .select({
        schoolId: schools.id,
        schoolName: schools.name,
        itemName: materialItems.name,
        clicks: sql<number>`cast(count(*) as int)`,
      })
      .from(internalEvents)
      .innerJoin(schools, eq(internalEvents.schoolId, schools.id))
      .innerJoin(materialItems, eq(internalEvents.materialItemId, materialItems.id))
      .where(eq(internalEvents.eventType, "buy_click"))
      .groupBy(schools.id, schools.name, materialItems.name)
      .orderBy(desc(sql`count(*)`))
      .limit(limit);

    return result.map(r => ({
      schoolId: r.schoolId,
      schoolName: r.schoolName,
      itemName: r.itemName,
      clicks: r.clicks,
    }));
  }

  async getTopClickedItemsByRegion(limit: number = 20): Promise<{
    state: string;
    city: string;
    itemName: string;
    clicks: number;
  }[]> {
    const result = await db
      .select({
        state: schools.state,
        city: schools.city,
        itemName: materialItems.name,
        clicks: sql<number>`cast(count(*) as int)`,
      })
      .from(internalEvents)
      .innerJoin(schools, eq(internalEvents.schoolId, schools.id))
      .innerJoin(materialItems, eq(internalEvents.materialItemId, materialItems.id))
      .where(eq(internalEvents.eventType, "buy_click"))
      .groupBy(schools.state, schools.city, materialItems.name)
      .orderBy(desc(sql`count(*)`))
      .limit(limit);

    return result.map(r => ({
      state: r.state,
      city: r.city,
      itemName: r.itemName,
      clicks: r.clicks,
    }));
  }

  async getGradeEngagement(limit: number = 20): Promise<{
    gradeId: number;
    gradeName: string;
    educationLevel: string;
    totalEvents: number;
    buyClicks: number;
    cartAdds: number;
    shares: number;
  }[]> {
    const result = await db
      .select({
        gradeId: grades.id,
        gradeName: grades.displayName,
        educationLevel: grades.educationLevel,
        totalEvents: sql<number>`cast(count(*) as int)`,
        buyClicks: sql<number>`cast(sum(case when ${internalEvents.eventType} = 'buy_click' then 1 else 0 end) as int)`,
        cartAdds: sql<number>`cast(sum(case when ${internalEvents.eventType} = 'cart_add' then 1 else 0 end) as int)`,
        shares: sql<number>`cast(sum(case when ${internalEvents.eventType} = 'share' then 1 else 0 end) as int)`,
      })
      .from(internalEvents)
      .innerJoin(grades, eq(internalEvents.gradeId, grades.id))
      .groupBy(grades.id, grades.displayName, grades.educationLevel)
      .orderBy(desc(sql`count(*)`))
      .limit(limit);

    return result.map(r => ({
      gradeId: r.gradeId,
      gradeName: r.gradeName,
      educationLevel: r.educationLevel,
      totalEvents: r.totalEvents,
      buyClicks: r.buyClicks,
      cartAdds: r.cartAdds,
      shares: r.shares,
    }));
  }

  async getBrandsDashboard(): Promise<{
    totalDemand: number;
    topCategories: { categoryName: string; demand: number }[];
    demandByState: { state: string; demand: number }[];
    demandByEducationLevel: { level: string; demand: number }[];
    topItems: { itemName: string; brand: string | null; demand: number; avgPrice: string | null }[];
  }> {
    const totalDemandResult = await db
      .select({ count: sql<number>`cast(count(*) as int)` })
      .from(internalEvents)
      .where(or(
        eq(internalEvents.eventType, "buy_click"),
        eq(internalEvents.eventType, "cart_add")
      ));

    const topCategoriesResult = await db
      .select({
        categoryName: materialCategories.displayName,
        demand: sql<number>`cast(count(*) as int)`,
      })
      .from(internalEvents)
      .innerJoin(materialItems, eq(internalEvents.materialItemId, materialItems.id))
      .innerJoin(materialCategories, eq(materialItems.categoryId, materialCategories.id))
      .where(or(
        eq(internalEvents.eventType, "buy_click"),
        eq(internalEvents.eventType, "cart_add")
      ))
      .groupBy(materialCategories.displayName)
      .orderBy(desc(sql`count(*)`))
      .limit(10);

    const demandByStateResult = await db
      .select({
        state: schools.state,
        demand: sql<number>`cast(count(*) as int)`,
      })
      .from(internalEvents)
      .innerJoin(schools, eq(internalEvents.schoolId, schools.id))
      .where(or(
        eq(internalEvents.eventType, "buy_click"),
        eq(internalEvents.eventType, "cart_add")
      ))
      .groupBy(schools.state)
      .orderBy(desc(sql`count(*)`));

    const demandByLevelResult = await db
      .select({
        level: grades.educationLevel,
        demand: sql<number>`cast(count(*) as int)`,
      })
      .from(internalEvents)
      .innerJoin(grades, eq(internalEvents.gradeId, grades.id))
      .where(or(
        eq(internalEvents.eventType, "buy_click"),
        eq(internalEvents.eventType, "cart_add")
      ))
      .groupBy(grades.educationLevel)
      .orderBy(desc(sql`count(*)`));

    const topItemsResult = await db
      .select({
        itemName: materialItems.name,
        brand: materialItems.brand,
        demand: sql<number>`cast(count(*) as int)`,
        avgPrice: sql<string>`round(avg(${materialItems.estimatedPrice}::numeric), 2)::text`,
      })
      .from(internalEvents)
      .innerJoin(materialItems, eq(internalEvents.materialItemId, materialItems.id))
      .where(or(
        eq(internalEvents.eventType, "buy_click"),
        eq(internalEvents.eventType, "cart_add")
      ))
      .groupBy(materialItems.name, materialItems.brand)
      .orderBy(desc(sql`count(*)`))
      .limit(20);

    return {
      totalDemand: totalDemandResult[0]?.count || 0,
      topCategories: topCategoriesResult.map(r => ({
        categoryName: r.categoryName,
        demand: r.demand,
      })),
      demandByState: demandByStateResult.map(r => ({
        state: r.state,
        demand: r.demand,
      })),
      demandByEducationLevel: demandByLevelResult.map(r => ({
        level: r.level,
        demand: r.demand,
      })),
      topItems: topItemsResult.map(r => ({
        itemName: r.itemName,
        brand: r.brand,
        demand: r.demand,
        avgPrice: r.avgPrice,
      })),
    };
  }
}

export const storage = new DbStorage();
