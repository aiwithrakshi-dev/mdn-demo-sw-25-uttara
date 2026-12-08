/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { execute, getPool, withTransaction } from "./db";

const stable = (kind: string, index: number) => `${kind}-${String(index).padStart(4, "0")}`;
const dateAgo = (days: number, hours = 0) => new Date(Date.now() - days * 86400000 - hours * 3600000);
const brands = [
  { id: "org-kaapi-kudla", name: "Kaapi Kudla Coffee Roasters", slug: "kaapi-kudla", category: "coffee", prefix: "KK", city: "Chikkamagaluru", display: "Meera from Kaapi Kudla" },
  { id: "org-ilkal-loom", name: "Ilkal Loom Co.", slug: "ilkal-loom", category: "fashion", prefix: "IL", city: "Bengaluru", display: "Ananya from Ilkal Loom" },
  { id: "org-glowleaf", name: "GlowLeaf Ayurveda", slug: "glowleaf", category: "beauty", prefix: "GL", city: "Mysuru", display: "Nisha from GlowLeaf" },
];
const accountRows = [
  ["user-admin", "admin@uttara.demo", "Platform Admin", true],
  ["user-kk-owner", "owner@kaapikudla.demo", "Rakshith Gowda", false],
  ["user-kk-lead", "lead@kaapikudla.demo", "Kavya Shetty", false],
  ["user-kk-agent", "agent@kaapikudla.demo", "Arjun Rao", false],
  ["user-kk-analyst", "analyst@kaapikudla.demo", "Divya Nair", false],
  ["user-ilkal-owner", "owner@ilkalloom.demo", "Shreya Hegde", false],
  ["user-glow-owner", "owner@glowleaf.demo", "Aditi Pai", false],
] as const;

async function seed() {
  const passwordHash = await bcrypt.hash("Demo@12345", 12);
  const existing = await (await import("./db")).query<any[]>(`SELECT id FROM uttara_users WHERE email='admin@uttara.demo' LIMIT 1`);
  if (existing.length) { console.log("Demo seed already present; leaving existing workspace and signup data untouched."); return; }
  await withTransaction(async connection => {
    const demoOrgIds = brands.map(brand => `'${brand.id}'`).join(",");
    for (const table of ["uttara_outbox", "uttara_notifications", "uttara_activity", "uttara_resolutions", "uttara_messages", "uttara_conversations", "uttara_returns", "uttara_orders", "uttara_customers", "uttara_knowledge", "uttara_automations", "uttara_connections", "uttara_agent_settings"]) await connection.execute(`DELETE FROM ${table} WHERE org_id IN (${demoOrgIds})`);
    await connection.execute(`DELETE FROM uttara_memberships WHERE org_id IN (${demoOrgIds}) OR user_id IN ('user-admin','user-kk-owner','user-kk-lead','user-kk-agent','user-kk-analyst','user-ilkal-owner','user-glow-owner')`);
    await connection.execute(`DELETE FROM uttara_organizations WHERE id IN (${demoOrgIds})`);
    await connection.execute(`DELETE FROM uttara_users WHERE id IN ('user-admin','user-kk-owner','user-kk-lead','user-kk-agent','user-kk-analyst','user-ilkal-owner','user-glow-owner')`);
    for (const brand of brands) await seedBrand(connection,brand);
    for (const [userId, email, name, platformAdmin] of accountRows) await connection.execute(`INSERT INTO uttara_users (id,email,name,password_hash,is_platform_admin) VALUES (?,?,?,?,?)`, [userId, email, name, passwordHash, platformAdmin]);
    const memberships: Array<[string, string, string]> = [["user-kk-owner", "org-kaapi-kudla", "owner"], ["user-kk-owner", "org-ilkal-loom", "support_lead"], ["user-kk-lead", "org-kaapi-kudla", "support_lead"], ["user-kk-agent", "org-kaapi-kudla", "agent"], ["user-kk-analyst", "org-kaapi-kudla", "analyst"], ["user-ilkal-owner", "org-ilkal-loom", "owner"], ["user-glow-owner", "org-glowleaf", "owner"]];
    for (const [index, [userId, orgId, role]] of memberships.entries()) await connection.execute(`INSERT INTO uttara_memberships (id,user_id,org_id,role) VALUES (?,?,?,?)`, [`membership-${index}-${orgId.slice(0, 20)}`, userId, orgId, role]);
  });
  await getPool();
  console.log("Seeded Uttara demo data deterministically for", brands.map(b => b.slug).join(", "));
}


