import { CatalogRow, Task } from "./types";

export const defaultTasks: Task[] = [
  {
    id: "task-1",
    title: "Refresh Amazon bullet points for festive sale",
    category: "catalog",
    priority: "high",
    status: "pending",
    createdAt: new Date().toISOString(),
    dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    notes: "Focus on keywords: festive kurta, cotton blend, premium stitching.",
  },
  {
    id: "task-2",
    title: "Upload Flipkart size chart updates",
    category: "operations",
    priority: "medium",
    status: "pending",
    createdAt: new Date().toISOString(),
  },
  {
    id: "task-3",
    title: "Review Myntra returns performance",
    category: "analysis",
    priority: "low",
    status: "completed",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const defaultCatalogRows: CatalogRow[] = [
  {
    id: "row-1",
    platform: "Amazon",
    sku: "KURTA-RED-001",
    title: "Festive Cotton Kurta - Scarlet Red",
    price: 1499,
    stock: 38,
    category: "Ethnic Wear",
    description: "Lightweight breathable cotton kurta with zari embroidery and side pockets. Crafted for festive comfort.",
    keywords: "festive kurta,cotton kurta,scarlet kurta,ethnic wear",
    status: "ready",
    performanceFlag: "hero",
    lastUpdated: new Date().toISOString(),
  },
  {
    id: "row-2",
    platform: "Flipkart",
    sku: "SAREE-MINT-112",
    title: "Mint Green Georgette Saree with Sequins",
    price: 1899,
    stock: 12,
    category: "Party Sarees",
    description: "Ready-to-wear georgette saree with lightweight sequin detailing. Ships with matching blouse piece.",
    keywords: "party saree,georgette saree,mint saree,sequins",
    status: "needs_review",
    performanceFlag: "needs_attention",
    lastUpdated: new Date().toISOString(),
  },
];
