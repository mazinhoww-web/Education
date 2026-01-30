import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import {
  schools,
  grades,
  materialCategories,
  materialLists,
  materialItems,
} from "@shared/schema";
import { readFileSync } from "fs";
import { parse } from "csv-parse/sync";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

async function seedGrades() {
  console.log("Seeding grades...");
  
  const gradeData = [
    { name: "infantil-1", displayName: "Infantil 1", order: 1, educationLevel: "Educação Infantil" },
    { name: "infantil-2", displayName: "Infantil 2", order: 2, educationLevel: "Educação Infantil" },
    { name: "infantil-3", displayName: "Infantil 3", order: 3, educationLevel: "Educação Infantil" },
    { name: "infantil-4", displayName: "Infantil 4", order: 4, educationLevel: "Educação Infantil" },
    { name: "infantil-5", displayName: "Infantil 5", order: 5, educationLevel: "Educação Infantil" },
    { name: "1-ano", displayName: "1º Ano", order: 6, educationLevel: "Ensino Fundamental I" },
    { name: "2-ano", displayName: "2º Ano", order: 7, educationLevel: "Ensino Fundamental I" },
    { name: "3-ano", displayName: "3º Ano", order: 8, educationLevel: "Ensino Fundamental I" },
    { name: "4-ano", displayName: "4º Ano", order: 9, educationLevel: "Ensino Fundamental I" },
    { name: "5-ano", displayName: "5º Ano", order: 10, educationLevel: "Ensino Fundamental I" },
    { name: "6-ano", displayName: "6º Ano", order: 11, educationLevel: "Ensino Fundamental II" },
    { name: "7-ano", displayName: "7º Ano", order: 12, educationLevel: "Ensino Fundamental II" },
    { name: "8-ano", displayName: "8º Ano", order: 13, educationLevel: "Ensino Fundamental II" },
    { name: "9-ano", displayName: "9º Ano", order: 14, educationLevel: "Ensino Fundamental II" },
    { name: "1-serie", displayName: "1ª Série", order: 15, educationLevel: "Ensino Médio" },
    { name: "2-serie", displayName: "2ª Série", order: 16, educationLevel: "Ensino Médio" },
    { name: "3-serie", displayName: "3ª Série", order: 17, educationLevel: "Ensino Médio" },
  ];

  await db.insert(grades).values(gradeData).onConflictDoNothing();
  console.log(`✓ Seeded ${gradeData.length} grades`);
}

async function seedCategories() {
  console.log("Seeding material categories...");
  
  const categoryData = [
    { name: "papelaria", displayName: "Papelaria", icon: "pen", order: 1 },
    { name: "cadernos", displayName: "Cadernos", icon: "book", order: 2 },
    { name: "arte", displayName: "Material de Arte", icon: "palette", order: 3 },
    { name: "higiene", displayName: "Higiene e Limpeza", icon: "spray-can", order: 4 },
    { name: "uniforme", displayName: "Uniforme", icon: "shirt", order: 5 },
    { name: "tecnologia", displayName: "Tecnologia", icon: "laptop", order: 6 },
    { name: "livros", displayName: "Livros e Apostilas", icon: "book-open", order: 7 },
    { name: "outros", displayName: "Outros", icon: "package", order: 8 },
  ];

  await db.insert(materialCategories).values(categoryData).onConflictDoNothing();
  console.log(`✓ Seeded ${categoryData.length} categories`);
}

