import React, { useState, useEffect, useRef } from "react";

// --- 아이콘 ---
const FiLink = () => (
  <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
  </svg>
);
const FiEdit = () => (
  <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
  </svg>
);

// --- 유틸리티 ---
const getLocal = (key, def) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; } };
const setLocal = (key, val) => { localStorage.setItem(key, JSON.stringify(val)); };
const ensureArray = (v, fallback = []) => Array.isArray(v) ? v : (v == null ? fallback : [v]);
const formatLink = (url) => { if (!url) return ""; return /^https?:\/\//i.test(url) ? url : `https://${url}`; };

export default function MealPlannerApp() {
  const [page, setPage] = useState("calendar");
  const [menus, setMenus] = useState(() => getLocal("menus", []));
  const [fridge, setFridge] = useState(() => getLocal("fridge", {}));
  const [plans, setPlans] = useState(() => getLocal("plans", {}));
  const [ingredients, setIngredients] = useState(() => getLocal("ingredients", ["양파","감자","마늘","대파","김치","두부","돼지고기","소고기","닭고기","계란","당근","버섯","고추"]));

  const [menuName, setMenuName] = useState("");
  const [menuCategory, setMenuCategory] = useState("한식");
  const [menuLink, setMenuLink] = useState("");
  const [ingredientInput, setIngredientInput] = useState("");
  const [ingredientList, setIngredientList] = useState([]);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [editingMenu, setEditingMenu] = useState(null);

  const [menuSearch, setMenuSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("전체");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [shopping, setShopping] = useState([]);
  const [shoppingChecked, setShoppingChecked] = useState({});
  const [fridgeInput, setFridgeInput] = useState({ 실온:"", 냉장:"", 냉동:"" });
  const [calendarSearch, setCalendarSearch] = useState({});
  const [randomRecommend, setRandomRecommend] = useState([]);
  const [fridgeRecommend, setFridgeRecommend] = useState([]);

  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());

  useEffect(()=>setLocal("menus",menus),[menus]);
  useEffect(()=>setLocal("fridge",fridge),[fridge]);
  useEffect(()=>setLocal("plans",plans),[plans]);
  useEffect(()=>setLocal("ingredients",ingredients),[ingredients]);

  const locations=["실온","냉장","냉동"];
  const categoryOptions=["전체","한식","중식","일식","양식","간식","야식"];

  // --- 로직 핸들러 ---
  const addIngredient = () => {
    const value = ingredientInput.trim();
    if(!value) return;
    if(!ingredients.includes(value)) setIngredients([...ingredients, value]);
    if(!ingredientList.includes(value)) setIngredientList([...ingredientList, value]);
    setIngredientInput("");
  };

  const addMenu = () => {
    if(!menuName || ingredientList.length===0) return alert("이름과 재료를 입력해주세요.");
    const newMenu={name:menuName,category:menuCategory,link:menuLink,ingredients:[...ingredientList]};
    if(editingMenu){
      setMenus(menus.map(m=>m.name===editingMenu.name?newMenu:m));
      setEditingMenu(null);
    } else {
      if(menus.some(m=>m.name===menuName)) return alert("이미 있는 메뉴입니다.");
      setMenus([...menus,newMenu]);
    }
    setMenuName(""); setMenuLink(""); setIngredientList([]); setShowAddMenu(false);
  };

  const generateThisWeekShopping = () => {
    const today=new Date(); const d=today.getDay();
    const diff=today.getDate()-d+(d===0?-6:1);
    const monday=new Date(today.setDate(diff));
    const sunday=new Date(new Date(monday).setDate(monday.getDate()+6));
    const sStr=monday.toISOString().slice(0,10);
    const eStr=sunday.toISOString().slice(0,10);
    setStart(sStr); setEnd(eStr);
    
    let need=new Set();
    Object.entries(plans).forEach(([date,menusArr])=>{
      const d=new Date(date);
      if(d>=monday && d<=sunday){
        ensureArray(menusArr).forEach(mName=>{
          const m=menus.find(x=>x.name===mName);
          if(m) m.ingredients.forEach(i=>need.add(i));
        });
      }
    });
    setShopping([...need].filter(i=>!fridge[i]?.have));
    setPage("shopping");
  };

  const toggleFridge = (name) => {
    const c = {...fridge};
    c[name] = {...c[name], have: !c[name].have};
    setFridge(c);
  };

  const rawFirstDay = new Date(currentYear, currentMonth, 1).getDay();
  const firstDay = rawFirstDay === 0 ? 6 : rawFirstDay - 1;
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const days = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8 min-h-screen bg-slate-50/30">
      <style>{`
        @font-face { font-family: 'Recipekorea'; src: url('https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_2001@1.1/Recipekorea.woff') format('woff'); }
        @font-face { font-family: 'NanumSquare'; src: url('https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_two@1.0/NanumSquare.woff') format('woff'); }
        body, button, input, select, textarea, div, span, p { font-family: 'NanumSquare', sans-serif; letter-spacing: -0.02em; }
        .font-reco { font-family: 'Recipekorea', sans-serif; color: #2c9158; }
        .bg-brand { background-color: #2c9158; }
        .text-brand { color: #2c9158; }
        .ring-brand:focus { --tw-ring-color: #2c9158; }
        .border-brand { border-color: #2c9158; }
      `}</style>

      {/* 헤더 */}
      <h1 className="text-4xl font-reco tracking-tight mb-4">마이 리틀 키친</h1>

      {/* 내비게이션 */}
      <nav className="flex gap-2 flex-wrap bg-white p-2 rounded-2xl w-fit shadow-sm border border-slate-100">
        {["calendar","dashboard","recipes","fridge","shopping"].map(p=>
          <button key={p} onClick={()=>setPage(p)} 
            className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${page===p ? "bg-brand text-white shadow-md" : "text-slate-500 hover:bg-slate-50"}`}>
            {p==="calendar"?"식단표":p==="dashboard"?"추천":p==="recipes"?"레시피":p==="fridge"?"냉장고":"장보기"}
          </button>
        )}
      </nav>

      {/* --- 식단표 --- */}
      {page==="calendar" && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="flex justify-between items-center bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-6">
              <button className="p-2 text-slate-400 hover:text-brand transition-colors" onClick={()=>{const prev=new Date(currentYear,currentMonth-1,1); setCurrentYear(prev.getFullYear()); setCurrentMonth(prev.getMonth());}}>◀</button>
              <h2 className="text-2xl font-reco">{currentYear}년 {currentMonth+1}월</h2>
              <button className="p-2 text-slate-400 hover:text-brand transition-colors" onClick={()=>{const next=new Date(currentYear,currentMonth+1,1); setCurrentYear(next.getFullYear()); setCurrentMonth(next.getMonth());}}>▶</button>
            </div>
            <button className="bg-brand text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-green-900/10 hover:opacity-90 transition-all" onClick={generateThisWeekShopping}>이번주 장보기</button>
          </div>
          <div className="grid grid-cols-7 gap-4 bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
            {["월","화","수","목","금","토","일"].map(d=><div key={d} className={`text-center font-bold text-xs uppercase tracking-widest pb-4 ${d === '일' ? 'text-red-400' : 'text-slate-300'}`}>{d}</div>)}
            {days.map((day,i)=>{
              if(!day) return <div key={`empty-${i}`} className="aspect-square opacity-0"/>;
              const dateKey=`${currentYear}-${String(currentMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
              const meals=ensureArray(plans[dateKey],[""]);
              return (
                <div key={day} className="bg-slate-50/50 p-3 rounded-2xl flex flex-col gap-2 min-h-[140px] border border-transparent hover:border-brand/30 transition-all group">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-400 text-xs group-hover:text-brand">{day}</span>
                    <button className="text-brand opacity-0 group-hover:opacity-100 font-bold transition-opacity" onClick={()=>setPlans({...plans,[dateKey]:[...meals,""]})}>+</button>
                  </div>
                  {meals.map((meal,idx)=>{
                    const key=dateKey+idx;
                    const savedMenu=menus.find(m=>m.name===meal);
                    return (
                      <div key={idx} className="flex items-center gap-1 group/item">
                        <input className="bg-white text-[11px] w-full p-2 rounded-xl border-none shadow-sm focus:ring-2 focus:ring-brand/20 outline-none" 
                          placeholder="메뉴 입력..." value={calendarSearch[key]||meal}
                          onChange={e=>setCalendarSearch({...calendarSearch,[key]:e.target.value})}
                          onKeyDown={e=>{
                            if(e.key==="Enter"){
                              const res=menus.filter(m=>m.name.includes(e.target.value))[0]?.name || e.target.value;
                              const current=ensureArray(plans[dateKey],[]); current[idx]=res;
                              setPlans({...plans,[dateKey]:current}); setCalendarSearch({...calendarSearch,[key]:""});
                            }
                          }}
                        />
                        {savedMenu?.link && <button onClick={()=>window.open(formatLink(savedMenu.link))} className="text-brand text-xs"><FiLink/></button>}
                        <button className="text-slate-300 hover:text-red-400 text-xs" onClick={()=>{const c=ensureArray(plans[dateKey],[]).filter((_,i)=>i!==idx); setPlans({...plans,[dateKey]:c});}}>×</button>
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* --- 레시피 --- */}
      {page==="recipes" && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-reco">레시피 보관함</h2>
            <button className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold shadow-lg hover:-translate-y-1 transition-all" onClick={()=>setShowAddMenu(!showAddMenu)}>+ 새 메뉴</button>
          </div>
          
          {showAddMenu && (
            <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select className="p-4 rounded-2xl border-slate-100 bg-slate-50 focus:ring-2 focus:ring-brand/20 outline-none transition-all" value={menuCategory} onChange={e=>setMenuCategory(e.target.value)}>
                  {categoryOptions.slice(1).map(c=><option key={c}>{c}</option>)}
                </select>
                <input className="p-4 rounded-2xl border-slate-100 bg-slate-50 focus:ring-2 focus:ring-brand/20 outline-none" placeholder="메뉴 이름" value={menuName} onChange={e=>setMenuName(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <input className="flex-1 p-4 rounded-2xl border-slate-100 bg-slate-50 focus:ring-2 focus:ring-brand/20 outline-none" placeholder="재료 입력 후 엔터" value={ingredientInput} onChange={e=>setIngredientInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter") addIngredient();}}/>
                <button onClick={addIngredient} className="bg-brand text-white px-6 rounded-2xl font-bold">추가</button>
              </div>
              <div className="flex flex-wrap gap-2">{ingredientList.map(i=><span key={i} className="bg-green-50 text-brand px-4 py-2 rounded-full text-xs font-bold border border-green-100">{i}<button className="ml-2 text-red-400" onClick={()=>setIngredientList(ingredientList.filter(x=>x!==i))}>×</button></span>)}</div>
              <input className="w-full p-4 rounded-2xl border-slate-100 bg-slate-50 focus:ring-2 focus:ring-brand/20 outline-none" placeholder="레시피 URL" value={menuLink} onChange={e=>setMenuLink(e.target.value)}/>
              <button className="bg-brand text-white p-4 rounded-2xl w-full font-bold text-lg shadow-lg hover:shadow-brand/20" onClick={addMenu}>레시피 저장</button>
            </div>
          )}

          <div className="flex gap-3">
            <input className="flex-1 p-4 rounded-2xl border-none shadow-sm bg-white focus:ring-2 focus:ring-brand/20 outline-none" placeholder="검색..." value={menuSearch} onChange={e=>setMenuSearch(e.target.value)}/>
            <select className="p-4 rounded-2xl border-none shadow-sm bg-white focus:ring-2 focus:ring-brand/20 outline-none font-bold text-brand" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}>
              {categoryOptions.map(c=><option key={c}>{c}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {menus.filter(m=>(categoryFilter==="전체"||m.category===categoryFilter)&&m.name.includes(menuSearch)).map(m=>(
              <div key={m.name} className="p-6 bg-white rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-all relative group overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-brand/10 group-hover:bg-brand transition-colors"></div>
                <div className="flex justify-between items-start mb-4">
                  <span className="text-[10px] font-bold text-brand bg-green-50 px-2 py-1 rounded-md">{m.category}</span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={()=>{setEditingMenu(m); setMenuName(m.name); setIngredientList(m.ingredients); setShowAddMenu(true);}} className="text-slate-400 hover:text-brand"><FiEdit/></button>
                    <button onClick={()=>setMenus(menus.filter(x=>x.name!==m.name))} className="text-slate-400 hover:text-red-500">×</button>
                  </div>
                </div>
                <h3 className="text-xl font-bold mb-2 text-slate-800">{m.name}</h3>
                <p className="text-xs text-slate-400 line-clamp-2">{m.ingredients.join(", ")}</p>
                {m.link && <button onClick={()=>window.open(formatLink(m.link))} className="mt-4 flex items-center gap-2 text-xs font-bold text-brand hover:underline"><FiLink/> 레시피 보기</button>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- 냉장고 --- */}
      {page==="fridge" && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <h2 className="text-2xl font-reco">냉장고 관리</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {locations.map(loc=>(
              <div key={loc} className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col gap-4">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-brand"></div> {loc}
                </h3>
                <input className="w-full p-3.5 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-brand/20 text-sm outline-none" placeholder="재료 추가..." value={fridgeInput[loc]} 
                  onChange={e=>setFridgeInput({...fridgeInput,[loc]:e.target.value})} 
                  onKeyDown={e=>{if(e.key==="Enter" && fridgeInput[loc]){setFridge({...fridge,[fridgeInput[loc]]:{have:true,location:loc}}); setFridgeInput({...fridgeInput,[loc]:""});}}}
                />
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {Object.entries(fridge).filter(([_,d])=>d.location===loc).map(([name,d])=>(
                    <div key={name} className="flex justify-between items-center group bg-slate-50/50 p-3 rounded-2xl hover:bg-white hover:shadow-sm transition-all border border-transparent hover:border-slate-100">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" className="w-5 h-5 rounded-lg border-slate-200 text-brand focus:ring-brand/20 transition-all" checked={d.have} onChange={()=>toggleFridge(name)}/> 
                        <span className={`text-sm font-bold transition-all ${d.have ? "text-slate-700" : "text-slate-300 line-through"}`}>{name}</span>
                      </label>
                      <button className="text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all" onClick={()=>{const c={...fridge}; delete c[name]; setFridge(c);}}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- 장보기 --- */}
      {page==="shopping" && (
        <div className="max-w-2xl mx-auto space-y-8 animate-in slide-in-from-bottom-8 duration-500">
          <div className="text-center space-y-3">
            <h2 className="text-3xl font-reco">장보기 리스트</h2>
            <p className="text-slate-400 text-sm font-medium">부족한 재료를 모았습니다</p>
          </div>
          <div className="bg-white p-8 rounded-[3rem] shadow-xl border border-slate-100 min-h-[400px] flex flex-col relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-brand/10"></div>
            {shopping.length > 0 ? (
              <div className="space-y-1">
                {shopping.map(item=>(
                  <label key={item} className={`flex gap-5 p-5 items-center rounded-2xl transition-all hover:bg-slate-50 cursor-pointer ${shoppingChecked[item]?"opacity-40":""}`}>
                    <input type="checkbox" className="w-6 h-6 rounded-full border-slate-200 text-brand focus:ring-brand/20" checked={shoppingChecked[item]||false} onChange={()=>setShoppingChecked({...shoppingChecked,[item]:!shoppingChecked[item]})}/>
                    <span className={`text-lg font-bold ${shoppingChecked[item]?"line-through text-slate-400":"text-slate-700"}`}>{item}</span>
                  </label>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-4">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200 text-3xl font-reco">!</div>
                <span className="text-slate-400 text-sm tracking-tight font-medium">장볼 목록이 텅 비어있어요!</span>
              </div>
            )}
          </div>
          <button onClick={()=>window.print()} className="w-full bg-slate-900 text-white p-4 rounded-2xl font-bold shadow-lg hover:opacity-90 transition-all">리스트 출력 / PDF 저장</button>
        </div>
      )}

      {/* --- 추천 --- */}
      {page==="dashboard" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in zoom-in-95 duration-500">
          <div className="border-brand/10 border p-10 rounded-[3rem] bg-white space-y-8 shadow-sm">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-reco mb-1">냉장고 추천</h2>
                <p className="text-xs text-slate-400 font-bold">내 재료와 60% 이상 매칭</p>
              </div>
              <button className="bg-brand text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-green-900/10 hover:scale-105 transition-all" onClick={()=>{
                const available=Object.entries(fridge).filter(([_,v])=>v.have).map(([k])=>k);
                setFridgeRecommend(menus.filter(menu=>menu.ingredients.filter(i=>available.includes(i)).length/menu.ingredients.length>=0.6).slice(0,5));
              }}>추천 받기</button>
            </div>
            <div className="space-y-3">
              {fridgeRecommend.map(m=><div key={m.name} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 font-bold text-brand shadow-sm animate-in slide-in-from-right-2">{m.name}</div>)}
              {fridgeRecommend.length === 0 && <p className="text-slate-300 text-center py-16 text-sm font-medium">재료로 만들 요리를 찾아드릴게요!</p>}
            </div>
          </div>
          <div className="border-amber-100 border p-10 rounded-[3rem] bg-white space-y-8 shadow-sm">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-reco text-amber-600 mb-1">랜덤 추천</h2>
                <p className="text-xs text-slate-400 font-bold">오늘은 이게 어때요?</p>
              </div>
              <button className="bg-amber-500 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shadow-amber-900/10 hover:scale-105 transition-all" onClick={()=>{
                if(menus.length===0) return;
                setRandomRecommend([...menus].sort(()=>0.5-Math.random()).slice(0,3));
              }}>다시 섞기</button>
            </div>
            <div className="space-y-3">
              {randomRecommend.map(m=><div key={m.name} className="bg-slate-50 p-5 rounded-2xl border border-slate-100 font-bold text-amber-700 shadow-sm animate-in slide-in-from-right-2">{m.name}</div>)}
              {randomRecommend.length === 0 && <p className="text-slate-300 text-center py-16 text-sm font-medium">무엇을 먹을지 고민될 때 눌러보세요!</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}