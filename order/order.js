"use strict";

const orderWindow = byId("order-window");
const orderStage = orderWindow.querySelector(".order-stage");
const orderPlay = byId("order-play");
const orderActions = byId("order-actions");
const orderLevels = byId("order-levels");
const orderMessage = "Put the pictures in story order.";
const orderTitles = {3:"Three colors",7:"Together",8:"Red speaks out",11:"The city splits",13:"Yellow & Blue talk",16:"They want to mix",17:"Green arrives",23:"A new city"};
const orderPlans = [
  {key:[3,11,23], xs:[152,605,1058], ys:[209], w:400,h:250,tray:506,badge:[181,80,40], art:[18,25,364,170], caption:[18,203,364,35], size:32},
  {key:[3,11,13,17,23], xs:[130,402,674,946,1218],ys:[224],w:252,h:188,tray:509,badge:[199,58,36],art:[14,22,224,124],caption:[14,151,224,27],size:24},
  {key:[3,7,8,11,13,16,17,23],xs:[140,476,812,1148],ys:[210,391],w:312,h:160,tray:604,badge:[183,56,32],art:[16,16,280,102],caption:[16,123,280,27],size:25}
];
let orderStates, orderLevel = 0, orderSelection = null, orderReview = null, orderFeedback = orderMessage, orderDrag = null, orderIgnoreClick = false;

function orderAsset(path) {
  return `order/${path}`;
}

function orderElement(tag,cls,box,text) {
  const el = document.createElement(tag);
  el.className = cls;
  if(box) meetBox(el,...box);
  if(text) el.textContent = text;
  if(tag === "button") el.type = "button";
  return el;
}

function orderImage(path,cls="") {
  const image = orderElement("img",cls);
  image.src = orderAsset(path);
  image.alt = "";
  image.draggable = false;
  return image;
}

function newOrderState(plan) {
  const tray = [...plan.key];
  for(let i=tray.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [tray[i],tray[j]]=[tray[j],tray[i]];
  }
  return {tray,slots:plan.key.map(()=>null),checks:plan.key.map(()=>null),page:0};
}

function resetStoryOrder() {
  orderStates = orderPlans.map(newOrderState);
  orderLevel=0;
  orderSelection=null;
  orderReview=null;
  orderFeedback=orderMessage;
  if(!orderWindow.hidden) renderStoryOrder();
}

function orderLocked(level = orderLevel) {
  if(!progress.ending) return 23;
  return level > 0 && !progress.green ? 17 : null;
}

function innerOrderBox(el,box,plan) {
  const [x,y,w,h]=box;
  Object.assign(el.style,{left:`${x*100/plan.w}%`,top:`${y*100/plan.h}%`,width:`${w*100/plan.w}%`,height:`${h*100/plan.h}%`});
}

function orderCell(kind,index,value,box) {
  const plan=orderPlans[orderLevel];
  const state=orderStates[orderLevel];
  const element=orderElement("button",value?"order-card":kind==="slot"?"order-empty":"order-tray-empty",box);
  element.dataset.orderKind=kind;
  element.dataset.orderIndex=index;
  element.setAttribute("aria-pressed",String(orderSelection?.kind===kind && orderSelection.index===index));
  const position=kind==="slot"?`Position ${index+1}`:`Tray slot ${index+1}`;
  element.setAttribute("aria-label",value?`${position}, ${orderTitles[value]}`:`${position}, empty`);
  if(value){
    const picture = orderElement("span","order-picture");
    innerOrderBox(picture,plan.art,plan);
    picture.append(orderImage(`scenes/${String(value).padStart(2,"0")}.webp`,"order-scene"));
    const caption=orderElement("span","order-caption",null,orderTitles[value]);
    innerOrderBox(caption,plan.caption,plan);
    caption.style.fontSize=`${plan.size/16}cqw`;
    element.append(picture,caption);
    const result=kind==="slot"?state.checks[index]:null;
    if(result===true){
      element.classList.add("order-correct");
      element.append(orderImage("templates/check-icon.svg","order-check"));
      element.setAttribute("aria-label",`${position}, ${orderTitles[value]}, correct`);
    } else if(result===false){
      element.classList.add("order-retry");
      element.setAttribute("aria-label",`${position}, ${orderTitles[value]}, try again`);
    }
  }
  return element;
}

function orderAction(label,box,handler,primary=false,icon="",disabled=false) {
  const button=orderElement("button",`order-actions-button ${primary?"order-primary":"order-secondary"}`,box);
  button.dataset.orderAction=label;
  button.disabled=disabled;
  if(icon) button.append(orderImage(`templates/${icon}-icon.svg`));
  button.append(document.createTextNode(label));
  button.addEventListener("click",handler);
  return button;
}

