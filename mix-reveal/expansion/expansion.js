"use strict";

const mixTabs = [...byId("mix-tabs").querySelectorAll("button")];
const mixingViews = ["mix-story-view","mix-practice","mix-formulas"].map(byId);
const primaryPaint = ["Red","Yellow","Blue"];
const paintRecipes = [
  {inputs:["Red","Yellow"],result:"Orange"},
  {inputs:["Yellow","Blue"],result:"Green"},
  {inputs:["Red","Blue"],result:"Purple"}
];
const practiceCards = ["practice-left","practice-right"].map(byId);
const practicePot = byId("practice-pot");
const practiceFeedback = byId("practice-feedback");
const practiceCheck = byId("practice-check");
const practiceTasks = byId("practice-tasks");
const practiceChoices = byId("practice-choices");
const practiceTaskNames = ["Predict","Missing Color","Make a Color"];
const formulaBoard = byId("formula-rows");
let practiceTask = 0, practiceRound = 0, practiceState, practiceDrag = null, suppressPracticeClick = false;
let formulaVisible = [true,true,true];

function mixExpansionAsset(path) {
  return `mix-reveal/expansion/${path}`;
}

function paintDrop(color) {
  return mixExpansionAsset(`drops/${color.toLowerCase()}.png`);
}

function expansionBox(tag,className,box,label="") {
  const element = document.createElement(tag);
  element.className = className;
  meetBox(element,...box);
  if(tag==="button")element.type="button";
  if(label)element.textContent=label;
  return element;
}

function setMixTab(index) {
  if(index>0&&!progress.green)return;
  cancelPracticeDrag();
  mixingViews.forEach((view,i)=>view.hidden=i!==index);
  mixTabs.forEach((tab,i)=>{
    tab.setAttribute("aria-pressed",String(i===index));
    tab.disabled=i>0&&!progress.green;
    if(tab.disabled)tab.title="Read Green’s story page to unlock this tab.";
    else tab.removeAttribute("title");
  });
  if(index===1)renderPractice();
  if(index===2)renderFormulas();
}

function shuffledPaintChoices(colors,previous=[]) {
  const values=[...colors];
  for(let i=values.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [values[i],values[j]]=[values[j],values[i]];
  }
  if(values.every((value,index)=>value===previous[index]))values.push(values.shift());
  return values;
}

function beginPractice(keepOrder=false) {
  cancelPracticeDrag();
  const recipe=paintRecipes[practiceRound];
  const colors=practiceTask===0?paintRecipes.map(mix=>mix.result):primaryPaint;
  practiceState={
    ingredients:practiceTask===0?[...recipe.inputs]:practiceTask===1?[recipe.inputs[0],null]:[null,null],
    added:[false,false],selected:null,editSlot:null,answer:null,correct:false,feedback:"",
    choices:keepOrder&&practiceState?[...practiceState.choices]:shuffledPaintChoices(colors,practiceState?.choices)
  };
  renderPractice();
}

function paintChoiceIndex(color) {
  const {ingredients,editSlot}=practiceState;
  if(practiceTask===1)return 1;
  const occupied=ingredients.indexOf(color);
  if(occupied!==-1)return occupied;
  if(editSlot!==null)return editSlot;
  const empty=ingredients.indexOf(null);
  return empty<0?1:empty;
}

function choosePaint(color) {
  if(practiceState.correct)return;
  practiceState.feedback="";
  if(practiceTask===0){
    practiceState.answer=color;
    return;
  }
  const index=paintChoiceIndex(color);
  if(practiceState.ingredients[index]!==color){
    practiceState.ingredients[index]=color;
    practiceState.added[index]=false;
  }
  practiceState.selected=index;
  practiceState.editSlot=null;
}

