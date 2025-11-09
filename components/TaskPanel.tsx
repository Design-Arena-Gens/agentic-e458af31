 "use client";

 import { useMemo, useState } from "react";
 import { Task } from "@/lib/types";
 import styles from "./TaskPanel.module.css";

 type TaskPanelProps = {
   tasks: Task[];
   onCreateTask: (task: Omit<Task, "id" | "createdAt">) => void;
   onToggleTask: (id: string) => void;
 };

 type DraftTask = {
   title: string;
   category: Task["category"];
   priority: Task["priority"];
   dueDate: string;
 };

 const defaultDraft: DraftTask = {
   title: "",
   category: "catalog",
   priority: "medium",
   dueDate: "",
 };

 export function TaskPanel({ tasks, onCreateTask, onToggleTask }: TaskPanelProps) {
   const [draft, setDraft] = useState<DraftTask>(defaultDraft);

   const categorized = useMemo(() => {
     const backlog = tasks.filter((task) => task.status === "pending");
     const completed = tasks.filter((task) => task.status === "completed");
     return { backlog, completed };
   }, [tasks]);

   const createTask = () => {
     if (!draft.title.trim()) return;

     onCreateTask({
       title: draft.title.trim(),
       category: draft.category,
       priority: draft.priority,
       dueDate: draft.dueDate ? new Date(draft.dueDate).toISOString() : undefined,
       status: "pending",
       notes: undefined,
     });
     setDraft(defaultDraft);
   };

   return (
     <section className={styles.wrapper} aria-label="Daily mission planner">
       <header className={styles.header}>
         <h2>Daily Mission Planner</h2>
         <p>Track marketplace action items and confirm what Jarvis has already handled.</p>
       </header>

       <div className={styles.listSection}>
         <h3>Active queue</h3>
         <ul className={styles.list}>
           {categorized.backlog.length === 0 && <li className={styles.empty}>All missions cleared. Ask Jarvis for new priorities.</li>}
           {categorized.backlog.map((task) => (
             <li key={task.id} className={`${styles.item} ${styles[task.priority]}`}>
               <label>
                 <input type="checkbox" checked={task.status === "completed"} onChange={() => onToggleTask(task.id)} />
                 <div>
                   <span className={styles.title}>{task.title}</span>
                   <span className={styles.meta}>
                     {task.category} • {task.priority} priority
                     {task.dueDate ? ` • due ${new Date(task.dueDate).toLocaleDateString()}` : ""}
                   </span>
                 </div>
               </label>
             </li>
           ))}
         </ul>
       </div>

       <div className={styles.form}>
         <h3>Draft a new mission</h3>
         <input
           value={draft.title}
           onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
           placeholder="E.g. Refresh Flipkart top sellers spreadsheet"
         />
         <div className={styles.formRow}>
           <select value={draft.category} onChange={(event) => setDraft((prev) => ({ ...prev, category: event.target.value as Task["category"] }))}>
             <option value="catalog">Catalog refresh</option>
             <option value="operations">Operations</option>
             <option value="marketing">Marketing</option>
             <option value="analysis">Performance analysis</option>
           </select>
           <select value={draft.priority} onChange={(event) => setDraft((prev) => ({ ...prev, priority: event.target.value as Task["priority"] }))}>
             <option value="high">High urgency</option>
             <option value="medium">Medium</option>
             <option value="low">Low</option>
           </select>
         </div>
         <input
           type="date"
           value={draft.dueDate}
           onChange={(event) => setDraft((prev) => ({ ...prev, dueDate: event.target.value }))}
         />
         <button type="button" onClick={createTask} disabled={!draft.title.trim()}>
           Add mission
         </button>
       </div>

       <div className={styles.completedSection}>
         <h3>Decommissioned</h3>
         <ul className={styles.list}>
           {categorized.completed.length === 0 && <li className={styles.empty}>Nothing retired yet. Toggle a task when done.</li>}
           {categorized.completed.map((task) => (
             <li key={task.id} className={styles.item}>
               <label>
                 <input type="checkbox" checked onChange={() => onToggleTask(task.id)} />
                 <div>
                   <span className={styles.title}>{task.title}</span>
                   <span className={styles.meta}>
                     Completed {new Date(task.updatedAt ?? task.createdAt).toLocaleDateString()} • {task.category}
                   </span>
                 </div>
               </label>
             </li>
           ))}
         </ul>
       </div>
     </section>
   );
 }

 export default TaskPanel;