function orderFocus(kind,index) {
  orderPlay.querySelector(`[data-order-kind="${kind}"][data-order-index="${index}"]`)?.focus();
}

function renderStoryOrder() {
  const plan=orderPlans[orderLevel];
  const state=orderStates[orderLevel];
  const locked=orderLocked();
  orderLevels.replaceChildren();
  orderPlans.forEach((_,level)=>{
    const tab=orderElement("button","order-level",[1018+level*158,110,146,42],`Level ${level+1}`);
    tab.setAttribute("aria-pressed",String(level===orderLevel));
    if(orderLocked(level))tab.setAttribute("aria-label",`Level ${level+1}, story progress required`);
    tab.addEventListener("click",()=>{
      orderLevel=level;orderSelection=null;orderFeedback=orderMessage;orderReview=null;
      renderStoryOrder();orderLevels.children[level].focus();
    });
    orderLevels.append(tab);
  });
  orderPlay.replaceChildren();
  orderActions.replaceChildren();
  byId("order-gate").hidden=!locked;
  byId("order-retell").hidden=Boolean(locked)||orderReview===null;
  byId("order-instruction").textContent=orderReview!==null&&!locked?`Review · Scene ${orderReview+1} of ${plan.key.length}`:orderFeedback;
  if(locked){
    byId("order-neutral").src=logoPath(activities[7]);
    byId("order-gate-message").textContent=locked===23?"Read the ending to unlock story order.":"Read Green’s page to unlock this level.";
    byId("order-unlock").textContent=locked===23?"Read the Ending":"Read Green’s Page";
    return;
  }
  const actionBoxes=[[330,778,250,64],[616,778,262,64],[914,778,357,64]];
  if(orderReview!==null){
    const n=plan.key[orderReview];
    const full=byId("order-full-page");
    full.src=readerSource(n);
    full.alt=orderTitles[n];
    byId("order-review-caption").textContent=orderTitles[n];
    const turn=delta=>{
      orderReview+=delta;renderStoryOrder();
      const candidate=orderActions.children[delta<0?0:2];
      (candidate.disabled?orderActions.children[1]:candidate).focus();
    };
    orderActions.append(orderAction("Previous",actionBoxes[0],()=>turn(-1),false,"",orderReview===0),orderAction("Back to Activity",actionBoxes[1],closeOrderReview),orderAction("Next",actionBoxes[2],()=>turn(1),true,"",orderReview===plan.key.length-1));
    return;
  }
  plan.key.forEach((_,i)=>{
    const x=plan.xs[i%plan.xs.length], row=Math.floor(i/plan.xs.length);
    const y=plan.ys[row], [badgeY,bw,bh]=plan.badge;
    orderPlay.append(orderCell("slot",i,state.slots[i],[x,y,plan.w,plan.h]),orderElement("span","order-badge",[x+(plan.w-bw)/2,badgeY+row*181,bw,bh],String(i+1)));
  });
  if(orderLevel===0){
    for(const x of [563,1016]) orderPlay.append(meetBox(orderImage("templates/sequence-arrow.svg","order-arrow"),x,305,30,34));
  }
  if(orderLevel<2) orderPlay.append(orderElement("div","order-divider",[130,orderLevel===0?484:461,1340,3]));
  else {
    const trayTurn=delta=>{
      state.page+=delta;renderStoryOrder();
      const options=orderPlay.querySelectorAll(".order-pager");
      (options[delta<0?0:1].disabled?options[delta<0?1:0]:options[delta<0?0:1]).focus();
    };
    const prev=orderAction("Previous Cards",[144,562,180,36],()=>trayTurn(-1),false,"",state.page===0);
    const next=orderAction("Next Cards",[1280,562,180,36],()=>trayTurn(1),false,"",state.page===1);
    prev.classList.add("order-pager");next.classList.add("order-pager");
    orderPlay.append(prev,orderElement("span","order-badge",[718,562,164,36],`${state.page+1} / 2`),next);
  }
  plan.xs.forEach((x,i)=>{
    const index=state.page*plan.xs.length+i;
    const value=state.tray[index];
    orderPlay.append(orderCell("tray",index,state.slots.includes(value)?null:value,[x,plan.tray,plan.w,plan.h]));
  });
  orderActions.append(orderAction("Reset",actionBoxes[0],()=>{
    const next=newOrderState(plan);
    if(next.tray.every((v,i)=>v===state.tray[i]))next.tray.push(next.tray.shift());
    orderStates[orderLevel]=next;
    orderSelection=null;orderFeedback=orderMessage;renderStoryOrder();orderActions.children[0].focus();
  },false,"reset"),orderAction("Review",actionBoxes[1],()=>{
    orderReview=0;orderSelection=null;renderStoryOrder();orderActions.children[1].focus();
  },false,"review"),orderAction("Check Order",actionBoxes[2],()=>{
    state.checks=state.slots.map((v,i)=>v===plan.key[i]);
    const correct=state.checks.filter(Boolean).length;
    orderFeedback=correct===state.slots.length?"All cards are in story order!":`${correct} of ${state.slots.length} cards are in the right place.`;
    renderStoryOrder();orderActions.children[2].focus();
  },true,"check",state.slots.includes(null)));
}

