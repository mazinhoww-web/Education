import { pgTable, text, serial, integer, timestamp, boolean, jsonb, decimal, varchar, index, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const schools = pgTable("schools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  cep: varchar("cep", { length: 9 }).notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  state: varchar("state", { length: 2 }).notNull(),
  region: varchar("region", { length: 50 }),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  website: text("website"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  cepIdx: index("schools_cep_idx").on(table.cep),
  cityIdx: index("schools_city_idx").on(table.city),
  stateIdx: index("schools_state_idx").on(table.state),
  regionIdx: index("schools_region_idx").on(table.region),
  nameIdx: index("schools_name_idx").on(table.name),
  schoolIdIdx: index("schools_id_active_idx").on(table.id, table.isActive),
}));

export const insertSchoolSchema = createInsertSchema(schools).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type School = typeof schools.$inferSelect;

export const grades = pgTable("grades", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  displayName: text("display_name").notNull(),
  order: integer("order").notNull(),
  educationLevel: varchar("education_level", { length: 50 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  orderIdx: index("grades_order_idx").on(table.order),
}));

export const insertGradeSchema = createInsertSchema(grades).omit({
  id: true,
  createdAt: true,
});
export type InsertGrade = z.infer<typeof insertGradeSchema>;
export type Grade = typeof grades.$inferSelect;

export const materialCategories = pgTable("material_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  icon: varchar("icon", { length: 50 }),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMaterialCategorySchema = createInsertSchema(materialCategories).omit({
  id: true,
  createdAt: true,
});
export type InsertMaterialCategory = z.infer<typeof insertMaterialCategorySchema>;
export type MaterialCategory = typeof materialCategories.$inferSelect;

export const materialLists = pgTable("material_lists", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  gradeId: integer("grade_id").notNull().references(() => grades.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  version: integer("version").notNull().default(1),
  title: text("title"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  isOfficial: boolean("is_official").notNull().default(false),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  schoolGradeIdx: index("material_lists_school_grade_idx").on(table.schoolId, table.gradeId),
  yearIdx: index("material_lists_year_idx").on(table.year),
  activeIdx: index("material_lists_active_idx").on(table.isActive),
  uniqueVersionIdx: uniqueIndex("material_lists_unique_version_idx").on(table.schoolId, table.gradeId, table.year, table.version),
  schoolIdIdx: index("material_lists_school_id_idx").on(table.schoolId),
  schoolActiveYearIdx: index("material_lists_school_active_year_idx").on(table.schoolId, table.isActive, table.year),
}));

export const insertMaterialListSchema = createInsertSchema(materialLists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertMaterialList = z.infer<typeof insertMaterialListSchema>;
export type MaterialList = typeof materialLists.$inferSelect;

export const materialItems = pgTable("material_items", {
  id: serial("id").primaryKey(),
  materialListId: integer("material_list_id").notNull().references(() => materialLists.id, { onDelete: "cascade" }),
  categoryId: integer("category_id").references(() => materialCategories.id),
  name: text("name").notNull(),
  brand: varchar("brand", { length: 100 }),
  description: text("description"),
  quantity: integer("quantity").notNull().default(1),
  unit: varchar("unit", { length: 50 }),
  estimatedPrice: decimal("estimated_price", { precision: 10, scale: 2 }),
  affiliateLink: text("affiliate_link"),
  affiliatePartner: varchar("affiliate_partner", { length: 100 }),
  order: integer("order").notNull().default(0),
  isOptional: boolean("is_optional").notNull().default(false),
  isSubstitutable: boolean("is_substitutable").notNull().default(true),
  isAvailable: boolean("is_available").notNull().default(true),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  listIdx: index("material_items_list_idx").on(table.materialListId),
  categoryIdx: index("material_items_category_idx").on(table.categoryId),
  orderIdx: index("material_items_order_idx").on(table.order),
  availableIdx: index("material_items_available_idx").on(table.isAvailable),
}));