function renderPractice() {
  const recipe=paintRecipes[practiceRound];
  const {ingredients,added,selected,answer,correct,feedback,choices}=practiceState;
  byId("practice-challenge").textContent=[
    recipe.inputs.join(" + "),`${recipe.inputs[0]} + ? = ${recipe.result}`,`Make ${recipe.result}`
  ][practiceTask];
  byId("practice-question").textContent=[
    "What color will they make?","Which primary color is missing?","Which two primary colors make it?"
  ][practiceTask];
  byId("practice-instruction").textContent=correct?"Ready for the next mix!":
    added.every(Boolean)?(practiceTask===0&&!answer?"Choose the result color.":"Check your mix."):
    practiceTask===0?"Add both paint drops to the pot.":"Choose your ingredients and add them to the pot.";
  practiceCards.forEach((card,index)=>{
    const color=ingredients[index];
    const image=card.querySelector("img");
    if(color)image.src=paintDrop(color);
    else image.removeAttribute("src");
    image.hidden=!color;
    card.querySelector("span").textContent=color??"?";
    card.classList.toggle("added",added[index]);
    card.setAttribute("aria-label",color?`${color} ingredient${added[index]?", added":""}`:`Choose ingredient ${index+1}`);
    card.setAttribute("aria-pressed",String(selected===index));
    card.disabled=correct;
  });
  [...practiceTasks.children].forEach((item,i)=>item.setAttribute("aria-pressed",String(i===practiceTask)));
  practiceChoices.replaceChildren();
  choices.forEach((color,index)=>{
    const button=expansionBox("button","practice-choice",[1082,412+index*84,474,74]);
    const icon=new Image();
    icon.src=paintDrop(color);icon.alt="";icon.draggable=false;
    const text=document.createElement("span");text.textContent=color;
    button.append(icon,text);
    button.setAttribute("aria-pressed",String(practiceTask===0?answer===color:ingredients.includes(color)));
    button.disabled=correct;
    button.addEventListener("click",()=>{
      if(suppressPracticeClick)return;
      choosePaint(color);
      renderPractice();
      practiceChoices.children[index].focus();
    });
    if(practiceTask!==0)wirePracticeDrag(button,()=>color,()=>{
      choosePaint(color);
      addPracticeDrop(practiceState.selected);
    });
    practiceChoices.append(button);
  });
  practiceCheck.textContent=correct?"Next Mix":"Mix & Check";
  practiceCheck.disabled=!correct&&(!added.every(Boolean)||(practiceTask===0&&!answer));
  const badge=practiceFeedback.querySelector("img");
  badge.hidden=!correct;
  if(correct)badge.src=paintDrop(recipe.result);
  practiceFeedback.querySelector("span").textContent=feedback;
}

function addPracticeDrop(index) {
  if(index===null||!practiceState.ingredients[index]||practiceState.correct)return;
  const {added,ingredients}=practiceState;
  if(!added[index]&&!reducedMotion.matches){
    practicePot.querySelector("img").animate([
      {filter:"drop-shadow(0 0 0 transparent)"},
      {filter:"drop-shadow(0 0 9px #f9ca55)"},
      {filter:"drop-shadow(0 0 0 transparent)"}
    ],{duration:320});
  }
  if(!added[index])byId("status").textContent=`${ingredients[index]} added to the pot.`;
  added[index]=true;
  practiceState.selected=null;
  practiceState.editSlot=null;
  practiceState.feedback="";
  renderPractice();
}

function cancelPracticeDrag() {
  practiceDrag?.ghost?.remove();
  practiceDrag=null;
  suppressPracticeClick=false;
}

function wirePracticeDrag(button,colorAt,drop) {
  button.addEventListener("pointerdown",event=>{
    suppressPracticeClick=false;
    if(event.button!==0||!event.isPrimary||!colorAt()||practiceState.correct)return;
    button.setPointerCapture(event.pointerId);
    practiceDrag={id:event.pointerId,x:event.clientX,y:event.clientY,ghost:null};
  });
  button.addEventListener("pointermove",event=>{
    if(practiceDrag?.id!==event.pointerId)return;
    if(!practiceDrag.ghost&&Math.hypot(event.clientX-practiceDrag.x,event.clientY-practiceDrag.y)>7){
      const ghost=new Image();
      ghost.alt="";ghost.src=paintDrop(colorAt());ghost.className="practice-ghost";
      const icon=button.querySelector("img").getBoundingClientRect();
      ghost.style.width=`${icon.width}px`;ghost.style.height=`${icon.height}px`;
      mixStage.append(ghost);
      practiceDrag.ghost=ghost;
    }
    if(practiceDrag.ghost){
      const bounds=mixStage.getBoundingClientRect();
      practiceDrag.ghost.style.left=`${event.clientX-bounds.left}px`;
      practiceDrag.ghost.style.top=`${event.clientY-bounds.top}px`;
    }
  });
  button.addEventListener("pointerup",event=>{
    if(practiceDrag?.id!==event.pointerId)return;
    const moved=Boolean(practiceDrag.ghost);
    cancelPracticeDrag();
    if(!moved)return;
    suppressPracticeClick=true;
    if(document.elementFromPoint(event.clientX,event.clientY)?.closest("#practice-pot"))drop();
    setTimeout(()=>{suppressPracticeClick=false},0);
  });
  button.addEventListener("lostpointercapture",event=>{
    if(practiceDrag?.id===event.pointerId)cancelPracticeDrag();
  });
}

