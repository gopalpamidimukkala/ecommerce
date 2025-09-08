import { prismaClient } from "@repo/db";

export const AdminTaxonomyService = {

  // ------- Sports -------
  listSports() {
    return prismaClient.sport.findMany({ orderBy: { name: "asc" } });
  },
  createSport(data: { name: string; slug: string }) {
    return prismaClient.sport.create({ data });
  },
  updateSport(id: string, data: Partial<{ name: string; slug: string }>) {
    return prismaClient.sport.update({ where: { id }, data });
  },
  deleteSport(id: string) {
    return prismaClient.sport.delete({ where: { id } });
  },

  // ------- Categories (belong to sport) -------
  listCategories(sportId?: string) {
    return prismaClient.category.findMany({
      where: sportId ? { sportId } : undefined,
      orderBy: { name: "asc" }
    });
  },
  createCategory(data: { sportId: string; name: string; slug: string }) {
    return prismaClient.category.create({ data });
  },
  updateCategory(id: string, data: Partial<{ name: string; slug: string }>) {
    return prismaClient.category.update({ where: { id }, data });
  },
  deleteCategory(id: string) {
    return prismaClient.category.delete({ where: { id } });
  },

  // ------- Subcategories (belong to category) -------
  listSubcategories(categoryId?: string) {
    return prismaClient.subcategory.findMany({
      where: categoryId ? { categoryId } : undefined,
      orderBy: { name: "asc" }
    });
  },
  createSubcategory(data: { categoryId: string; name: string; slug: string }) {
    return prismaClient.subcategory.create({ data });
  },
  updateSubcategory(id: string, data: Partial<{ name: string; slug: string }>) {
    return prismaClient.subcategory.update({ where: { id }, data });
  },
  deleteSubcategory(id: string) {
    return prismaClient.subcategory.delete({ where: { id } });
  },

  // ------- Brands -------
  listBrands() {
    return prismaClient.brand.findMany({ orderBy: { name: "asc" } });
  },
  createBrand(data: { name: string; slug: string; logoUrl?: string | null }) {
    return prismaClient.brand.create({ data });
  },
  updateBrand(id: string, data: Partial<{ name: string; slug: string; logoUrl?: string | null }>) {
    return prismaClient.brand.update({ where: { id }, data });
  },
  deleteBrand(id: string) {
    return prismaClient.brand.delete({ where: { id } });
  }

};