export const insertMaterialItemSchema = createInsertSchema(materialItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertMaterialItem = z.infer<typeof insertMaterialItemSchema>;
export type MaterialItem = typeof materialItems.$inferSelect;

export const purchaseEvents = pgTable("purchase_events", {
  id: serial("id").primaryKey(),
  materialItemId: integer("material_item_id").references(() => materialItems.id, { onDelete: "set null" }),
  schoolId: integer("school_id").references(() => schools.id, { onDelete: "set null" }),
  gradeId: integer("grade_id").references(() => grades.id, { onDelete: "set null" }),
  itemName: text("item_name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  price: decimal("price", { precision: 10, scale: 2 }),
  affiliatePartner: varchar("affiliate_partner", { length: 100 }),
  sessionId: varchar("session_id", { length: 255 }),
  userId: varchar("user_id", { length: 255 }),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  schoolIdx: index("purchase_events_school_idx").on(table.schoolId),
  gradeIdx: index("purchase_events_grade_idx").on(table.gradeId),
  dateIdx: index("purchase_events_date_idx").on(table.createdAt),
  itemIdx: index("purchase_events_item_idx").on(table.materialItemId),
}));

export const insertPurchaseEventSchema = createInsertSchema(purchaseEvents).omit({
  id: true,
  createdAt: true,
});
export type InsertPurchaseEvent = z.infer<typeof insertPurchaseEventSchema>;
export type PurchaseEvent = typeof purchaseEvents.$inferSelect;

export const shareEvents = pgTable("share_events", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").references(() => schools.id, { onDelete: "set null" }),
  gradeId: integer("grade_id").references(() => grades.id, { onDelete: "set null" }),
  materialListId: integer("material_list_id").references(() => materialLists.id, { onDelete: "set null" }),
  shareMethod: varchar("share_method", { length: 50 }).notNull(),
  sessionId: varchar("session_id", { length: 255 }),
  userId: varchar("user_id", { length: 255 }),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  schoolIdx: index("share_events_school_idx").on(table.schoolId),
  dateIdx: index("share_events_date_idx").on(table.createdAt),
  methodIdx: index("share_events_method_idx").on(table.shareMethod),
}));

export const insertShareEventSchema = createInsertSchema(shareEvents).omit({
  id: true,
  createdAt: true,
});
export type InsertShareEvent = z.infer<typeof insertShareEventSchema>;
export type ShareEvent = typeof shareEvents.$inferSelect;

export const eventTypeEnum = ["search", "school_view", "list_view", "buy_click", "share", "cart_add", "cart_remove", "checkout_start"] as const;
export type EventType = typeof eventTypeEnum[number];

export const internalEvents = pgTable("internal_events", {
  id: serial("id").primaryKey(),
  eventType: varchar("event_type", { length: 50 }).notNull(),
  schoolId: integer("school_id").references(() => schools.id, { onDelete: "set null" }),
  gradeId: integer("grade_id").references(() => grades.id, { onDelete: "set null" }),
  materialItemId: integer("material_item_id").references(() => materialItems.id, { onDelete: "set null" }),
  materialListId: integer("material_list_id").references(() => materialLists.id, { onDelete: "set null" }),
  sessionId: varchar("session_id", { length: 255 }),
  userId: varchar("user_id", { length: 255 }),
  searchQuery: text("search_query"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  eventTypeIdx: index("internal_events_type_idx").on(table.eventType),
  schoolIdx: index("internal_events_school_idx").on(table.schoolId),
  sessionIdx: index("internal_events_session_idx").on(table.sessionId),
  dateIdx: index("internal_events_date_idx").on(table.createdAt),
}));

export const insertInternalEventSchema = createInsertSchema(internalEvents).omit({
  id: true,
  createdAt: true,
}).extend({
  eventType: z.enum(eventTypeEnum),
});
export type InsertInternalEvent = z.infer<typeof insertInternalEventSchema>;
export type InternalEvent = typeof internalEvents.$inferSelect;

export const substitutionRules = pgTable("substitution_rules", {
  id: serial("id").primaryKey(),
  materialItemId: integer("material_item_id").notNull().references(() => materialItems.id, { onDelete: "cascade" }),
  categoryId: integer("category_id").notNull().references(() => materialCategories.id, { onDelete: "cascade" }),
  priority: integer("priority").notNull().default(1),
  allowBrandChange: boolean("allow_brand_change").notNull().default(true),
  minPrice: decimal("min_price", { precision: 10, scale: 2 }),
  maxPrice: decimal("max_price", { precision: 10, scale: 2 }),
  requiredAttributes: jsonb("required_attributes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  itemIdx: index("substitution_rules_item_idx").on(table.materialItemId),
  categoryIdx: index("substitution_rules_category_idx").on(table.categoryId),
}));

export const insertSubstitutionRuleSchema = createInsertSchema(substitutionRules).omit({
  id: true,
  createdAt: true,
});
export type InsertSubstitutionRule = z.infer<typeof insertSubstitutionRuleSchema>;
export type SubstitutionRule = typeof substitutionRules.$inferSelect;

export const schoolUserRoleEnum = ["admin", "editor", "viewer"] as const;
export type SchoolUserRole = typeof schoolUserRoleEnum[number];

export const schoolUsers = pgTable("school_users", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull(),
  schoolId: integer("school_id").notNull().references(() => schools.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 50 }).notNull().default("viewer"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  userIdx: index("school_users_user_idx").on(table.userId),
  schoolIdx: index("school_users_school_idx").on(table.schoolId),
  uniqueUserSchool: uniqueIndex("school_users_unique_user_school").on(table.userId, table.schoolId),
}));

export const insertSchoolUserSchema = createInsertSchema(schoolUsers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  role: z.enum(schoolUserRoleEnum),
});
export type InsertSchoolUser = z.infer<typeof insertSchoolUserSchema>;
export type SchoolUser = typeof schoolUsers.$inferSelect;
