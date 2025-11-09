 "use client";

 import { useEffect, useMemo, useState } from "react";
 import VoiceAgent from "@/components/VoiceAgent";
 import TaskPanel from "@/components/TaskPanel";
 import CatalogPanel from "@/components/CatalogPanel";
 import { AssistantIntent, AssistantResponse, CatalogRow, Task } from "@/lib/types";
 import { defaultCatalogRows, defaultTasks } from "@/lib/sampleData";
 import styles from "./page.module.css";

 const TASK_STORAGE_KEY = "jarvis_tasks_v1";
 const CATALOG_STORAGE_KEY = "jarvis_catalog_v1";

 const storeSafely = <T,>(key: string, value: T) => {
   if (typeof window === "undefined") return;
   window.localStorage.setItem(key, JSON.stringify(value));
 };

 const loadSafely = <T,>(key: string, fallback: T): T => {
   if (typeof window === "undefined") return fallback;
   try {
     const raw = window.localStorage.getItem(key);
     if (!raw) return fallback;
     return JSON.parse(raw) as T;
   } catch {
     return fallback;
   }
 };

 export default function Home() {
   const [tasks, setTasks] = useState<Task[]>(() => loadSafely(TASK_STORAGE_KEY, defaultTasks));
   const [catalogRows, setCatalogRows] = useState<CatalogRow[]>(() => loadSafely(CATALOG_STORAGE_KEY, defaultCatalogRows));
   const [flashMessage, setFlashMessage] = useState<string | null>(null);

   useEffect(() => {
     storeSafely(TASK_STORAGE_KEY, tasks);
   }, [tasks]);

   useEffect(() => {
     storeSafely(CATALOG_STORAGE_KEY, catalogRows);
   }, [catalogRows]);

   const contextSummary = useMemo(() => {
     const pending = tasks.filter((task) => task.status === "pending");
     const completed = tasks.filter((task) => task.status === "completed");
     const ready = catalogRows.filter((row) => row.status === "ready");
     const needsReview = catalogRows.filter((row) => row.status === "needs_review");
     const lowStock = catalogRows.filter((row) => row.stock < 5);

     return [
       `Tasks pending: ${pending.length}`,
       `Tasks completed: ${completed.length}`,
       `Catalog rows: ${catalogRows.length}`,
       `Ready to publish: ${ready.length}`,
       `Needs review: ${needsReview.length}`,
       lowStock.length ? `Low stock alerts: ${lowStock.map((row) => row.sku).join(", ")}` : "Inventory looks stable.",
     ].join(" | ");
   }, [catalogRows, tasks]);

   const handleTaskCreate = (task: Omit<Task, "id" | "createdAt">) => {
     const newTask: Task = {
       ...task,
       id: `task-${Date.now()}`,
       createdAt: new Date().toISOString(),
     };
     setTasks((prev) => [newTask, ...prev]);
     setFlashMessage(`Added ${newTask.title} to mission queue.`);
   };

   const handleTaskToggle = (id: string) => {
     setTasks((prev) =>
       prev.map((task) =>
         task.id === id
           ? {
               ...task,
               status: task.status === "pending" ? "completed" : "pending",
               updatedAt: new Date().toISOString(),
             }
           : task,
       ),
     );
   };

   const handleCatalogChange = (rows: CatalogRow[]) => {
     setCatalogRows(rows);
   };

   const handleAssistant = (response: AssistantResponse) => {
     response.intents.forEach((intent) => processIntent(intent));
   };

   const processIntent = (intent: AssistantIntent) => {
     switch (intent.type) {
       case "create_task": {
         const { title, category, priority, dueDate, notes } = intent.payload;
         handleTaskCreate({
           title: title || `New ${category} mission`,
           category,
           priority,
           status: "pending",
           dueDate,
           notes,
           updatedAt: undefined,
         });
         break;
       }
       case "complete_task": {
         const targetTitle = intent.payload.title.toLowerCase();
         setTasks((prev) =>
           prev.map((task) =>
             task.title.toLowerCase().includes(targetTitle)
               ? { ...task, status: "completed", updatedAt: new Date().toISOString() }
               : task,
           ),
         );
         setFlashMessage(`Marked ${intent.payload.title} as complete.`);
         break;
       }
       case "create_catalog_row": {
         const { platform, title } = intent.payload;
         const newRow: CatalogRow = generateCatalogRow(platform, title);
         setCatalogRows((prev) => [newRow, ...prev]);
         setFlashMessage(`Drafted ${newRow.platform} row for ${newRow.sku}.`);
         break;
       }
       case "summarize_catalog": {
         setFlashMessage(
           `Catalog snapshot: ${catalogRows.length} rows, ${catalogRows.filter((row) => row.status === "ready").length} ready, ${
             catalogRows.filter((row) => row.stock < 5).length
           } need stock attention.`,
         );
         break;
       }
       case "none":
         break;
       default:
         break;
     }
   };

   useEffect(() => {
     if (!flashMessage) return;
     const timer = setTimeout(() => setFlashMessage(null), 4000);
     return () => clearTimeout(timer);
   }, [flashMessage]);

   return (
     <div className={styles.page}>
       <div className={styles.gradient} />
       <main className={styles.main}>
         <section className={styles.hero}>
           <div>
             <h1>Jarvis for Marketplace Ops</h1>
             <p>
               Voice-enabled control room built for Amazon, Flipkart, Meesho, and Myntra catalogs. Upload sheets, auto-generate rows, and keep daily
               missions on track.
             </p>
           </div>
           <div className={styles.stats}>
             <article>
               <span>Total catalog rows</span>
               <strong>{catalogRows.length}</strong>
             </article>
             <article>
               <span>Ready to publish</span>
               <strong>{catalogRows.filter((row) => row.status === "ready").length}</strong>
             </article>
             <article>
               <span>Active missions</span>
               <strong>{tasks.filter((task) => task.status === "pending").length}</strong>
             </article>
           </div>
         </section>

         {flashMessage && <div className={styles.flash}>{flashMessage}</div>}

         <div className={styles.grid}>
           <div className={styles.leftColumn}>
             <VoiceAgent onIntent={handleAssistant} contextSummary={contextSummary} />
           </div>
           <div className={styles.rightColumn}>
             <TaskPanel tasks={tasks} onCreateTask={handleTaskCreate} onToggleTask={handleTaskToggle} />
             <CatalogPanel rows={catalogRows} onRowsChange={handleCatalogChange} />
           </div>
         </div>
       </main>
     </div>
   );
 }

 const skuIndex: Record<string, number> = {};

 const generateCatalogRow = (platform?: CatalogRow["platform"], title?: string): CatalogRow => {
   const targetPlatform = platform ?? "Amazon";
   const counter = (skuIndex[targetPlatform] = (skuIndex[targetPlatform] ?? 1000) + 1);
   const safeTitle = title && title.trim().length > 0 ? title : `${targetPlatform} listing ${counter}`;
   const baseKeyword = safeTitle
     .toLowerCase()
     .split(" ")
     .filter((word) => word.length > 3)
     .slice(0, 5)
     .join(",");
   return {
     id: `${targetPlatform}-${counter}-${Date.now()}`,
     platform: targetPlatform,
     sku: `${targetPlatform.slice(0, 2).toUpperCase()}-${counter}`,
     title: safeTitle,
     price: 999 + counter,
     stock: 25,
     category: "General",
     description: `Auto-drafted listing for ${safeTitle}. Update bullet points, materials, and care instructions before publishing.`,
     keywords: baseKeyword || "bestseller,new launch,marketplace",
     status: "needs_review",
     performanceFlag: "average",
     lastUpdated: new Date().toISOString(),
   };
 };
