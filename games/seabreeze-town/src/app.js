import { PRODUCTS, ORDERS, loadSave, saveGame, canAffordOrder, unlockedOrder } from './state.js';

let state = loadSave();
// Abandon an in-progress trip safely after a refresh; inventory is only charged on delivery.
if (state.activeOrder) { state.activeOrder = null; saveGame(state); }
let driveInstance = null;
let driveOrder = null;
let driveLaunching = false;
let toastTimer = 0;
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

function money(v) { return Math.round(v).toLocaleString('zh-CN'); }
function persist() { saveGame(state); render(); }
function toast(message, kind='') {
  const region=$('#toast-region');const node=document.createElement('div');node.className=`toast ${kind}`;node.textContent=message;region.append(node);
  clearTimeout(toastTimer);setTimeout(()=>node.remove(),3100);
}

function setView(view, force=false) {
  if (view==='drive' && !driveInstance && !force) {
    launchDrive(null);
    return;
  }
  $$('.view').forEach(v=>v.classList.remove('active-view'));
  $(`#view-${view}`)?.classList.add('active-view');
  $$('.nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  if(view==='drive') setTimeout(()=>window.dispatchEvent(new Event('resize')),80);
}

function renderHeader() {
  $('#money').textContent=money(state.cash);$('#rep').textContent=state.reputation;
  $('#day-number').textContent=state.day;$('#day-name').textContent=['一','二','三','四','五','六','日'][(state.day-1)%7];
  const weather=[['☀','晴朗'],['🌤','薄云'],['🌥','海雾散去']][(state.day-1)%3];$('#weather-icon').textContent=weather[0];$('#weather-name').textContent=weather[1];
  $('#customer-total').textContent=state.customers;$('#shop-level').textContent=state.shopLevel;
  [['harbor',2],['forest',4],['cabin',6]].forEach(([id,rep])=>{const pin=document.querySelector(`[data-location="${id}"]`);if(pin)pin.classList.toggle('locked',state.reputation<rep);});
  $('#shop-level-text').textContent=state.shopLevel===1?'一级小店 · 刚刚开张':`等级 ${state.shopLevel} · 小镇熟客越来越多`;
}

function renderStock() {
  $('#stock-list').innerHTML=Object.entries(PRODUCTS).map(([id,p])=>`<div class="stock-item"><span class="stock-emoji">${p.icon}</span><b>${p.name}</b><small>售价 ${p.price} 贝壳币</small><small class="stock-count">${state.inventory[id]||0} 件</small></div>`).join('');
  $$('[data-buy]').forEach(button=>{
    const id=button.dataset.buy;const p=PRODUCTS[id];button.disabled=state.cash<p.buyCost;
    button.innerHTML=`进${id==='fruit'?'水果箱':id==='bread'?'面包筐':'牛奶箱'} <b>−${p.buyCost}</b>`;
  });
}

function renderOrders() {
  const entries=Object.values(ORDERS).filter(o=>unlockedOrder(state,o));
  const locked=Object.values(ORDERS).filter(o=>!unlockedOrder(state,o));
  const all=[...entries,...locked];
  $('#order-count').textContent=`${entries.length} 个可接委托`;
  $('#orders-list').innerHTML=all.map(order=>{
    const available=unlockedOrder(state,order);const stocked=canAffordOrder(state,order);const complete=state.dailyCompleted?.includes(order.id);
    const needs=Object.entries(order.items).map(([id,n])=>`${PRODUCTS[id].icon}${n}`).join('  ');
    const disabled=!available||!stocked||!!state.activeOrder;
    const buttonText=complete?'明天再来':!available?'人气不足':!stocked?'先补货':'接单出发';
    return `<article class="order-item"><div class="order-emoji">${order.icon}</div><div class="order-copy"><b>${order.title}</b><small>${order.person} · ${order.description}</small><small>需要：${needs}　·　${order.distance}</small></div><div class="order-meta"><strong>+${order.reward} ✦</strong><button data-order="${order.id}" ${disabled?'disabled':''}>${buttonText}</button></div></article>`;
  }).join('');
  $$('#orders-list [data-order]').forEach(b=>b.addEventListener('click',()=>acceptOrder(b.dataset.order)));
}

const UPGRADES=[
  {id:'flower',name:'窗台花箱',icon:'🌼',cost:100,desc:'每天多吸引 2 位顾客',effect:'visitors'},
  {id:'fridge',name:'小型冷藏柜',icon:'🧊',cost:160,desc:'鲜奶更受欢迎',effect:'milk'},
  {id:'sign',name:'手写招牌',icon:'🪧',cost:140,desc:'小镇人气 +1',effect:'rep'},
];
function renderUpgrades(){
  $('#upgrade-grid').innerHTML=UPGRADES.map(u=>{const owned=state.upgrades.includes(u.id);return `<button class="upgrade-card" data-upgrade="${u.id}" ${owned||state.cash<u.cost?'disabled':''}><span>${u.icon}</span><b>${u.name}</b><small>${owned?'已经拥有':u.desc}</small><strong>${owned?'✓ 已安装':`✦ ${u.cost} 贝壳币`}</strong></button>`;}).join('');
  $$('#upgrade-grid [data-upgrade]').forEach(b=>b.addEventListener('click',()=>buyUpgrade(b.dataset.upgrade)));
}

function render(){renderHeader();renderStock();renderOrders();renderUpgrades();
  $('#open-shop').disabled=state.servedDay===state.day;
  $('#open-shop').innerHTML=state.servedDay===state.day?'今天已经营业 <span>✓</span>':'开始营业 <span>→</span>';
  $('#quality').value=state.quality||'auto';
  $('#drive-status').textContent=state.activeOrder?`委托：${state.activeOrder.title}`:'选择一份委托后出发';
}

function buyStock(id){const p=PRODUCTS[id];if(state.cash<p.buyCost){toast('贝壳币不够，先营业或完成配送吧。');return;}state.cash-=p.buyCost;state.inventory[id]=(state.inventory[id]||0)+p.buyQty;persist();toast(`补货成功：${p.name} +${p.buyQty} 件`,'good');}
function buyUpgrade(id){const u=UPGRADES.find(x=>x.id===id);if(!u||state.upgrades.includes(id))return;if(state.cash<u.cost){toast('贝壳币不够，再努力经营一天吧。');return;}state.cash-=u.cost;state.upgrades.push(id);state.shopLevel=Math.min(5,state.shopLevel+1);if(u.effect==='rep')state.reputation++;persist();toast(`${u.name}安装好了，小店更有生气了。`,'good');}
function openShop(){
  if(state.servedDay===state.day){toast('今天已经营业过了，明天再来吧。');return;}
  const bonus=state.upgrades.includes('flower')?2:0;const visitors=3+state.shopLevel*2+Math.floor(state.reputation/2)+bonus;
  let revenue=0,sold=0;const weights={fruit:0.40,bread:0.18,milk:0.20};
  for(const [id,p] of Object.entries(PRODUCTS)){
    let wanted=Math.max(1,Math.round(visitors*weights[id]));if(id==='milk'&&state.upgrades.includes('fridge'))wanted++;
    const qty=Math.min(state.inventory[id]||0,wanted);state.inventory[id]-=qty;revenue+=qty*p.price;sold+=qty;
  }
  state.cash+=revenue;state.customers+=visitors;state.salesTotal+=sold;state.reputation+=sold>0?1:0;state.servedDay=state.day;
  const summary=`今天来了 ${visitors} 位顾客，卖出 ${sold} 件商品，收入 ${revenue} 贝壳币。`;
  state.lastSale=summary;state.day++;state.dailyCompleted=[];state.servedDay=0;persist();toast(summary,'good');
}

async function acceptOrder(id){
  const order=ORDERS[id];if(!order||!unlockedOrder(state,order))return;
  if(!canAffordOrder(state,order)){toast('库存还不够，先到货架补货。');return;}
  state.activeOrder={id:order.id,title:order.title,route:order.route,reward:order.reward,reputation:order.reputation,items:order.items};persist();
  driveOrder=order;
  await launchDrive(order);
}

async function launchDrive(order=null){
  if(driveLaunching||driveInstance)return;
  driveLaunching=true;
  setView('drive',true);
  $('#drive-complete').hidden=true;
  $('#drive-loading').classList.remove('hidden');
  $('#drive-canvas-wrap canvas')?.remove();
  try{
    const {startDrive}=await import('./drive.js');
    driveInstance=startDrive({
      container:$('#drive-canvas-wrap'),order,mode:order?'delivery':'free',quality:state.quality,day:state.day,
      onComplete:order?()=>finishOrder(order):undefined,
      onExit:()=>returnToShop(),
    });
  }catch(error){
    console.error(error);
    $('#drive-canvas-wrap canvas')?.remove();
    if(order){state.activeOrder=null;persist();}
    setView('shop',true);
    toast(error?.message||'3D 场景加载失败。请检查浏览器 WebGL 2 和 Three.js CDN 网络连接。');
  }finally{driveLaunching=false;}
}

function finishOrder(order){
  for(const [id,qty] of Object.entries(order.items))state.inventory[id]=Math.max(0,(state.inventory[id]||0)-qty);
  state.cash+=order.reward;state.reputation+=order.reputation;state.completedOrders.push(order.id);state.dailyCompleted.push(order.id);state.activeOrder=null;persist();
  $('#delivery-result').textContent=`${order.person} 收到了 ${order.title}，还送来了一个温暖的感谢。`;
  $('#delivery-reward').textContent=`+ ${order.reward} 贝壳币　·　人气 +${order.reputation}`;
  $('#drive-status').textContent='配送完成';
}
function returnToShop(){driveInstance=null;driveOrder=null;if(state.activeOrder){state.activeOrder=null;saveGame(state);}setView('shop',true);render();}

function showLocation(id){
  const data={
    shop:{icon:'⌂',name:'海风小铺',desc:'这是你经营的小店，也是每一天冒险的起点。',status:'已开放',action:'备货 · 营业 · 接单',button:'回到小店',view:'shop'},
    harbor:{icon:'⚓',name:'小渔港',desc:'渔民每天清晨带来新鲜海产。人气达到 2 后，可以接到新的配送委托。',status:state.reputation>=2?'已开放':'人气 2 解锁',action:'采购 · 渔港委托',button:'查看委托',view:'shop'},
    lighthouse:{icon:'◉',name:'灯塔湾',desc:'第一条配送路线。沿着海岸公路把茶点送给灯塔管理员。',status:'已开放',action:'海岸配送 · 认识林叔',button:'接下灯塔委托',view:'shop'},
    forest:{icon:'♧',name:'雾林小径',desc:'松林深处有一间小屋。人气达到 4 后，会出现新的探索委托。',status:state.reputation>=4?'已开放':'人气 4 解锁',action:'森林补给 · 寻找新地点',button:'查看委托',view:'shop'},
    cabin:{icon:'⌂',name:'山坡小屋',desc:'山坡上的小屋能看到整片海湾。未来章节会在这里展开。',status:state.reputation>=6?'已开放':'人气 6 解锁',action:'后续章节',button:'稍后开放',view:'shop'},
  }[id];
  if(!data)return;
  $$('.map-pin').forEach(p=>p.classList.toggle('selected',p.dataset.location===id));
  const panel=$('#location-panel');panel.innerHTML=`<span class="eyebrow">PLACE DETAILS</span><div class="location-icon">${data.icon}</div><h2>${data.name}</h2><p>${data.desc}</p><div class="location-facts"><span>状态<b>${data.status}</b></span><span>可以做的事<b>${data.action}</b></span></div><button class="primary-btn full-btn" id="location-action">${data.button} →</button>`;
  $('#location-action').onclick=()=>{setView(data.view);if(id==='lighthouse'){const order=ORDERS.lighthouse;if(!state.dailyCompleted.includes('lighthouse'))toast('在小店的委托卡片中接下灯塔配送。');}else if(id==='harbor'&&state.reputation<2)toast('再完成一份配送，让小镇认识你。');else if(id==='forest'&&state.reputation<4)toast('再积累一些人气，森林小径就会开放。');};
}

$$('.nav-btn').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$$('[data-view]').filter(el=>!el.classList.contains('nav-btn')).forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
$$('[data-buy]').forEach(b=>b.addEventListener('click',()=>buyStock(b.dataset.buy)));
$('#open-shop').addEventListener('click',openShop);
$$('.map-pin').forEach(b=>b.addEventListener('click',()=>showLocation(b.dataset.location)));
$('#settings-open').addEventListener('click',()=>$('#settings-dialog').showModal());
$('#quality').addEventListener('change',e=>{state.quality=e.target.value;persist();toast('画面设置已保存。');});
$('#reset-save').addEventListener('click',()=>{if(!confirm('确定重新开始吗？当前小店进度会被清空。'))return;localStorage.removeItem('seabreeze-town-save-v1');state=loadSave();if(driveInstance){driveInstance.exit();driveInstance=null;}$('#settings-dialog').close();setView('shop');render();toast('新的海岛生活开始了。','good');});
$('#drive-home').addEventListener('click',()=>driveInstance?.exit());
$('#continue-shop').addEventListener('click',()=>driveInstance?.exit());

document.addEventListener('visibilitychange',()=>{if(document.hidden)document.activeElement?.blur();});
render();