async function seedExampleSchools() {
  console.log("Seeding example schools...");
  
  const schoolData = [
    {
      name: "Colégio Exemplo São Paulo",
      slug: slugify("Colégio Exemplo São Paulo"),
      cep: "01310-100",
      address: "Av. Paulista, 1000",
      city: "São Paulo",
      state: "SP",
      region: "Sudeste",
      phone: "(11) 3000-0000",
      email: "contato@exemplosp.edu.br",
      website: "https://www.exemplosp.edu.br",
      isActive: true,
    },
    {
      name: "Escola Estadual Dom Pedro II",
      slug: slugify("Escola Estadual Dom Pedro II"),
      cep: "01311-200",
      address: "Rua Augusta, 500",
      city: "São Paulo",
      state: "SP",
      region: "Sudeste",
      phone: "(11) 3100-0000",
      email: "dompedro@escola.sp.gov.br",
      website: null,
      isActive: true,
    },
    {
      name: "Instituto Educacional Rio",
      slug: slugify("Instituto Educacional Rio"),
      cep: "20040-020",
      address: "Av. Rio Branco, 156",
      city: "Rio de Janeiro",
      state: "RJ",
      region: "Sudeste",
      phone: "(21) 2200-0000",
      email: "contato@iedulrio.com.br",
      website: "https://www.iedulrio.com.br",
      isActive: true,
    },
    {
      name: "Colégio Horizonte",
      slug: slugify("Colégio Horizonte"),
      cep: "30130-010",
      address: "Av. Afonso Pena, 1234",
      city: "Belo Horizonte",
      state: "MG",
      region: "Sudeste",
      phone: "(31) 3300-0000",
      email: "secretaria@horizonte.edu.br",
      website: "https://www.horizonte.edu.br",
      isActive: true,
    },
    {
      name: "Escola Municipal Estrela do Sul",
      slug: slugify("Escola Municipal Estrela do Sul"),
      cep: "88010-400",
      address: "Rua Felipe Schmidt, 300",
      city: "Florianópolis",
      state: "SC",
      region: "Sul",
      phone: "(48) 3400-0000",
      email: "estrela@pmf.sc.gov.br",
      website: null,
      isActive: true,
    },
  ];

  const insertedSchools = await db.insert(schools).values(schoolData).returning();
  console.log(`✓ Seeded ${insertedSchools.length} example schools`);

  return insertedSchools;
}

async function seedExampleMaterialLists(insertedSchools: any[], insertedGrades: any[]) {
  console.log("Seeding example material lists...");
  
  const currentYear = new Date().getFullYear();
  
  const school1 = insertedSchools[0];
  const grade1Ano = insertedGrades.find(g => g.name === "1-ano");
  const gradeInfantil4 = insertedGrades.find(g => g.name === "infantil-4");

  if (!school1 || !grade1Ano || !gradeInfantil4) {
    console.log("⚠ Could not find required data for material lists");
    return;
  }

  const list1 = await db.insert(materialLists).values({
    schoolId: school1.id,
    gradeId: grade1Ano.id,
    year: currentYear,
    version: 1,
    title: "Lista de Materiais 1º Ano 2025",
    description: "Lista completa para o 1º ano do Ensino Fundamental",
    isActive: true,
    publishedAt: new Date(),
  }).returning();

  const categorias = await db.select().from(materialCategories);
  const papelaria = categorias.find(c => c.name === "papelaria");
  const cadernos = categorias.find(c => c.name === "cadernos");
  const arte = categorias.find(c => c.name === "arte");
  const higiene = categorias.find(c => c.name === "higiene");

  const itemsData = [
    {
      materialListId: list1[0].id,
      categoryId: cadernos?.id,
      name: "Caderno brochura 48 folhas",
      description: "Caderno capa dura, 48 folhas",
      quantity: 4,
      unit: "un",
      estimatedPrice: "12.90",
      order: 1,
    },
    {
      materialListId: list1[0].id,
      categoryId: papelaria?.id,
      name: "Lápis de escrever nº 2",
      quantity: 6,
      unit: "un",
      estimatedPrice: "1.50",
      order: 2,
    },
    {
      materialListId: list1[0].id,
      categoryId: papelaria?.id,
      name: "Borracha branca",
      quantity: 2,
      unit: "un",
      estimatedPrice: "2.00",
      order: 3,
    },
    {
      materialListId: list1[0].id,
      categoryId: papelaria?.id,
      name: "Apontador com depósito",
      quantity: 1,
      unit: "un",
      estimatedPrice: "3.50",
      order: 4,
    },
    {
      materialListId: list1[0].id,
      categoryId: arte?.id,
      name: "Caixa de lápis de cor 12 cores",
      quantity: 1,
      unit: "cx",
      estimatedPrice: "15.90",
      order: 5,
    },
    {
      materialListId: list1[0].id,
      categoryId: arte?.id,
      name: "Giz de cera 12 cores",
      quantity: 1,
      unit: "cx",
      estimatedPrice: "8.90",
      order: 6,
    },
    {
      materialListId: list1[0].id,
      categoryId: papelaria?.id,
      name: "Cola branca 90g",
      quantity: 2,
      unit: "un",
      estimatedPrice: "4.50",
      order: 7,
    },
    {
      materialListId: list1[0].id,
      categoryId: papelaria?.id,
      name: "Tesoura sem ponta",
      quantity: 1,
      unit: "un",
      estimatedPrice: "8.00",
      order: 8,
    },
    {
      materialListId: list1[0].id,
      categoryId: higiene?.id,
      name: "Papel higiênico (pacote com 4 rolos)",
      quantity: 2,
      unit: "pct",
      estimatedPrice: "12.00",
      isOptional: true,
      order: 9,
    },
    {
      materialListId: list1[0].id,
      categoryId: higiene?.id,
      name: "Álcool em gel 70% 500ml",
      quantity: 1,
      unit: "un",
      estimatedPrice: "15.00",
      isOptional: true,
      order: 10,
    },
  ];

  await db.insert(materialItems).values(itemsData);
  console.log(`✓ Seeded example material list with ${itemsData.length} items`);
}