function orderValue(pos) {
  const state=orderStates[orderLevel];
  const value=pos.kind==="slot"?state.slots[pos.index]:state.tray[pos.index];
  return pos.kind==="tray"&&state.slots.includes(value)?null:value;
}

function shiftOrderCard(source,target) {
  const state=orderStates[orderLevel];
  const value=orderValue(source);
  if(!value||source.kind===target.kind&&source.index===target.index)return false;
  if(target.kind==="tray"){
    if(source.kind!=="slot"||state.tray[target.index]!==value)return false;
    state.slots[source.index]=null;
  } else {
    if(source.kind==="slot")state.slots[source.index]=state.slots[target.index];
    state.slots[target.index]=value;
  }
  if(source.kind==="slot")state.checks[source.index]=null;
  if(target.kind==="slot")state.checks[target.index]=null;
  orderFeedback=orderMessage;
  orderSelection=null;
  return true;
}

function orderPosition(el){return {kind:el.dataset.orderKind,index:Number(el.dataset.orderIndex)}}

orderPlay.addEventListener("click",event=>{
  if(orderIgnoreClick&&event.detail)return;
  const cell=event.target.closest("[data-order-kind]");
  if(!cell)return;
  const target=orderPosition(cell);
  if(orderSelection&&shiftOrderCard(orderSelection,target)){
    renderStoryOrder();orderFocus(target.kind,target.index);return;
  }
  const same=orderSelection?.kind===target.kind&&orderSelection.index===target.index;
  orderSelection=!same&&orderValue(target)?target:null;
  renderStoryOrder();orderFocus(target.kind,target.index);
});

orderPlay.addEventListener("pointerdown",event=>{
  orderIgnoreClick=false;
  const cell=event.target.closest(".order-card");
  if(!cell||!event.isPrimary||event.button!==0)return;
  cell.setPointerCapture(event.pointerId);
  orderDrag={cell,id:event.pointerId,x:event.clientX,y:event.clientY,ghost:null};
});
orderPlay.addEventListener("pointermove",event=>{
  if(orderDrag?.id!==event.pointerId)return;
  if(!orderDrag.ghost&&Math.hypot(event.clientX-orderDrag.x,event.clientY-orderDrag.y)>7){
    orderDrag.ghost=orderDrag.cell.cloneNode(true);
    orderDrag.ghost.classList.add("order-drag");
    orderDrag.ghost.setAttribute("aria-hidden","true");
    orderDrag.ghost.tabIndex=-1;
    orderStage.append(orderDrag.ghost);
    orderIgnoreClick=true;
  }
  if(orderDrag.ghost){
    const bounds=orderStage.getBoundingClientRect(), rect=orderDrag.cell.getBoundingClientRect();
    Object.assign(orderDrag.ghost.style,{left:`${event.clientX-bounds.left-rect.width/2}px`,top:`${event.clientY-bounds.top-rect.height/2}px`});
  }
});
function clearOrderDrag(){
  orderDrag?.ghost?.remove();
  orderDrag=null;
}
orderPlay.addEventListener("pointerup",event=>{
  if(orderDrag?.id!==event.pointerId)return;
  const active=orderDrag;
  clearOrderDrag();
  if(!active.ghost)return;
  const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest("[data-order-kind]");
  if(!hit)return;
  const target=orderPosition(hit);
  if(shiftOrderCard(orderPosition(active.cell),target)){
    renderStoryOrder();orderFocus(target.kind,target.index);
  }
});
orderPlay.addEventListener("lostpointercapture",clearOrderDrag);

function closeOrderReview(){
  orderReview=null;
  renderStoryOrder();
  orderActions.children[1].focus();
}
function openStoryOrder(){
  city.hidden=true;
  orderWindow.hidden=false;
  orderStage.append(displayBar);
  renderStoryOrder();
  byId("order-back").focus();
}
function closeStoryOrder(){
  if(orderWindow.hidden)return;
  clearOrderDrag();
  orderSelection=null;orderReview=null;orderIgnoreClick=false;
  orderWindow.hidden=true;
  stage.prepend(displayBar);
}
byId("order-back").addEventListener("click",backToCity);
byId("order-unlock").addEventListener("click",()=>{const n=orderLocked();if(n)openReader(n,7)});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape"&&!orderWindow.hidden&&orderReview!==null){event.preventDefault();closeOrderReview();}
});
resetStoryOrder();
