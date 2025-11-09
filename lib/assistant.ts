 import { AssistantContext, AssistantIntent, AssistantResponse, Task } from "./types";

 const marketplaceKeywords: Record<Task["category"], string[]> = {
   catalog: ["catalog", "listing", "upload", "item", "product", "title"],
   operations: ["dispatch", "order", "shipment", "fulfil", "refund", "inventory"],
   marketing: ["campaign", "ads", "promotion", "sponsored"],
   analysis: ["analysis", "performance", "report", "metrics", "kpi", "sales"],
 };

 const priorityKeywords: Record<Task["priority"], string[]> = {
   high: ["urgent", "today", "asap", "critical", "now"],
   medium: ["tomorrow", "this week", "soon", "next"],
   low: ["later", "whenever", "low priority", "someday"],
 };

 const platformMap = {
   amazon: "Amazon",
   flipkart: "Flipkart",
   meesho: "Meesho",
   myntra: "Myntra",
 } as const;

 const dateRegex =
   /(?:(?:on|by)\s)?((?:\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)|(?:\d{1,2}(?:st|nd|rd|th)?\s(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*))/i;

 const keywordsRegex = Object.entries(platformMap)
   .map(([key]) => key)
   .join("|");

 const platformRegex = new RegExp(`\\b(${keywordsRegex})\\b`, "i");

 const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

 const inferCategory = (input: string): Task["category"] => {
   const lower = input.toLowerCase();
   for (const [category, words] of Object.entries(marketplaceKeywords)) {
     if (words.some((word) => lower.includes(word))) {
       return category as Task["category"];
     }
   }
   return "catalog";
 };

 const inferPriority = (input: string): Task["priority"] => {
   const lower = input.toLowerCase();
   for (const [priority, words] of Object.entries(priorityKeywords)) {
     if (words.some((word) => lower.includes(word))) {
       return priority as Task["priority"];
     }
   }
   return "medium";
 };

 const extractDueDate = (input: string): string | undefined => {
   const match = input.match(dateRegex);
   if (!match) return undefined;
   const raw = match[1];

   const parsed = Date.parse(raw);
   if (!Number.isNaN(parsed)) {
     return new Date(parsed).toISOString();
   }
   return undefined;
 };

const detectPlatform = (input: string): { platform?: "Amazon" | "Flipkart" | "Meesho" | "Myntra" } => {
  const match = input.match(platformRegex);
  if (!match) return {};
  const platformKey = match[1].toLowerCase() as keyof typeof platformMap;
  return { platform: platformMap[platformKey] };
};

 const sanitizeTitle = (input: string) => capitalize(input.replace(/(create|add|draft)\s+(a|an)?/i, "").trim());

 export function generateAssistantResponse(input: string, context: AssistantContext): AssistantResponse {
   const intents: AssistantIntent[] = [];
   const lower = input.toLowerCase();

   if (/(\badd\b|\bcreate\b|\bnew\b).*task/.test(lower) || /remind me/.test(lower)) {
     intents.push({
       type: "create_task",
       payload: {
         title: sanitizeTitle(input),
         category: inferCategory(input),
         priority: inferPriority(input),
         dueDate: extractDueDate(input),
       },
     });
   } else if (/(\bdone\b|\bcomplete\b|\btick\b).*task/.test(lower)) {
     intents.push({
       type: "complete_task",
       payload: {
         title: sanitizeTitle(input),
       },
     });
   } else if (/catalog|sheet|excel|template|listing/i.test(input)) {
     intents.push({
       type: "summarize_catalog",
     });
   }

   if (/populate|draft|listing|row|sku|product/i.test(input)) {
     intents.push({
       type: "create_catalog_row",
       payload: {
         title: sanitizeTitle(input),
         ...detectPlatform(input),
       },
     });
   }

   if (intents.length === 0) {
     intents.push({ type: "none" });
   }

   const reply = buildReply(intents, context);
   return { reply, intents };
 }

 const buildReply = (intents: AssistantIntent[], context: AssistantContext): string => {
   const actionableIntent = intents.find((intent) => intent.type !== "none");
   if (!actionableIntent) {
     return randomFallback(context);
   }

   switch (actionableIntent.type) {
     case "create_task": {
       const { title, category, priority, dueDate } = actionableIntent.payload;
       return [
         `On it. Logging "${title}" under ${capitalize(category)} with ${priority} priority.`,
         dueDate ? `I'll keep an eye on the ${new Date(dueDate).toLocaleDateString()} deadline.` : "Ping me when you want to schedule a time block.",
         "Anything else for today's mission queue?",
       ].join(" ");
     }
     case "complete_task": {
       return `Mission acknowledged. Marking "${actionableIntent.payload.title}" as complete and shifting focus to the next priority.`;
     }
     case "create_catalog_row": {
       const { platform } = actionableIntent.payload;
       return [
         `Drafting a fresh listing row${platform ? ` tuned for ${platform}` : ""}.`,
         "Upload your catalog or paste the raw attributes and I'll align them with the required headers.",
       ].join(" ");
     }
     case "summarize_catalog": {
       return "Catalog tracker updated. Drop your spreadsheet to see gaps, or ask me to validate a specific SKU.";
     }
     default:
       return randomFallback(context);
   }
 };

 const randomFallback = (context: AssistantContext) => {
   const options = [
     "Jarvis online. Provide the next product or task and I'll structure it for marketplace compliance.",
     "Ready when you are. You can ask for a Flipkart audit, Amazon bullet rewrite, or new launch checklist.",
     "Standing by with your latest status brief. Just say the word to prioritise or populate catalog rows.",
   ];
   const index = context.messages.length % options.length;
   return options[index];
 };
