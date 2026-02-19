import { useState, useEffect, useRef } from "react";

// ── Storage ──────────────────────────────────────────────────────────────────
const STORAGE_KEY  = "mise-en-liste-recipes-v3";
const CHECKED_KEY  = "mise-en-liste-checked-v3";
const ENABLED_KEY  = "mise-en-liste-enabled-v3";
const CUSTOM_KEY   = "mise-en-liste-custom-v3";

const load  = async (key, fallback) => { try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; } catch { return fallback; } };
const save  = async (key, val)      => { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { console.error(e); } };

// ── Categories ───────────────────────────────────────────────────────────────
const ALL_CATEGORIES = ["Produce","Meat & Seafood","Dairy & Eggs","Pantry","Spices","Bread & Bakery","Frozen","Beverages","Other"];

const CATEGORY_KEYWORDS = {
  "Produce":       ["vegetable","fruit","herb","lettuce","spinach","kale","tomato","onion","garlic","potato","carrot","celery","pepper","mushroom","zucchini","eggplant","broccoli","cauliflower","cucumber","avocado","lemon","lime","orange","apple","banana","berry","berries","ginger","scallion","green onion","shallot","leek","corn","peas","bean sprout","cilantro","parsley","basil","thyme","rosemary","sage","mint","dill","chive"],
  "Meat & Seafood":["chicken","beef","pork","lamb","turkey","duck","salmon","tuna","shrimp","cod","tilapia","bass","steak","ground","sausage","bacon","ham","prosciutto","pancetta","anchovy","crab","lobster","scallop","clam","mussel","oyster","fish"],
  "Dairy & Eggs":  ["milk","cream","butter","cheese","yogurt","egg","sour cream","cream cheese","ricotta","mozzarella","parmesan","cheddar","brie","feta","gouda","half and half","heavy cream","whipped cream","ice cream"],
  "Pantry":        ["flour","sugar","salt","pepper","oil","vinegar","sauce","paste","broth","stock","can","canned","jar","honey","maple syrup","soy sauce","hot sauce","worcestershire","mustard","ketchup","mayonnaise","bread crumb","panko","cornstarch","baking","vanilla","cocoa","chocolate","pasta","rice","quinoa","lentil","chickpea","bean","oat","cereal"],
  "Spices":        ["cumin","coriander","paprika","turmeric","cinnamon","nutmeg","cardamom","clove","allspice","cayenne","chili","oregano","bay leaf","fennel seed","mustard seed","curry","powder","flake"],
  "Bread & Bakery":["bread","bun","roll","bagel","tortilla","pita","naan","croissant","muffin","baguette"],
  "Frozen":        ["frozen","ice"],
  "Beverages":     ["wine","beer","juice","water","coffee","tea","soda"],
};

const CATEGORY_COLORS = {
  "Produce":"#4ade80","Meat & Seafood":"#f87171","Dairy & Eggs":"#fbbf24",
  "Pantry":"#a78bfa","Spices":"#fb923c","Bread & Bakery":"#d97706",
  "Frozen":"#60a5fa","Beverages":"#34d399","Other":"#94a3b8",
};

function categorize(name) {
  const lower = (name||"").toLowerCase();
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    if (kws.some(k => lower.includes(k))) return cat;
  }
  return "Other";
}

function parseRaw(raw) {
  const t = (raw||"").trim();
  const m = t.match(/^([\d\s\/½¼¾⅓⅔⅛⅜⅝⅞.,]+(?:\s+(?:cups?|tbsp?|tsp?|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|g|kg|ml|l|liters?|litres?|cloves?|slices?|pieces?|cans?|jars?|bunches?|heads?|large|medium|small|pinch|dash|handful|sprigs?|stalks?))?)\s+(.+)/i);
  return m ? { quantity: m[1].trim(), name: m[2].trim() } : { quantity: "", name: t };
}

