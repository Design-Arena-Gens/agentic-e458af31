 export type ConversationRole = "user" | "agent";

 export type ConversationMessage = {
   id: string;
   role: ConversationRole;
   content: string;
   createdAt: string;
 };

 export type Task = {
   id: string;
   title: string;
   category: "catalog" | "operations" | "marketing" | "analysis";
   priority: "high" | "medium" | "low";
   status: "pending" | "completed";
   createdAt: string;
   updatedAt?: string;
   dueDate?: string;
   notes?: string;
 };

 export type CatalogRow = {
   id: string;
   platform: "Amazon" | "Flipkart" | "Meesho" | "Myntra";
   sku: string;
   title: string;
   price: number;
  stock: number;
   category: string;
   description: string;
   keywords: string;
   status: "ready" | "needs_review" | "missing_data";
   performanceFlag?: "hero" | "average" | "needs_attention";
   lastUpdated: string;
 };

 export type AssistantResponse = {
   reply: string;
   intents: AssistantIntent[];
 };

 export type AssistantIntent =
   | {
       type: "create_task";
       payload: {
         title: string;
         category: Task["category"];
         priority: Task["priority"];
         dueDate?: string;
         notes?: string;
       };
     }
   | {
       type: "complete_task";
       payload: { title: string };
     }
   | {
       type: "create_catalog_row";
       payload: Partial<CatalogRow> & { platform?: CatalogRow["platform"] };
     }
   | {
       type: "summarize_catalog";
     }
   | {
       type: "none";
     };

 export type AssistantContext = {
   messages: ConversationMessage[];
   contextSummary: string;
 };