function checkPractice() {
  if(practiceState.correct){
    practiceRound=(practiceRound+1)%paintRecipes.length;
    beginPractice();
    if(practiceCheck.disabled)(practiceTask===2?practiceChoices.firstElementChild:practiceCards[0]).focus();
    return;
  }
  if(practiceCheck.disabled)return;
  const target=paintRecipes[practiceRound];
  const actual=paintRecipes.find(recipe=>recipe.inputs.every(color=>practiceState.ingredients.includes(color)));
  practiceState.correct=actual?.result===target.result&&(practiceTask!==0||practiceState.answer===target.result);
  practiceState.feedback=practiceState.correct?`${target.inputs.join(" + ")} = ${target.result}`:"Try another color.";
  renderPractice();
}

function formulaDrop(color,box) {
  const img=expansionBox("img","formula-drop",box);
  img.src=paintDrop(color);img.alt="";
  return img;
}

function renderFormulas() {
  formulaBoard.replaceChildren();
  paintRecipes.forEach(({inputs,result},index)=>{
    const y=190+188*index;
    formulaBoard.append(
      expansionBox("div","formula-row",[268,y,1064,176]),
      formulaDrop(inputs[0],[381,y+12,92,102]),
      expansionBox("span","mix-centered formula-label",[335,y+119,184,43],inputs[0]),
      expansionBox("span","mix-centered formula-operator",[552,y+50,68,70],"+"),
      formulaDrop(inputs[1],[754,y+12,92,102]),
      expansionBox("span","mix-centered formula-label",[708,y+119,184,43],inputs[1]),
      expansionBox("span","mix-centered formula-operator",[980,y+50,68,70],"=")
    );
    if(formulaVisible[index]){
      formulaBoard.append(formulaDrop(result,[1163,y+12,92,102]),expansionBox("span","mix-centered formula-label",[1117,y+119,184,43],result));
    }else{
      const cover=expansionBox("button","formula-result",[1117,y+14,184,145]);
      cover.setAttribute("aria-label",`Reveal ${inputs.join(" plus ")}`);
      const icon=new Image();
      icon.src=mixExpansionAsset("templates/hidden-result.png");icon.alt="";
      cover.append(icon);
      cover.addEventListener("click",()=>{
        formulaVisible[index]=true;
        renderFormulas();
        byId("formula-toggle").focus();
      });
      formulaBoard.append(cover);
    }
  });
  byId("formula-toggle").textContent=formulaVisible.every(Boolean)?"Hide Results":"Show Results";
}

function resetMixExpansion() {
  practiceTask=0;
  practiceRound=0;
  formulaVisible=[true,true,true];
  beginPractice();
  setMixTab(0);
}

mixTabs.forEach((tab,i)=>tab.addEventListener("click",()=>setMixTab(i)));
practiceTaskNames.forEach((task,index)=>{
  const button=expansionBox("button","expansion-tab",[1074+168*index,184,154,50],task);
  button.setAttribute("aria-pressed",String(index===0));
  button.addEventListener("click",()=>{
    practiceTask=index;practiceRound=0;
    beginPractice();
  });
  practiceTasks.append(button);
});
practiceCards.forEach((card,index)=>{
  card.addEventListener("click",()=>{
    if(suppressPracticeClick)return;
    practiceState.selected=index;
    practiceState.editSlot=practiceTask===2?index:null;
    renderPractice();
  });
  wirePracticeDrag(card,()=>practiceState.ingredients[index],()=>addPracticeDrop(index));
});
practicePot.addEventListener("click",()=>addPracticeDrop(practiceState.selected));
practiceCheck.addEventListener("click",checkPractice);
byId("practice-reset").addEventListener("click",()=>beginPractice(true));
byId("formula-toggle").addEventListener("click",()=>{
  formulaVisible.fill(!formulaVisible.every(Boolean));
  renderFormulas();
});
byId("formula-try").addEventListener("click",()=>{
  setMixTab(1);
  mixTabs[1].focus();
});
beginPractice();