function makeIngredient(raw) {
  const { quantity, name } = parseRaw(raw);
  return { id: `ing-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, quantity, name, category: categorize(name), raw };
}

function makeCustomIngredient() {
  return { id: `cust-${Date.now()}-${Math.random().toString(36).slice(2,7)}`, quantity: "", name: "", category: "Other" };
}

// ── Edit Modal (shared for recipe ingredients & custom items) ────────────────
function EditModal({ ingredient, title = "Edit Ingredient", onSave, onDelete, onClose }) {
  const [quantity, setQuantity] = useState(ingredient.quantity || "");
  const [name,     setName]     = useState(ingredient.name     || "");
  const [category, setCategory] = useState(ingredient.category || "Other");
  const overlayRef = useRef(null);

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const handleNameChange = (val) => {
    setName(val);
    const auto = categorize(val);
    if (auto !== "Other") setCategory(auto);
  };

  const iStyle = { width:"100%", boxSizing:"border-box", background:"#0a150a", border:"1px solid #3a3a4a", borderRadius:8, color:"#e2e0d8", padding:"11px 13px", fontSize:15, fontFamily:"'Georgia',serif", outline:"none" };

  return (
    <div ref={overlayRef} onClick={e => { if (e.target === overlayRef.current) onClose(); }}
      style={{ position:"fixed", inset:0, zIndex:1000, background:"rgba(0,0,0,0.82)", backdropFilter:"blur(6px)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div style={{ background:"#0f1c2e", borderRadius:"20px 20px 0 0", border:"1px solid #2a2a38", borderBottom:"none", width:"100%", maxWidth:560, padding:"16px 20px 44px", animation:"slideUp 0.22s cubic-bezier(0.34,1.56,0.64,1)" }}>
        <div style={{ width:36, height:4, background:"#2a4a2a", borderRadius:2, margin:"0 auto 20px" }} />
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
          <h2 style={{ margin:0, fontSize:17, fontWeight:"bold", color:"#f0ede4" }}>{title}</h2>
          <button onClick={onClose} style={{ background:"none", border:"none", color:"#555", cursor:"pointer", fontSize:22, lineHeight:1, padding:"2px 6px" }}>✕</button>
        </div>

        <div style={{ marginBottom:14 }}>
          <label style={{ display:"block", fontSize:10, letterSpacing:"0.12em", textTransform:"uppercase", color:"#666", marginBottom:6 }}>Quantity</label>
          <input value={quantity} onChange={e => setQuantity(e.target.value)} placeholder="e.g. 2 cups, 1 lb, 3 cloves" style={iStyle} autoFocus />
        </div>
        <div style={{ marginBottom:16 }}>
          <label style={{ display:"block", fontSize:10, letterSpacing:"0.12em", textTransform:"uppercase", color:"#666", marginBottom:6 }}>Ingredient Name</label>
          <input value={name} onChange={e => handleNameChange(e.target.value)} placeholder="e.g. all-purpose flour" style={iStyle} />
        </div>
        <div style={{ marginBottom:26 }}>
          <label style={{ display:"block", fontSize:10, letterSpacing:"0.12em", textTransform:"uppercase", color:"#666", marginBottom:8 }}>Category</label>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:7 }}>
            {ALL_CATEGORIES.map(cat => {
              const sel = category === cat;
              const col = CATEGORY_COLORS[cat];
              return (
                <button key={cat} onClick={() => setCategory(cat)} style={{ background:sel ? col+"18" : "#0a150a", border:`1.5px solid ${sel ? col : "#1a3a1a"}`, borderRadius:9, padding:"8px 6px", color:sel ? col : "#666", cursor:"pointer", fontSize:11, fontFamily:"'Georgia',serif", fontWeight:sel ? "bold" : "normal", display:"flex", alignItems:"center", gap:6, transition:"all 0.15s" }}>
                  <span style={{ width:8, height:8, borderRadius:"50%", background:col, flexShrink:0 }} />
                  <span style={{ lineHeight:1.2 }}>{cat}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ display:"flex", gap:10 }}>
          {onDelete && (
            <button onClick={onDelete} style={{ flexShrink:0, background:"#1a0f0f", border:"1px solid #4a2222", borderRadius:10, color:"#f87171", cursor:"pointer", padding:"12px 16px", fontSize:16 }}>🗑</button>
          )}
          <button onClick={() => onSave({ quantity: quantity.trim(), name: name.trim(), category })} disabled={!name.trim()}
            style={{ flex:1, background:name.trim() ? "linear-gradient(135deg,#c8b87a,#a89456)" : "#1a3a1a", color:name.trim() ? "#0a150a" : "#555", border:"none", borderRadius:10, padding:"13px", fontSize:14, fontWeight:"bold", cursor:name.trim() ? "pointer" : "not-allowed", fontFamily:"'Georgia',serif" }}>
            Save Changes
          </button>
        </div>
      </div>
      <style>{`@keyframes slideUp { from { transform:translateY(110%); opacity:0; } to { transform:translateY(0); opacity:1; } }`}</style>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  // Core data
  const [recipes,        setRecipes]        = useState([]);
  const [enabledRecipes, setEnabledRecipes] = useState(new Set()); // recipe IDs included in list
  const [customItems,    setCustomItems]    = useState([]);        // manually added items
  const [checkedItems,   setCheckedItems]   = useState(new Set());
  const [storageReady,   setStorageReady]   = useState(false);

  // Add-recipe form
  const [recipeInput,     setRecipeInput]     = useState("");
  const [recipeNameInput, setRecipeNameInput] = useState("");
  const [urlInput,        setUrlInput]        = useState("");
  const [inputMode,       setInputMode]       = useState("url");
  const [photoFile,       setPhotoFile]       = useState(null);
  const [photoPreview,    setPhotoPreview]    = useState(null);
  const [loading,         setLoading]         = useState(false);
  const [loadingStatus,   setLoadingStatus]   = useState("");
  const [error,           setError]           = useState("");
  const [activeTab,       setActiveTab]       = useState("add");

  // Editing
  const [editingItem, setEditingItem] = useState(null); // { type: "recipe"|"custom", recipeId?, ingredientId?, customId? }
  
  // Add-item inline form in list tab
  const [showAddItem,   setShowAddItem]   = useState(false);
  const [newItemName,   setNewItemName]   = useState("");
  const [newItemQty,    setNewItemQty]    = useState("");

  // Dice animation
  const [diceRolling, setDiceRolling] = useState(false);
  const [die1Face,    setDie1Face]    = useState(6);
  const [die2Face,    setDie2Face]    = useState(3);

  // ── Storage load ──────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const [savedRecipes, savedEnabled, savedCustom, savedChecked] = await Promise.all([
        load(STORAGE_KEY,  []),
        load(ENABLED_KEY,  null),
        load(CUSTOM_KEY,   []),
        load(CHECKED_KEY,  []),
      ]);
      setRecipes(savedRecipes);
      // If no saved enabled state, enable all recipes by default
      setEnabledRecipes(new Set(savedEnabled !== null ? savedEnabled : savedRecipes.map(r => r.id)));
      setCustomItems(savedCustom);
      setCheckedItems(new Set(savedChecked));
      setStorageReady(true);
    })();
  }, []);

  useEffect(() => { if (storageReady) save(STORAGE_KEY, recipes); },        [recipes,        storageReady]);
  useEffect(() => { if (storageReady) save(ENABLED_KEY, [...enabledRecipes]); }, [enabledRecipes, storageReady]);
  useEffect(() => { if (storageReady) save(CUSTOM_KEY,  customItems); },    [customItems,    storageReady]);
  useEffect(() => { if (storageReady) save(CHECKED_KEY, [...checkedItems]); }, [checkedItems,   storageReady]);

  // ── Recipe toggle ─────────────────────────────────────────────────────────
  const toggleRecipeEnabled = (id) => {
    setEnabledRecipes(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ── Ingredient editing (recipe items) ────────────────────────────────────
  const getEditingIngredient = () => {
    if (!editingItem || editingItem.type !== "recipe") return null;
    const recipe = recipes.find(r => r.id === editingItem.recipeId);
    return recipe?.ingredients.find(i => i.id === editingItem.ingredientId) || null;
  };

  const getEditingCustom = () => {
    if (!editingItem || editingItem.type !== "custom") return null;
    return customItems.find(i => i.id === editingItem.customId) || null;
  };

  const saveIngredientEdit = ({ quantity, name, category }) => {
    setRecipes(prev => prev.map(r =>
      r.id !== editingItem.recipeId ? r :
      { ...r, ingredients: r.ingredients.map(i => i.id === editingItem.ingredientId ? { ...i, quantity, name, category } : i) }
    ));
    setEditingItem(null);
  };

  const deleteIngredient = () => {
    setRecipes(prev => prev.map(r =>
      r.id !== editingItem.recipeId ? r :
      { ...r, ingredients: r.ingredients.filter(i => i.id !== editingItem.ingredientId) }
    ));
    setEditingItem(null);
  };

  const saveCustomEdit = ({ quantity, name, category }) => {
    setCustomItems(prev => prev.map(i =>
      i.id === editingItem.customId ? { ...i, quantity, name, category } : i
    ));
    setEditingItem(null);
  };

  const deleteCustomItem = () => {
    setCustomItems(prev => prev.filter(i => i.id !== editingItem.customId));
    setEditingItem(null);
  };

  // ── Add custom item (quick-add) ───────────────────────────────────────────
  const addCustomItem = () => {
    if (!newItemName.trim()) return;
    const item = {
      id: `cust-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
      quantity: newItemQty.trim(),
      name: newItemName.trim(),
      category: categorize(newItemName.trim()),
    };
    setCustomItems(prev => [...prev, item]);
    setNewItemName("");
    setNewItemQty("");
    setShowAddItem(false);
  };

  // ── Recipe parsing ────────────────────────────────────────────────────────
  const addRecipeFromParsed = (parsed, name) => {
    const ingredients = (parsed.ingredients || []).map(raw => typeof raw === "string" ? makeIngredient(raw) : raw);
    const newRecipe = { id: Date.now(), name: name || parsed.name || `Recipe ${recipes.length + 1}`, ingredients };
    setRecipes(prev => [...prev, newRecipe]);
    setEnabledRecipes(prev => new Set([...prev, newRecipe.id]));
  };

  const handleUrlSubmit = async () => {
    if (!urlInput.trim()) return;
    setLoading(true); setError(""); setLoadingStatus("Fetching recipe page...");
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1500, tools:[{type:"web_search_20250305",name:"web_search"}],
          messages:[{role:"user",content:`Fetch the recipe from this URL and extract the ingredients: ${urlInput.trim()}\n\nReturn JSON: { "name": string, "ingredients": string[] with quantities }. ONLY JSON, no markdown.`}] })
      });
      const data = await resp.json();
      if (data.error) throw new Error(data.error.message);
      setLoadingStatus("Extracting ingredients...");
      const textBlocks = data.content.filter(b => b.type === "text");
      const parseText = t => JSON.parse(t.replace(/```json|```/g,"").trim());
      if (textBlocks.length === 0) {
        const toolResults = data.content.filter(b => b.type === "tool_use").map(b => ({type:"tool_result",tool_use_id:b.id,content:"done"}));
        const r2 = await fetch("https://api.anthropic.com/v1/messages", {
          method:"POST", headers:{"Content-Type":"application/json"},
          body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1500, tools:[{type:"web_search_20250305",name:"web_search"}],
            messages:[{role:"user",content:`Fetch recipe from: ${urlInput.trim()}\n\nReturn JSON: { "name": string, "ingredients": string[] }. ONLY JSON.`},{role:"assistant",content:data.content},{role:"user",content:toolResults}] })
        });
        const d2 = await r2.json();
        if (d2.error) throw new Error(d2.error.message);
        addRecipeFromParsed(parseText(d2.content.filter(b=>b.type==="text").map(b=>b.text).join("").trim()), recipeNameInput);
      } else {
        addRecipeFromParsed(parseText(textBlocks.map(b=>b.text).join("").trim()), recipeNameInput);
      }
      setUrlInput(""); setRecipeNameInput(""); setActiveTab("list");
    } catch (e) { setError(`Couldn't fetch that URL. Try pasting the text directly. (${e.message})`);
    } finally { setLoading(false); setLoadingStatus(""); }
  };

  const parseIngredients = async (text, name) => {
    setLoading(true); setLoadingStatus("Extracting ingredients..."); setError("");
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000,
          messages:[{role:"user",content:`Extract ingredients from this recipe. Return JSON: { "name": string, "ingredients": string[] with quantities }. ONLY JSON.\n\n${text}`}] })
      });
      const data = await resp.json();
      addRecipeFromParsed(JSON.parse(data.content[0].text.trim().replace(/```json|```/g,"").trim()), name);
      setRecipeInput(""); setRecipeNameInput(""); setActiveTab("list");
    } catch (e) { setError("Couldn't parse ingredients. Make sure you pasted valid recipe text.");
    } finally { setLoading(false); setLoadingStatus(""); }
  };

  const handlePhotoSubmit = async () => {
    if (!photoFile) return;
    setLoading(true); setError(""); setLoadingStatus("Analyzing photo...");
    try {
      const b64 = await new Promise((res,rej) => { const r = new FileReader(); r.onload = () => res(r.result.split(",")[1]); r.onerror = () => rej(new Error("Read failed")); r.readAsDataURL(photoFile); });
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1500,
          messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:photoFile.type||"image/jpeg",data:b64}},{type:"text",text:`Extract ingredients from this recipe image.\n\nIMPORTANT - HelloFresh recipes: These cards list quantities for multiple serving sizes separated by "|" (e.g. "1 | 2 | 3" or "2 | 4 cloves"). If you see this pattern, ALWAYS use only the FIRST number before the first "|". For example "2 | 4 cloves garlic" becomes "2 cloves garlic".\n\nReturn JSON: { "name": string, "ingredients": string[] with quantities }.\nIf it's a photo of a dish, estimate ingredients. ONLY JSON, no markdown.`}]}] })
      });
      const data = await resp.json();
      if (data.error) throw new Error(data.error.message);
      setLoadingStatus("Extracting ingredients...");
      const text = data.content.filter(b=>b.type==="text").map(b=>b.text).join("").trim();
      addRecipeFromParsed(JSON.parse(text.replace(/```json|```/g,"").trim()), recipeNameInput);
      setPhotoFile(null); setPhotoPreview(null); setRecipeNameInput(""); setActiveTab("list");
    } catch (e) { setError(`Couldn't analyze photo. Try a clearer image or paste text. (${e.message})`);
    } finally { setLoading(false); setLoadingStatus(""); }
  };

  // ── Derived list data ─────────────────────────────────────────────────────
  const recipeIngredients = recipes
    .filter(r => enabledRecipes.has(r.id))
    .flatMap(r => r.ingredients.map(i => ({ ...i, recipeId: r.id, recipeName: r.name, source: "recipe" })));

  const customIngredients = customItems.map(i => ({ ...i, source: "custom" }));
  const allIngredients    = [...recipeIngredients, ...customIngredients];

  const grouped    = allIngredients.reduce((acc, item) => { const c = item.category||"Other"; if (!acc[c]) acc[c]=[]; acc[c].push(item); return acc; }, {});
  const sortedCats = Object.keys(grouped).sort();
  const uncheckedCount = allIngredients.filter(i => !checkedItems.has(i.id)).length;

  const toggleItem  = (id) => setCheckedItems(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const clearChecked = () => setCheckedItems(new Set());
  const removeRecipe = (id) => { setRecipes(prev => prev.filter(r => r.id !== id)); setEnabledRecipes(prev => { const n = new Set(prev); n.delete(id); return n; }); };

  const randomizeRecipes = () => {
    if (recipes.length === 0) return;
    setDiceRolling(true);
    const count = Math.min(5, recipes.length);
    // Animate dice faces rapidly for 1.4s then settle
    let elapsed = 0;
    const interval = setInterval(() => {
      setDie1Face(Math.ceil(Math.random() * 6));
      setDie2Face(Math.ceil(Math.random() * 6));
      elapsed += 80;
      if (elapsed >= 1400) {
        clearInterval(interval);
        // Pick random selection
        const shuffled = [...recipes].sort(() => Math.random() - 0.5);
        const picked = new Set(shuffled.slice(0, count).map(r => r.id));
        setEnabledRecipes(picked);
        setDie1Face(Math.ceil(Math.random() * 6));
        setDie2Face(Math.ceil(Math.random() * 6));
        setTimeout(() => setDiceRolling(false), 400);
      }
    }, 80);
  };

  // ── Guard ─────────────────────────────────────────────────────────────────
  if (!storageReady) return (
    <div style={{ minHeight:"100vh", background:"#0d1f0f", display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:16, color:"#888", fontFamily:"'Georgia',serif" }}>
      <div style={{ fontSize:40 }}>🛒</div>
      <div style={{ fontSize:14, color:"#c8b87a" }}>Loading your recipes...</div>
    </div>
  );

  const iStyle = { width:"100%", boxSizing:"border-box", background:"#112210", border:"1px solid #2a2a38", borderRadius:8, color:"#e2e0d8", padding:"10px 14px", fontSize:14, fontFamily:"'Georgia',serif", outline:"none" };
  const lStyle = { display:"block", fontSize:11, letterSpacing:"0.1em", textTransform:"uppercase", color:"#888", marginBottom:6 };
  const isDisabled = loading || (inputMode==="url" ? !urlInput.trim() : inputMode==="photo" ? !photoFile : !recipeInput.trim());

  const editingIngredient = getEditingIngredient();
  const editingCustom     = getEditingCustom();

  return (
    <div style={{ minHeight:"100vh", background:"#0d1f0f", fontFamily:"'Georgia',serif", color:"#e2e0d8", padding:"0 0 80px 0" }}>

      {/* ── Edit modal for recipe ingredients ── */}
      {editingItem?.type === "recipe" && editingIngredient && (
        <EditModal ingredient={editingIngredient} title="Edit Ingredient" onSave={saveIngredientEdit} onDelete={deleteIngredient} onClose={() => setEditingItem(null)} />
      )}

      {/* ── Edit modal for custom items ── */}
      {editingItem?.type === "custom" && editingCustom && (
        <EditModal ingredient={editingCustom} title="Edit Item" onSave={saveCustomEdit} onDelete={deleteCustomItem} onClose={() => setEditingItem(null)} />
      )}

      {/* ── Header ── */}
      <div style={{ background:"linear-gradient(135deg,#0d1b2e 0%,#0a1520 100%)", borderBottom:"1px solid #1a3a5c", padding:"28px 24px 0", position:"sticky", top:0, zIndex:100, backdropFilter:"blur(12px)" }}>
        <div style={{ maxWidth:640, margin:"0 auto" }}>
          <div style={{ display:"flex", alignItems:"baseline", gap:10, marginBottom:20 }}>
            <span style={{ fontSize:26, color:"#f0ede4" }}>🛒</span>
            <h1 style={{ margin:0, fontSize:22, fontWeight:"bold", letterSpacing:"-0.3px", color:"#f0ede4" }}>Anderson Emerton Grocery App</h1>
            <span style={{ fontSize:12, color:"#666", fontStyle:"italic", marginLeft:4 }}>your family grocery list</span>
          </div>
          <div style={{ display:"flex" }}>
            {["add","list"].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{ background:"none", border:"none", borderBottom:activeTab===tab ? "2px solid #c8b87a" : "2px solid transparent", color:activeTab===tab ? "#c8b87a" : "#888", padding:"10px 20px", cursor:"pointer", fontSize:13, letterSpacing:"0.05em", textTransform:"uppercase", fontFamily:"inherit", transition:"all 0.2s" }}>
                {tab==="add" ? "Add Recipe" : `Grocery List${allIngredients.length>0 ? ` (${uncheckedCount})` : ""}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth:640, margin:"0 auto", padding:"24px 16px" }}>

        {/* ══ ADD RECIPE TAB ══════════════════════════════════════════════════ */}
        {activeTab === "add" && (
          <div>
            {/* Mode toggle */}
            <div style={{ display:"flex", background:"#112210", borderRadius:10, padding:4, marginBottom:20, border:"1px solid #2a2a38" }}>
              {[["url","🔗 URL"],["photo","📷 Photo"],["text","📋 Text"]].map(([mode,label]) => (
                <button key={mode} onClick={() => { setInputMode(mode); setError(""); setPhotoFile(null); setPhotoPreview(null); }} style={{ flex:1, background:inputMode===mode ? "#c8b87a" : "none", color:inputMode===mode ? "#0a150a" : "#888", border:"none", borderRadius:7, padding:"9px", cursor:"pointer", fontSize:13, fontWeight:inputMode===mode ? "bold" : "normal", fontFamily:"inherit", transition:"all 0.2s" }}>{label}</button>
              ))}
            </div>

            <div style={{ marginBottom:12 }}>
              <label style={lStyle}>Recipe Name (optional)</label>
              <input value={recipeNameInput} onChange={e => setRecipeNameInput(e.target.value)} placeholder="e.g. Grandma's Lasagna" style={iStyle} />
            </div>

            {inputMode === "url" && (
              <div style={{ marginBottom:16 }}>
                <label style={lStyle}>Recipe URL *</label>
                <input value={urlInput} onChange={e => setUrlInput(e.target.value)} placeholder="https://www.seriouseats.com/..." style={iStyle} onKeyDown={e => e.key==="Enter" && urlInput.trim() && !loading && handleUrlSubmit()} />
                <p style={{ color:"#555", fontSize:12, marginTop:8, lineHeight:1.5 }}>Works with NYT Cooking, Serious Eats, Bon Appétit, AllRecipes, Food Network, and more.</p>
              </div>
            )}

            {inputMode === "photo" && (
              <div style={{ marginBottom:16 }}>
                <label style={lStyle}>Recipe Photo *</label>
                <input id="photo-upload" type="file" accept="image/*" capture="environment" style={{ display:"none" }} onChange={e => { const f=e.target.files?.[0]; if(!f) return; setPhotoFile(f); setError(""); setPhotoPreview(URL.createObjectURL(f)); }} />
                {!photoPreview ? (
                  <label htmlFor="photo-upload" style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:10, border:"2px dashed #2a2a38", borderRadius:12, padding:"40px 20px", cursor:"pointer", background:"#112210" }}>
                    <span style={{ fontSize:40 }}>📷</span>
                    <span style={{ color:"#c8b87a", fontSize:14, fontWeight:"bold" }}>Tap to take a photo or upload</span>
                    <span style={{ color:"#555", fontSize:12, textAlign:"center", lineHeight:1.5 }}>Handwritten recipes, cookbook pages, printed recipes, or a photo of a finished dish</span>
                  </label>
                ) : (
                  <div style={{ position:"relative" }}>
                    <img src={photoPreview} alt="Preview" style={{ width:"100%", borderRadius:12, border:"1px solid #2a2a38", maxHeight:320, objectFit:"cover", display:"block" }} />
                    <button onClick={() => { setPhotoFile(null); setPhotoPreview(null); document.getElementById("photo-upload").value=""; }} style={{ position:"absolute", top:10, right:10, background:"rgba(0,0,0,0.7)", border:"none", borderRadius:"50%", width:30, height:30, color:"#fff", cursor:"pointer", fontSize:14, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
                  </div>
                )}
              </div>
            )}

            {inputMode === "text" && (
              <div style={{ marginBottom:16 }}>
                <label style={lStyle}>Recipe Text *</label>
                <textarea value={recipeInput} onChange={e => setRecipeInput(e.target.value)} placeholder="Paste the full recipe here..." rows={12} style={{ ...iStyle, resize:"vertical", lineHeight:1.6 }} />
              </div>
            )}

            {error && <div style={{ background:"#2d1a1a", border:"1px solid #5a2a2a", borderRadius:8, padding:"10px 14px", color:"#f87171", fontSize:13, marginBottom:14, lineHeight:1.5 }}>{error}</div>}
            {loading && loadingStatus && <div style={{ background:"#112210", border:"1px solid #2a2a38", borderRadius:8, padding:"10px 14px", color:"#c8b87a", fontSize:13, marginBottom:14, display:"flex", alignItems:"center", gap:8 }}>⏳ {loadingStatus}</div>}

            <button onClick={() => { if(inputMode==="url") handleUrlSubmit(); else if(inputMode==="photo") handlePhotoSubmit(); else recipeInput.trim() && parseIngredients(recipeInput,recipeNameInput); }} disabled={isDisabled}
              style={{ width:"100%", background:isDisabled ? "#1a3a1a" : "linear-gradient(135deg,#c8b87a,#a89456)", color:isDisabled ? "#555" : "#0a150a", border:"none", borderRadius:8, padding:"14px", fontSize:14, fontWeight:"bold", cursor:isDisabled ? "not-allowed" : "pointer", letterSpacing:"0.05em", fontFamily:"inherit", transition:"all 0.2s" }}>
              {loading ? (inputMode==="url" ? "🌐 Fetching recipe..." : inputMode==="photo" ? "📷 Analyzing photo..." : "✨ Extracting ingredients...") : (inputMode==="url" ? "Fetch & Extract Ingredients →" : inputMode==="photo" ? "Analyze Photo & Extract Ingredients →" : "Extract Ingredients →")}
            </button>

            {/* ── Saved Recipes with toggles ── */}
            {recipes.length > 0 && (
              <div style={{ marginTop:32 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                  <div style={{ fontSize:11, letterSpacing:"0.1em", textTransform:"uppercase", color:"#888" }}>Saved Recipes</div>
                  <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                    <button onClick={randomizeRecipes} disabled={diceRolling || recipes.length === 0} title="Pick 5 random recipes" style={{ background: diceRolling ? "#1a2a1a" : "linear-gradient(135deg,#2a4a2a,#1a3a1a)", border:"1px solid #3a6a3a", borderRadius:6, color: diceRolling ? "#555" : "#c8b87a", cursor: diceRolling || recipes.length === 0 ? "default" : "pointer", padding:"3px 10px", fontSize:11, display:"flex", alignItems:"center", gap:5, transition:"all 0.2s" }}>
                      <span style={{ fontSize:13 }}>🎲</span> Randomize 5
                    </button>
                    <button onClick={() => { setRecipes([]); setEnabledRecipes(new Set()); setCheckedItems(new Set()); }} style={{ background:"none", border:"1px solid #3a2020", borderRadius:6, color:"#f87171", cursor:"pointer", padding:"3px 10px", fontSize:11 }}>Clear All</button>
                  </div>
                </div>
                <p style={{ fontSize:12, color:"#555", marginBottom:12, lineHeight:1.5 }}>Toggle recipes on/off to control which ones appear in your grocery list.</p>
                {recipes.map(r => {
                  const enabled = enabledRecipes.has(r.id);
                  return (
                    <div key={r.id} style={{ background:"#112210", border:`1px solid ${enabled ? "#2a4a3a" : "#1a3a1a"}`, borderRadius:10, padding:"12px 14px", marginBottom:10, display:"flex", alignItems:"center", gap:12, transition:"all 0.2s", opacity: enabled ? 1 : 0.55 }}>
                      {/* Toggle checkbox */}
                      <div onClick={() => toggleRecipeEnabled(r.id)} style={{ width:22, height:22, borderRadius:6, border:`2px solid ${enabled ? "#c8b87a" : "#2a4a2a"}`, background:enabled ? "#c8b87a" : "transparent", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", flexShrink:0, transition:"all 0.2s" }}>
                        {enabled && <span style={{ color:"#0a150a", fontSize:13, fontWeight:"bold", lineHeight:1 }}>✓</span>}
                      </div>
                      {/* Info */}
                      <div style={{ flex:1, cursor:"pointer" }} onClick={() => toggleRecipeEnabled(r.id)}>
                        <div style={{ fontWeight:"bold", fontSize:14, color: enabled ? "#f0ede4" : "#777" }}>{r.name}</div>
                        <div style={{ color:"#666", fontSize:12, marginTop:2 }}>
                          {r.ingredients.length} ingredients
                          {enabled
                            ? <span style={{ color:"#c8b87a", marginLeft:6 }}>· included in list</span>
                            : <span style={{ color:"#555", marginLeft:6 }}>· excluded from list</span>}
                        </div>
                      </div>
                      {/* Remove */}
                      <button onClick={() => removeRecipe(r.id)} style={{ background:"none", border:"1px solid #3a2a2a", borderRadius:6, color:"#f87171", cursor:"pointer", padding:"4px 10px", fontSize:12, flexShrink:0 }}>Remove</button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ══ GROCERY LIST TAB ════════════════════════════════════════════════ */}
        {activeTab === "list" && (
          <div>
            {allIngredients.length === 0 && !showAddItem ? (
              <div style={{ textAlign:"center", padding:"60px 20px", color:"#555" }}>
                <div style={{ fontSize:48, marginBottom:16 }}>🥕</div>
                <div style={{ fontSize:16, marginBottom:8 }}>No groceries yet</div>
                <div style={{ fontSize:13, marginBottom:24 }}>Add a recipe or add items manually below</div>
                <div style={{ display:"flex", gap:10, justifyContent:"center", flexWrap:"wrap" }}>
                  <button onClick={() => setActiveTab("add")} style={{ background:"#c8b87a", color:"#0a150a", border:"none", borderRadius:8, padding:"10px 20px", cursor:"pointer", fontWeight:"bold", fontFamily:"inherit" }}>Add Recipe</button>
                  <button onClick={() => setShowAddItem(true)} style={{ background:"#112210", color:"#c8b87a", border:"1px solid #c8b87a", borderRadius:8, padding:"10px 20px", cursor:"pointer", fontWeight:"bold", fontFamily:"inherit" }}>+ Add Item</button>
                </div>
              </div>
            ) : (
              <>
                {/* Stats + controls row */}
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
                  <div style={{ fontSize:13, color:"#888" }}>{uncheckedCount} of {allIngredients.length} items remaining</div>
                  {checkedItems.size > 0 && (
                    <button onClick={clearChecked} style={{ background:"none", border:"1px solid #2a2a38", borderRadius:6, color:"#888", cursor:"pointer", padding:"4px 12px", fontSize:12, fontFamily:"inherit" }}>Clear checked</button>
                  )}
                </div>

                {/* ── Add Item Form ── */}
                {showAddItem ? (
                  <div style={{ background:"#112210", border:"1px solid #c8b87a44", borderRadius:12, padding:"16px", marginBottom:20 }}>
                    <div style={{ fontSize:11, letterSpacing:"0.1em", textTransform:"uppercase", color:"#c8b87a", marginBottom:12, fontWeight:"bold" }}>New Item</div>
                    <div style={{ display:"flex", gap:8, marginBottom:10 }}>
                      <input value={newItemQty} onChange={e => setNewItemQty(e.target.value)} placeholder="Qty" style={{ ...iStyle, width:90, flexShrink:0 }} />
                      <input value={newItemName} onChange={e => setNewItemName(e.target.value)} placeholder="Item name…" style={iStyle}
                        onKeyDown={e => { if (e.key==="Enter") addCustomItem(); if (e.key==="Escape") { setShowAddItem(false); setNewItemName(""); setNewItemQty(""); } }} autoFocus />
                    </div>
                    <div style={{ display:"flex", gap:8 }}>
                      <button onClick={() => { setShowAddItem(false); setNewItemName(""); setNewItemQty(""); }} style={{ flex:1, background:"none", border:"1px solid #2a2a38", borderRadius:8, color:"#888", cursor:"pointer", padding:"9px", fontSize:13, fontFamily:"inherit" }}>Cancel</button>
                      <button onClick={addCustomItem} disabled={!newItemName.trim()} style={{ flex:2, background:newItemName.trim() ? "linear-gradient(135deg,#c8b87a,#a89456)" : "#1a3a1a", color:newItemName.trim() ? "#0a150a" : "#555", border:"none", borderRadius:8, padding:"9px", fontSize:13, fontWeight:"bold", cursor:newItemName.trim() ? "pointer" : "not-allowed", fontFamily:"inherit" }}>Add to List</button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setShowAddItem(true)} style={{ width:"100%", background:"#112210", border:"1px dashed #3a3a50", borderRadius:10, color:"#888", cursor:"pointer", padding:"11px", fontSize:13, fontFamily:"inherit", marginBottom:20, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                    <span style={{ fontSize:16, color:"#c8b87a" }}>+</span> Add item manually
                  </button>
                )}

                {/* ── Grouped ingredient list ── */}
                {sortedCats.map(cat => (
                  <div key={cat} style={{ marginBottom:24 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                      <div style={{ width:10, height:10, borderRadius:"50%", background:CATEGORY_COLORS[cat]||"#94a3b8", flexShrink:0 }} />
                      <span style={{ fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", color:"#888", fontWeight:"bold" }}>{cat}</span>
                      <div style={{ flex:1, height:"1px", background:"#1a3a1a" }} />
                      <span style={{ fontSize:11, color:"#555" }}>{grouped[cat].length}</span>
                    </div>

                    {grouped[cat].map(item => {
                      const checked = checkedItems.has(item.id);
                      const isCustom = item.source === "custom";
                      return (
                        <div key={item.id} style={{ display:"flex", alignItems:"stretch", gap:6, marginBottom:5 }}>
                          {/* Tap-to-check row */}
                          <div onClick={() => toggleItem(item.id)} style={{ flex:1, display:"flex", alignItems:"flex-start", gap:12, padding:"10px 14px", borderRadius:8, background:checked ? "#0a180a" : "#112210", border:`1px solid ${checked ? "#0f260f" : isCustom ? "#1a3a2a" : "#1a3a1a"}`, cursor:"pointer", transition:"all 0.15s", opacity:checked ? 0.45 : 1 }}>
                            <div style={{ width:18, height:18, borderRadius:4, flexShrink:0, marginTop:2, border:`2px solid ${checked ? CATEGORY_COLORS[cat] : "#2a4a2a"}`, background:checked ? CATEGORY_COLORS[cat] : "transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s" }}>
                              {checked && <span style={{ color:"#0a150a", fontSize:11, fontWeight:"bold" }}>✓</span>}
                            </div>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontSize:14, color:checked ? "#444" : "#e2e0d8", textDecoration:checked ? "line-through" : "none", transition:"all 0.15s", wordBreak:"break-word" }}>
                                {item.quantity && <span style={{ color:checked ? "#3a3a3a" : "#c8b87a", fontStyle:"italic", marginRight:5 }}>{item.quantity}</span>}
                                {item.name}
                                {isCustom && <span style={{ marginLeft:6, fontSize:10, color:"#3a3a5a", background:"#0f2010", padding:"1px 5px", borderRadius:3 }}>custom</span>}
                              </div>
                              {recipes.filter(r=>enabledRecipes.has(r.id)).length > 1 && item.recipeName && (
                                <div style={{ fontSize:11, color:"#444", marginTop:2 }}>{item.recipeName}</div>
                              )}
                            </div>
                          </div>
                          {/* Edit btn */}
                          <button
                            onClick={() => isCustom
                              ? setEditingItem({ type:"custom", customId: item.id })
                              : setEditingItem({ type:"recipe", recipeId: item.recipeId, ingredientId: item.id })}
                            style={{ flexShrink:0, width:38, background:"#112210", border:"1px solid #2a2a38", borderRadius:8, color:"#555", cursor:"pointer", fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.15s" }}
                            title="Edit item">✏️</button>
                        </div>
                      );
                    })}
                  </div>
                ))}

                {/* Copy to clipboard */}
                <button
                  onClick={() => { const t = sortedCats.map(cat => `${cat}:\n${grouped[cat].map(i=>`• ${[i.quantity,i.name].filter(Boolean).join(" ")}`).join("\n")}`).join("\n\n"); navigator.clipboard?.writeText(t); }}
                  style={{ width:"100%", marginTop:8, background:"none", border:"1px solid #2a2a38", borderRadius:8, color:"#888", cursor:"pointer", padding:"12px", fontSize:13, fontFamily:"inherit", letterSpacing:"0.04em" }}>
                  📋 Copy List to Clipboard
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Dice animation overlay ── */}
      {diceRolling && (
        <div style={{ position:"fixed", inset:0, zIndex:2000, pointerEvents:"none", overflow:"hidden" }}>
          {/* Die 1 — rolls from left */}
          <div style={{ position:"absolute", animation:"diceRoll1 1.8s cubic-bezier(0.25,0.46,0.45,0.94) forwards", top:"42%", fontSize:72, filter:"drop-shadow(0 8px 24px rgba(0,0,0,0.7))", userSelect:"none" }}>
            {["","⚀","⚁","⚂","⚃","⚄","⚅"][die1Face]}
          </div>
          {/* Die 2 — rolls from right */}
          <div style={{ position:"absolute", animation:"diceRoll2 1.8s cubic-bezier(0.25,0.46,0.45,0.94) forwards", top:"52%", fontSize:72, filter:"drop-shadow(0 8px 24px rgba(0,0,0,0.7))", userSelect:"none" }}>
            {["","⚀","⚁","⚂","⚃","⚄","⚅"][die2Face]}
          </div>
          {/* Flash overlay */}
          <div style={{ position:"absolute", inset:0, background:"radial-gradient(ellipse at center, rgba(200,184,122,0.08) 0%, transparent 70%)", animation:"flashFade 1.8s ease-out forwards" }} />
          <style>{`
            @keyframes diceRoll1 {
              0%   { left: -100px; top: 30%; transform: rotate(0deg) scale(0.6); opacity:0; }
              15%  { opacity:1; }
              40%  { left: 30%; top: 38%; transform: rotate(360deg) scale(1.1); }
              60%  { left: 55%; top: 44%; transform: rotate(540deg) scale(1); }
              80%  { left: 75%; top: 40%; transform: rotate(680deg) scale(1.05); }
              100% { left: 110%; top: 36%; transform: rotate(720deg) scale(0.8); opacity:0.2; }
            }
            @keyframes diceRoll2 {
              0%   { right: -100px; left:auto; top: 55%; transform: rotate(0deg) scale(0.6); opacity:0; }
              15%  { opacity:1; }
              40%  { right:auto; left: 55%; top: 52%; transform: rotate(-360deg) scale(1.1); }
              60%  { left: 35%; top: 56%; transform: rotate(-540deg) scale(1); }
              80%  { left: 15%; top: 50%; transform: rotate(-680deg) scale(1.05); }
              100% { left: -80px; top: 54%; transform: rotate(-720deg) scale(0.8); opacity:0.2; }
            }
            @keyframes flashFade {
              0%   { opacity:0; }
              20%  { opacity:1; }
              100% { opacity:0; }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