async function seedBrand(connection: import("mysql2/promise").PoolConnection, brand: (typeof brands)[number]) {
      await connection.execute(`INSERT INTO uttara_organizations (id,name,slug,category,timezone,human_support_hours,ai_enabled,resolution_rate_paise,is_demo,onboarding_completed_at) VALUES (?,?,?,?,?,?,?,?,1,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE name=VALUES(name),ai_enabled=VALUES(ai_enabled)`, [brand.id, brand.name, brand.slug, brand.category, "Asia/Kolkata", "09:00-21:00", 1, 600]);
      await connection.execute(`INSERT INTO uttara_connections (id,org_id,provider,kind,status,last_sync_at) VALUES (?,?,?,?,?,UTC_TIMESTAMP())`, [`${brand.id}-store`, brand.id, brand.category === "fashion" ? "woocommerce" : "shopify", "store", "connected_simulated"]);
      await connection.execute(`INSERT INTO uttara_connections (id,org_id,provider,kind,status,last_sync_at) VALUES (?,?,?,?,?,UTC_TIMESTAMP())`, [`${brand.id}-courier`, brand.id, brand.category === "fashion" ? "delhivery" : "shiprocket", "courier", "connected_simulated"]);
      await connection.execute(`INSERT INTO uttara_agent_settings (id,org_id,display_name,tone,languages,skills,guardrails) VALUES (?,?,?,?,?,?,?)`, [`${brand.id}-agent`, brand.id, brand.display, "warm", JSON.stringify(["en", "hi", "kn"]), JSON.stringify([{ id: "order_status", name: "Order status", description: "Share verified shipment facts", enabled: true }, { id: "returns", name: "Returns and exchanges", description: "Guide policy-safe requests", enabled: true }, { id: "cod", name: "COD confirmation", description: "Confirm or cancel cash orders", enabled: true }, { id: "human", name: "Human handoff", description: "Bring in the team when needed", enabled: true }]), JSON.stringify({ return_window_days: 7, exchange_allowed: true, max_goodwill_paise: 100000, cod_confirm_wait_hours: 12, discount_code_allowed: false })]);
      for (let i = 0; i < 10; i++) {
        const articles = [
          ["Shipping times", "shipping", `Most ${brand.name} orders arrive in 3–5 business days. Remote pincodes may take one extra day.`],
          ["Seven-day returns", "returns", "Unused items can be returned within 7 days of delivery. Keep the original packaging ready for pickup."],
          ["COD confirmation", "cod", "Cash-on-delivery orders are confirmed before dispatch. Reply Confirm or Cancel from the order message."],
          ["Care instructions", "care", "Store products in a cool, dry place and follow the care instructions on the product page."],
          ["Delivery attempts", "shipping", "If a delivery attempt fails, Uttara can offer a reattempt date or connect you with the team."],
        ][i % 5];
        await connection.execute(`INSERT INTO uttara_knowledge (id,org_id,title,category,body,status,version) VALUES (?,?,?,?,?,'published',1)`, [`${brand.id}-kb-${i}`, brand.id, `${articles[0]} · ${i + 1}`, articles[1], articles[2]]);
      }
      const automationRows = [
        ["cod_confirmation", "COD confirmation", "Confirm cash-on-delivery orders before dispatch.", 0, "Hi {{customer}}, please confirm order {{order}}. Reply Confirm or Cancel."],
        ["ndr_rescue", "Failed delivery rescue", "Offer a new delivery date after a failed attempt.", 15, "We missed you. Choose a new delivery date or ask for help."],
        ["cart_recovery", "Cart recovery", "Remind customers about an abandoned cart.", 30, "Your saved items are still waiting when you are ready."],
        ["post_delivery_feedback", "Post-delivery feedback", "Ask for a rating after delivery.", 1440, "How did your delivery go? A quick rating helps the team."],
      ];
      for (const [index, row] of automationRows.entries()) await connection.execute(`INSERT INTO uttara_automations (id,org_id,type,name,description,active,delay_minutes,sent,replied,resolved,impact_paise,template) VALUES (?,?,?,?,?,1,?,?,?,?,?,?)`, [`${brand.id}-auto-${index}`, brand.id, row[0], row[1], row[2], row[3], 96 + index * 11, 28 + index * 4, 18 + index * 3, 45000 + index * 12000, row[4]]);
      for (let i = 0; i < 12; i++) {
        const customerId = `${brand.id}-customer-${i}`;
        const name = ["Asha Menon", "Naveen Kumar", "Sahana Rao", "Irfan Shaikh", "Megha Joshi", "Rohan Bhat", "Kiran Patil", "Pooja Nayak", "Vivek Shetty", "Anu Thomas", "Harish Gowda", "Nandita Rai"][i];
        const lang = i % 4 === 1 ? "hi" : i % 4 === 2 ? "kn" : "en";
        const city = ["Bengaluru", "Mysuru", "Chennai", "Pune", "Hyderabad", "Mumbai"][i % 6];
        await connection.execute(`INSERT INTO uttara_customers (id,org_id,name,phone,email,city,language,pincode,orders_count,total_paise,marketing_opt_in) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, [customerId, brand.id, name, `+91900003${String(1000 + i).padStart(4, "0")}`, `${name.toLowerCase().replace(/ /g, ".")}@${brand.slug}.demo`, city, lang, `5600${String(i).padStart(2, "0")}`, 3, 240000 + i * 17000, i !== 10]);
        for (let orderIndex = 0; orderIndex < 3; orderIndex++) {
          const orderId = `${brand.id}-order-${i}-${orderIndex}`;
          const number = `#${brand.prefix}${String(10200 + i * 3 + orderIndex)}`;
          const status = orderIndex === 0 ? "delivered" : orderIndex === 1 ? "in_transit" : "packed";
          const payment = (i + orderIndex) % 3 === 0 ? "cod" : "prepaid";
          const cod = payment === "cod" ? (status === "delivered" ? "confirmed" : "pending") : "not_applicable";
          const price = 79900 + i * 1900 + orderIndex * 2500;
          const scans = [{ status: "packed", location: brand.city, time: dateAgo(4 + orderIndex).toISOString() }, { status: status === "delivered" ? "delivered" : "in_transit", location: city, time: dateAgo(orderIndex + 1).toISOString() }];
          await connection.execute(`INSERT INTO uttara_orders (id,org_id,number,customer_id,city,total_paise,payment_mode,cod_status,status,courier,awb,placed_at,pincode,address_json,scans_json,items_json) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, [orderId, brand.id, number, customerId, city, price, payment, cod, status, brand.category === "fashion" ? "Delhivery" : "Shiprocket", `DEMO${brand.prefix}${i}${orderIndex}7788`, dateAgo(8 + i, orderIndex), `5600${String(i).padStart(2, "0")}`, JSON.stringify({ city, pincode: `5600${String(i).padStart(2, "0")}` }), JSON.stringify(scans), JSON.stringify([{ title: brand.category === "coffee" ? "Estate blend" : brand.category === "fashion" ? "Handloom edit" : "Daily face oil", qty: 1, pricePaise: price }])]);
          if (orderIndex === 2 && i % 4 === 0) await connection.execute(`INSERT INTO uttara_returns (id,org_id,order_id,type,reason,status,amount_paise) VALUES (?,?,?,?,?,?,?)`, [`${orderId}-return`, brand.id, orderId, brand.category === "fashion" ? "exchange" : "return", brand.category === "fashion" ? "Size does not fit" : "Changed my mind", "requested", Math.floor(price * 0.9)]);
        }
      }
      const intents = ["order_status", "order_status", "return_exchange", "product_question", "cod_reply", "delivery_issue", "cart", "greeting", "order_status", "return_exchange"];
      for (let i = 0; i < 30; i++) {
        const conversationId = `${brand.id}-conversation-${i}`;
        const customerId = `${brand.id}-customer-${i % 12}`;
        const intent = intents[i % intents.length];
        const lane = i < 17 ? "resolved" : i < 23 ? "needs_human" : i < 27 ? "waiting_customer" : "ai_handling";
        const handled = lane === "needs_human" ? "human" : "ai";
        const lang = i % 4 === 1 ? "hi" : i % 4 === 2 ? "kn" : "en";
        const orderNumber = intent === "order_status" ? `#${brand.prefix}${String(10200 + (i % 12) * 3)}` : null;
        const at = dateAgo(i % 30, i % 10);
        await connection.execute(`INSERT INTO uttara_conversations (id,org_id,customer_id,channel,language,intent,lane,handled_by,order_number,ai_paused,unread,outcome,last_message_at) VALUES (?,?,?,?,?,?,?,?,?,?,?, ?,?)`, [conversationId, brand.id, customerId, i % 3 === 0 ? "whatsapp" : i % 3 === 1 ? "instagram" : "web", lang, intent, lane, handled, orderNumber, lane === "needs_human", lane === "needs_human" ? 1 : 0, lane === "resolved" ? intent : null, at]);
        const inbound = intent === "order_status" ? "Where is my order?" : intent === "return_exchange" ? "The size does not fit" : intent === "cod_reply" ? "Confirm" : intent === "product_question" ? "Can you share the product details?" : "Hello, I need help";
        await connection.execute(`INSERT INTO uttara_messages (id,org_id,conversation_id,author_type,body,language) VALUES (?,?,?,?,?,?)`, [`${conversationId}-in`, brand.id, conversationId, "customer", inbound, lang]);
        await connection.execute(`INSERT INTO uttara_messages (id,org_id,conversation_id,author_type,body,language,kb_source) VALUES (?,?,?,?,?,?,?)`, [`${conversationId}-out`, brand.id, conversationId, handled === "human" ? "human" : "ai", handled === "human" ? "I’m bringing a team member into this conversation." : "I’m checking that for you and will share the next step clearly.", lang, intent === "product_question" ? `${brand.id}-kb-3` : null]);
        if (lane === "resolved") await connection.execute(`INSERT INTO uttara_resolutions (id,org_id,conversation_id,customer_name,outcome,reason,date,billable,disputed,rate_paise) VALUES (?,?,?,?,?,?,?,1,0,600)`, [`${brand.id}-res-${i}`, brand.id, conversationId, ["Asha Menon", "Naveen Kumar", "Sahana Rao"][i % 3], intent === "order_status" ? "Order status shared" : "Question answered", `${intent === "order_status" ? "Order status shared with courier and AWB" : "Customer question answered from published guidance"}; AI handled the conversation end to end.`, at]);
      }
      for (let i = 0; i < 8; i++) await connection.execute(`INSERT INTO uttara_activity (id,org_id,title,description,type,created_at) VALUES (?,?,?,?,?,?)`, [`${brand.id}-activity-${i}`, brand.id, i % 2 ? "AI resolved a conversation" : "Connection synced", i % 2 ? "A verified customer received a fact-based answer." : "Simulated store and courier data is up to date.", i % 2 ? "resolution" : "connection", dateAgo(i)]);
      for (let i = 0; i < 3; i++) await connection.execute(`INSERT INTO uttara_notifications (id,org_id,title,description,type) VALUES (?,?,?,?,?)`, [`${brand.id}-notification-${i}`, brand.id, i === 0 ? "A conversation needs a human" : "Courier sync completed", i === 0 ? "A customer asked to speak with the team." : "Simulated shipment data is current.", i === 0 ? "handoff" : "sync"]);

}

export async function resetDemoOrg(orgId:string) {
 const brand=brands.find(b=>b.id===orgId);if(!brand)throw new Error("Only seeded demo workspaces can be reset.");
 await withTransaction(async connection=>{
  for(const table of ["uttara_outbox","uttara_notifications","uttara_activity","uttara_resolutions","uttara_messages","uttara_conversations","uttara_returns","uttara_orders","uttara_customers","uttara_knowledge","uttara_automations","uttara_connections","uttara_agent_settings"])await connection.execute(`DELETE FROM ${table} WHERE org_id=?`,[orgId]);
  await seedBrand(connection,brand);
 });
}

if(process.argv[1]?.endsWith("seed.ts"))seed().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{(await getPool()).end();});
