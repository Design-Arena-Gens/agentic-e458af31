 "use client";

 import { useMemo, useState } from "react";
 import Papa from "papaparse";
 import { CatalogRow } from "@/lib/types";
 import styles from "./CatalogPanel.module.css";

 type CatalogPanelProps = {
   rows: CatalogRow[];
   onRowsChange: (rows: CatalogRow[]) => void;
 };

 const initialRow: Omit<CatalogRow, "id" | "lastUpdated"> = {
   platform: "Amazon",
   sku: "",
   title: "",
   price: 0,
   stock: 0,
   category: "",
   description: "",
   keywords: "",
   status: "needs_review",
   performanceFlag: "average",
 };

 const platformHeaders: Record<CatalogRow["platform"], string[]> = {
   Amazon: ["SKU", "Title", "Price", "Stock", "Category", "Description", "Keywords"],
   Flipkart: ["SKU", "Listing Title", "MRP", "Available Qty", "Vertical", "Highlights", "Search Terms"],
   Meesho: ["SKU", "Product Name", "Selling Price", "Inventory", "Category", "Description", "Tags"],
   Myntra: ["SKU", "Style Name", "Price", "Units", "Department", "Fabric Story", "SEO Keywords"],
 };

 export function CatalogPanel({ rows, onRowsChange }: CatalogPanelProps) {
   const [draft, setDraft] = useState(initialRow);
   const [importError, setImportError] = useState<string | null>(null);

   const metrics = useMemo(() => {
     const counts = rows.reduce(
       (acc, row) => {
         acc.platform[row.platform] = (acc.platform[row.platform] ?? 0) + 1;
         acc.status[row.status] = (acc.status[row.status] ?? 0) + 1;
         if (!row.description || row.description.length < 80) {
           acc.issues.shortDescriptions.push(row);
         }
         if (!row.keywords || row.keywords.split(",").length < 3) {
           acc.issues.keywordGaps.push(row);
         }
         if (row.stock < 5) {
           acc.issues.lowStock.push(row);
         }
         return acc;
       },
       {
         platform: {} as Record<CatalogRow["platform"], number>,
         status: {} as Record<CatalogRow["status"], number>,
         issues: {
           shortDescriptions: [] as CatalogRow[],
           keywordGaps: [] as CatalogRow[],
           lowStock: [] as CatalogRow[],
         },
       },
     );
     return counts;
   }, [rows]);

   const resetDraft = () => {
     setDraft(initialRow);
   };

   const handleDraftChange = <K extends keyof typeof initialRow>(key: K, value: (typeof initialRow)[K]) => {
     setDraft((prev) => ({
       ...prev,
       [key]: value,
     }));
   };

   const addRow = () => {
     if (!draft.sku.trim() || !draft.title.trim()) return;
     const newRow: CatalogRow = {
       ...draft,
       price: Number(draft.price),
       stock: Number(draft.stock),
       id: `${draft.platform}-${draft.sku}-${Date.now()}`,
       lastUpdated: new Date().toISOString(),
     };
     onRowsChange([newRow, ...rows]);
     resetDraft();
   };

   const downloadCsv = () => {
     const blob = new Blob(
       [
         Papa.unparse(
           rows.map((row) => ({
             Platform: row.platform,
             SKU: row.sku,
             Title: row.title,
             Price: row.price,
             Stock: row.stock,
             Category: row.category,
             Description: row.description,
             Keywords: row.keywords,
             Status: row.status,
             Performance: row.performanceFlag ?? "",
             LastUpdated: row.lastUpdated,
           })),
         ),
       ],
       { type: "text/csv;charset=utf-8;" },
     );

     const url = URL.createObjectURL(blob);
     const link = document.createElement("a");
     link.href = url;
     link.setAttribute("download", "jarvis-catalog-export.csv");
     document.body.appendChild(link);
     link.click();
     document.body.removeChild(link);
     URL.revokeObjectURL(url);
   };

   const importCsv = (file: File) => {
     setImportError(null);
    Papa.parse(file, {
       header: true,
       skipEmptyLines: true,
       complete: (results) => {
         const parsedRows: CatalogRow[] = [];
         for (const rawRow of results.data as Record<string, string>[]) {
           const platformName = (rawRow.Platform ?? rawRow.platform ?? "").trim().toLowerCase();
           const platformKey = (Object.keys(platformMap) as (keyof typeof platformMap)[]).find((key) => key === platformName) ?? "amazon";
           const statusValue = (rawRow.Status ?? rawRow.status ?? "needs_review").toLowerCase();
           const performanceValue = (rawRow.Performance ?? rawRow.performance ?? "").toLowerCase();
           const status: CatalogRow["status"] =
             statusValue.includes("ready") || statusValue.includes("live")
               ? "ready"
               : statusValue.includes("missing")
               ? "missing_data"
               : "needs_review";
           const performanceFlag: CatalogRow["performanceFlag"] =
             performanceValue.includes("hero") || performanceValue.includes("top")
               ? "hero"
               : performanceValue.includes("attention") || performanceValue.includes("drop")
               ? "needs_attention"
               : "average";

           parsedRows.push({
             id: `${platformKey}-${rawRow.SKU ?? rawRow.sku}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
             platform: platformMap[platformKey],
             sku: rawRow.SKU ?? rawRow.sku ?? "",
             title: rawRow.Title ?? rawRow["Listing Title"] ?? rawRow["Product Name"] ?? rawRow["Style Name"] ?? "",
             price: Number(rawRow.Price ?? rawRow.MRP ?? rawRow["Selling Price"] ?? rawRow.Price ?? 0),
             stock: Number(rawRow.Stock ?? rawRow["Available Qty"] ?? rawRow.Inventory ?? rawRow.Units ?? 0),
             category: rawRow.Category ?? rawRow.Vertical ?? rawRow["Fabric Story"] ?? "",
             description: rawRow.Description ?? rawRow.Highlights ?? rawRow["Fabric Story"] ?? "",
             keywords: rawRow.Keywords ?? rawRow["Search Terms"] ?? rawRow.Tags ?? rawRow["SEO Keywords"] ?? "",
             status,
             performanceFlag,
             lastUpdated: new Date().toISOString(),
           });
         }
         onRowsChange([...parsedRows, ...rows]);
       },
       error: (error) => {
         setImportError(error.message);
       },
     });
   };

   return (
     <section className={styles.wrapper} aria-label="Catalog intelligence assistant">
       <header className={styles.header}>
         <div>
           <h2>Catalog Intelligence</h2>
           <p>Upload your marketplace sheet, evaluate gaps, and spin up compliant rows instantly.</p>
         </div>
         <div className={styles.headerActions}>
           <label className={styles.uploadButton}>
             Import spreadsheet
             <input
               type="file"
               accept=".csv"
               onChange={(event) => {
                 const file = event.target.files?.[0];
                 if (file) {
                   importCsv(file);
                 }
               }}
             />
           </label>
           <button type="button" onClick={downloadCsv} disabled={rows.length === 0}>
             Export CSV
           </button>
         </div>
       </header>
       {importError && <p className={styles.error}>Import failed: {importError}</p>}

       <div className={styles.metrics}>
         <div>
           <span className={styles.metricLabel}>Total listings</span>
           <strong>{rows.length}</strong>
         </div>
         {Object.entries(metrics.platform).map(([platform, count]) => (
           <div key={platform}>
             <span className={styles.metricLabel}>{platform}</span>
             <strong>{count}</strong>
           </div>
         ))}
         <div>
           <span className={styles.metricLabel}>Ready to publish</span>
           <strong>{metrics.status.ready ?? 0}</strong>
         </div>
         <div>
           <span className={styles.metricLabel}>Needs review</span>
           <strong>{metrics.status.needs_review ?? 0}</strong>
         </div>
       </div>

       <div className={styles.form}>
         <h3>Generate marketplace-ready row</h3>
         <div className={styles.formGrid}>
           <label>
             <span>Platform</span>
             <select value={draft.platform} onChange={(event) => handleDraftChange("platform", event.target.value as CatalogRow["platform"])}>
               <option value="Amazon">Amazon</option>
               <option value="Flipkart">Flipkart</option>
               <option value="Meesho">Meesho</option>
               <option value="Myntra">Myntra</option>
             </select>
           </label>
           <label>
             <span>SKU</span>
             <input value={draft.sku} onChange={(event) => handleDraftChange("sku", event.target.value)} placeholder="SKU1234" />
           </label>
           <label>
             <span>Title</span>
             <input value={draft.title} onChange={(event) => handleDraftChange("title", event.target.value)} placeholder="Premium Cotton Kurta" />
           </label>
           <label>
             <span>Price</span>
             <input
               type="number"
               min={0}
               value={draft.price}
               onChange={(event) => handleDraftChange("price", Number(event.target.value))}
             />
           </label>
           <label>
             <span>Stock</span>
             <input
               type="number"
               min={0}
               value={draft.stock}
               onChange={(event) => handleDraftChange("stock", Number(event.target.value))}
             />
           </label>
           <label>
             <span>Category</span>
             <input value={draft.category} onChange={(event) => handleDraftChange("category", event.target.value)} placeholder="Ethnic Wear" />
           </label>
           <label className={styles.spanTwo}>
             <span>Description</span>
             <textarea value={draft.description} onChange={(event) => handleDraftChange("description", event.target.value)} rows={3} />
           </label>
           <label className={styles.spanTwo}>
             <span>Keywords</span>
             <input value={draft.keywords} onChange={(event) => handleDraftChange("keywords", event.target.value)} placeholder="keyword, keyword" />
           </label>
         </div>

         <div className={styles.helper}>
           <span>Required headers for {draft.platform}</span>
           <p>{platformHeaders[draft.platform].join(" • ")}</p>
         </div>

         <div className={styles.formActions}>
           <button type="button" onClick={addRow} disabled={!draft.sku.trim() || !draft.title.trim()}>
             Add to catalog
           </button>
           <button type="button" onClick={resetDraft}>
             Reset
           </button>
         </div>
       </div>

       <div className={styles.tableWrapper}>
         <table>
           <thead>
             <tr>
               <th>Platform</th>
               <th>SKU</th>
               <th>Title</th>
               <th>Price</th>
               <th>Stock</th>
               <th>Status</th>
               <th>Performance</th>
               <th>Last updated</th>
             </tr>
           </thead>
           <tbody>
             {rows.slice(0, 12).map((row) => (
               <tr key={row.id}>
                 <td>{row.platform}</td>
                 <td>{row.sku}</td>
                 <td>{row.title}</td>
                 <td>₹{row.price.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                 <td>{row.stock}</td>
                 <td>{row.status}</td>
                 <td>{row.performanceFlag ?? "–"}</td>
                 <td>{new Date(row.lastUpdated).toLocaleString()}</td>
               </tr>
             ))}
             {rows.length === 0 && (
               <tr>
                 <td colSpan={8} className={styles.empty}>
                   No rows yet. Import your sheet or let Jarvis generate new listings.
                 </td>
               </tr>
             )}
           </tbody>
         </table>
       </div>
     </section>
   );
 }

 const platformMap = {
   amazon: "Amazon",
   flipkart: "Flipkart",
   meesho: "Meesho",
   myntra: "Myntra",
 } as const;

 export default CatalogPanel;