export async function importSchoolsFromCSV(csvPath: string) {
  console.log(`Importing schools from ${csvPath}...`);
  
  try {
    const fileContent = readFileSync(csvPath, 'utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    console.log(`Found ${records.length} schools in CSV`);

    const schoolsToImport = records
      .map((record: any) => {
        const name = record.name || record.nome || record.escola || "";
        const cepRaw = record.cep || record.zipcode || "";
        const cep = cepRaw.replace(/\D/g, "");
        const state = (record.state || record.estado || record.uf || "").toUpperCase().substring(0, 2);
        const city = record.city || record.cidade || record["município"] || record.municipio || "";
        const address = record.address || record.endereco || record["endereço"] || "";
        
        if (!name || name.length < 3 || !cep || cep.length < 5 || !state || state.length !== 2) {
          return null;
        }
        
        return {
          name: name.trim(),
          slug: slugify(name),
          cep: cep.length === 8 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep,
          address: address.trim(),
          city: city.trim(),
          state: state,
          region: record.region || record.regiao || null,
          phone: record.phone || record.telefone || null,
          email: record.email || null,
          website: record.website || record.site || null,
          isActive: true,
        };
      })
      .filter((s: any) => s !== null);

    console.log(`Valid schools to import: ${schoolsToImport.length}`);

    const batchSize = 500;
    let imported = 0;
    let errors = 0;

    for (let i = 0; i < schoolsToImport.length; i += batchSize) {
      const batch = schoolsToImport.slice(i, i + batchSize);
      try {
        await db.insert(schools).values(batch).onConflictDoNothing();
        imported += batch.length;
      } catch (err) {
        errors += batch.length;
        console.error(`Error in batch ${i}-${i + batchSize}:`, err);
      }
      if (imported % 5000 === 0 || i + batchSize >= schoolsToImport.length) {
        console.log(`Imported ${imported}/${schoolsToImport.length} schools... (errors: ${errors})`);
      }
    }

    console.log(`✓ Successfully imported ${imported} schools from CSV (${errors} errors)`);
    return imported;
  } catch (error) {
    console.error("Error importing CSV:", error);
    throw error;
  }
}

async function main() {
  console.log("Starting seed process...");

  await seedGrades();
  const gradesResult = await db.select().from(grades);
  
  await seedCategories();
  
  const insertedSchools = await seedExampleSchools();
  
  await seedExampleMaterialLists(insertedSchools, gradesResult);

  console.log("\n✓ Seed completed successfully!");
  console.log("\nTo import schools from CSV, use:");
  console.log("  tsx server/seed.ts import path/to/schools.csv");
  
  await pool.end();
}

const args = process.argv.slice(2);
if (args[0] === "import" && args[1]) {
  importSchoolsFromCSV(args[1])
    .then(() => {
      console.log("Import completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Import failed:", error);
      process.exit(1);
    });
} else {
  main().catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
}
