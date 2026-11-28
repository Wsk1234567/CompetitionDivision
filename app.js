(function(){
  'use strict';
  const DATA=window.APP_DATA;
  const STORAGE_KEY='dc-management-v2';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const defaults={version:2,eventDate:'',tasks:clone(DATA.tasks),committee:clone(DATA.committee),training:clone(DATA.training),equipment:clone(DATA.equipment),food:clone(DATA.food),slots:clone(DATA.slots),post:{results:'',judgesFeedback:'',teamPerformance:'',postMortem:'',improvements:''}};
  let state=load();
  let ui={route:(location.hash||'#dashboard').slice(1),trainingTab:'teams',dayView:'department',dayDept:'logistics',taskSearch:'',taskDept:'',taskStatus:'',taskPhase:'',prepDept:'',modal:null};
  const workspace=document.getElementById('workspace');
  const modal=document.getElementById('modal');
  const form=document.getElementById('modalForm');
  const titles={dashboard:['Event command centre','Dashboard'],committee:['People & accountability','Committee'],training:['Teams, sessions & readiness','Training Management'],preparation:['Rules, venue & operations','Competition Preparation'],'competition-day':['Live execution checklist','Competition Day'],equipment:['Stock, allocation & return','Equipment Management'],food:['Meals, welfare & cost','Food Management'],post:['Close-out & improvement','Post-Competition'],tasks:['Search, assign & track','All Tasks']};

  function load(){try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));return saved&&saved.version===2?Object.assign(clone(defaults),saved):clone(defaults)}catch(e){return clone(defaults)}}
  function save(message){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));if(message)toast(message)}
  function esc(value){return String(value??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
  function uid(prefix){return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2,7)}`}
  function dept(id){return DATA.departments.find(item=>item.id===id)||{name:id,short:id}}
  function phase(id){return DATA.phases.find(item=>item.id===id)||{name:id,cn:''}}
  function completeTask(task,value){task.completed=value;task.status=value?'Completed':task.status==='Completed'?'Not Started':task.status}
  function pct(tasks){return tasks.length?Math.round(tasks.filter(t=>t.completed||t.status==='Completed').length/tasks.length*100):0}
  function taskDone(t){return t.completed||t.status==='Completed'}
  function isOverdue(t){return !taskDone(t)&&t.deadline&&new Date(`${t.deadline}T23:59:59`)<new Date()}
  function statusBadge(status){const key=status.toLowerCase().replaceAll(' ','-');return `<span class="badge ${key}">${esc(status)}</span>`}
  function progressRow(label,value){return `<div class="progress-row"><b>${esc(label)}</b><div class="progress"><i style="width:${value}%"></i></div><span>${value}%</span></div>`}
  function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2200)}
  function setHeader(){const [kicker,title]=titles[ui.route]||titles.dashboard;document.getElementById('pageKicker').textContent=kicker;document.getElementById('pageTitle').textContent=title;document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.route===ui.route));document.getElementById('eventDate').value=state.eventDate||''}
  function render(){if(!titles[ui.route])ui.route='dashboard';setHeader();const views={dashboard:viewDashboard,committee:viewCommittee,training:viewTraining,preparation:viewPreparation,'competition-day':viewCompetitionDay,equipment:viewEquipment,food:viewFood,post:viewPost,tasks:viewTasks};workspace.innerHTML=views[ui.route]();document.getElementById('sidebar').classList.remove('open')}

  function viewDashboard(){
    const done=state.tasks.filter(taskDone).length,total=state.tasks.length,overdue=state.tasks.filter(isOverdue).length,pending=total-done;
    const next=state.tasks.filter(t=>!taskDone(t)&&t.deadline).sort((a,b)=>a.deadline.localeCompare(b.deadline)).slice(0,6);
    const activePhase=DATA.phases.findIndex(p=>pct(state.tasks.filter(t=>t.phase===p.id))<100);
    return `<section class="command-strip"><div class="command-intro"><strong>让每一个部门都知道下一步该做什么。</strong><span>${state.eventDate?`Competition date · ${formatDate(state.eventDate)}`:'Set the competition date to activate deadline planning.'}</span></div><div class="command-stat"><small>Overall progress</small><b>${pct(state.tasks)}%</b><em>${done} / ${total} completed</em></div><div class="command-stat"><small>Pending tasks</small><b>${pending}</b><em>Across all phases</em></div><div class="command-stat"><small>Overdue</small><b>${overdue}</b><em>${overdue?'需要立即跟进':'No delayed work'}</em></div></section>
    <section class="phase-track" aria-label="Event phases">${DATA.phases.map((p,i)=>{const val=pct(state.tasks.filter(t=>t.phase===p.id));return `<div class="phase ${val===100?'done':i===activePhase?'active':''}"><span class="phase-dot"></span><b>${p.name}</b><small>${p.cn} · ${val}%</small></div>`}).join('')}</section>
    <div class="grid-2"><section class="panel"><div class="panel-title"><h3>Department progress</h3><small>根据实际任务计算</small></div>${DATA.departments.map(d=>progressRow(d.short,pct(state.tasks.filter(t=>t.dept===d.id)))).join('')}</section>
    <section class="panel"><div class="panel-title"><h3>Upcoming deadlines</h3><button class="mini-button" data-route="tasks">View all tasks</button></div>${next.length?`<ul class="deadline-list">${next.map(t=>`<li><span class="date-tile">${formatShortDate(t.deadline)}</span><div><b>${esc(t.name)}</b><small>${esc(dept(t.dept).short)} · ${esc(phase(t.phase).name)}</small></div>${isOverdue(t)?'<span class="badge overdue">Overdue</span>':`<span class="badge ${t.priority.toLowerCase()}">${t.priority}</span>`}</li>`).join('')}</ul>`:'<div class="empty-state"><b>No deadlines yet</b>在 All Tasks 为任务设置期限。</div>'}</section></div>`
  }

  function viewCommittee(){
    const lead=state.committee.find(c=>c.dept==='oc');const others=state.committee.filter(c=>c.dept!=='oc');
    const card=(c,leadClass='')=>{const tasks=state.tasks.filter(t=>t.dept===c.dept);return `<article class="member-card ${leadClass}"><span class="role">${esc(dept(c.dept).name)}</span><h3>${esc(c.person||'未安排')}</h3><span class="person">Person in charge</span><p class="scope">${esc(c.scope)}</p><footer><span>${tasks.filter(taskDone).length}/${tasks.length} tasks · ${pct(tasks)}%</span><button class="mini-button" data-action="edit-committee" data-id="${c.dept}">Edit</button></footer></article>`};
    return `<div class="section-head"><div><h2>Organisation & responsibilities</h2><p>点击 Edit 安排负责人；进度来自该职位与部门的实际任务。</p></div></div><div class="org-lead">${card(lead,'lead')}</div><div class="org-connector"></div><div class="grid-3 org-grid">${others.map(c=>card(c)).join('')}</div>`
  }

  function viewTraining(){
    const tabs=[['teams','Team Arrangement'],['trainers','Trainer Arrangement'],['venues','Training Venue'],['sessions','Training Schedule'],['progress','Training Progress']];
    let body='';
    if(ui.trainingTab==='progress'){
      const trainingTasks=state.tasks.filter(t=>['training-prep','training-period'].includes(t.phase));
      body=`<div class="grid-2"><section class="panel"><div class="panel-title"><h3>Training readiness</h3><small>${pct(trainingTasks)}%</small></div>${progressRow('Preparation',pct(state.tasks.filter(t=>t.phase==='training-prep')))}${progressRow('Training period',pct(state.tasks.filter(t=>t.phase==='training-period')))}${progressRow('Mock Competition',pct(trainingTasks.filter(t=>t.category==='Mock Competition')))}</section><section class="panel"><div class="panel-title"><h3>Training tasks</h3><button class="mini-button" data-route="tasks">Manage tasks</button></div>${trainingTasks.slice(0,8).map(taskCompact).join('')}</section></div>`;
    }else if(ui.trainingTab==='sessions'){
      body=`<div class="section-head"><div><h2>Training sessions</h2><p>训练日期、时间、地点、课程、出席及反馈可独立管理。</p></div><button class="button primary" data-action="add-record" data-entity="sessions">Add session</button></div><div class="schedule-list">${state.training.sessions.length?state.training.sessions.map(s=>`<article class="schedule-card"><div class="schedule-time">${esc(s.date||'Date TBC')}<br>${esc(s.time||'Time TBC')}</div><div><h3>${esc(s.topic||'Untitled session')}</h3><p>${esc(s.team||'All teams')} · ${esc(s.venue||'Venue TBC')} · Trainer: ${esc(s.trainer||'未安排')}</p></div><div class="record-actions"><button class="mini-button" data-action="edit-record" data-entity="sessions" data-id="${s.id}">Edit</button><button class="mini-button" data-action="delete-record" data-entity="sessions" data-id="${s.id}">Remove</button></div></article>`).join(''):'<div class="empty-state panel"><b>No training sessions</b>Add the first session with its objective, equipment and attendance.</div>'}</div>`;
    }else{
      const labels={teams:['Teams','队伍、Leader、人数与组别'],trainers:['Trainers','Trainer 专长及可用时间'],venues:['Training venues','场地容量与雨天备用安排']};const [label,desc]=labels[ui.trainingTab];const records=state.training[ui.trainingTab];
      body=`<div class="section-head"><div><h2>${label}</h2><p>${desc}</p></div><button class="button primary" data-action="add-record" data-entity="${ui.trainingTab}">Add ${label.replace(/s$/,'')}</button></div><div class="record-grid">${records.length?records.map(r=>recordCard(ui.trainingTab,r)).join(''):'<div class="empty-state panel"><b>No records yet</b>Add the first record to begin planning.</div>'}</div>`;
    }
    return `<div class="tabbar">${tabs.map(([id,label])=>`<button class="tab ${ui.trainingTab===id?'active':''}" data-action="training-tab" data-tab="${id}">${label}</button>`).join('')}</div>${body}`
  }

  function recordCard(entity,r){let lines=[];if(entity==='teams')lines=[`Leader: ${r.leader}`,`${r.members} members · ${r.category}`];if(entity==='trainers')lines=[`Specialty: ${r.specialty}`,`Availability: ${r.availability}`];if(entity==='venues')lines=[`Capacity: ${r.capacity}`,`Rain backup: ${r.backup}`];return `<article class="record-card"><h3>${esc(r.name)}</h3>${lines.map(x=>`<p>${esc(x)}</p>`).join('')}<div class="record-actions"><button class="mini-button" data-action="edit-record" data-entity="${entity}" data-id="${r.id}">Edit</button><button class="mini-button" data-action="delete-record" data-entity="${entity}" data-id="${r.id}">Remove</button></div></article>`}
  function taskCompact(t){return `<div class="metric-line"><span>${esc(t.name)}</span>${statusBadge(taskDone(t)?'Completed':t.status)}</div>`}

  function viewPreparation(){
    let tasks=state.tasks.filter(t=>['competition-prep','final-prep'].includes(t.phase));if(ui.prepDept)tasks=tasks.filter(t=>t.dept===ui.prepDept);
    const categories=[...new Set(tasks.map(t=>t.category))];
    return `<div class="section-head"><div><h2>Preparation workboard</h2><p>Training 与 Competition Preparation 可同步进行；正式题目必须限制接触。</p></div><button class="button secondary" data-action="print">Print checklist</button></div><div class="alert"><b>Confidentiality:</b> 负责训练队伍的 Trainer 不应接触未公开的正式比赛题目。请在部门内部明确分工。</div><div class="filters"><select class="field-control" data-filter="prep-dept"><option value="">All departments</option>${DATA.departments.map(d=>`<option value="${d.id}" ${ui.prepDept===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select><span>${tasks.filter(taskDone).length}/${tasks.length} tasks completed · ${pct(tasks)}%</span></div><div class="grid-2">${categories.map(cat=>{const list=tasks.filter(t=>t.category===cat);return `<section class="panel"><div class="panel-title"><h3>${esc(cat)}</h3><small>${list.filter(taskDone).length}/${list.length}</small></div>${list.map(t=>taskCheck(t)).join('')}</section>`}).join('')}</div>`
  }
  function taskCheck(t){return `<label class="day-task ${taskDone(t)?'done':''}"><input type="checkbox" data-action="toggle-task" data-id="${t.id}" ${taskDone(t)?'checked':''}><span>${esc(t.name)}${t.assigned?`<small> · ${esc(t.assigned)}</small>`:''}</span></label>`}

  function viewCompetitionDay(){
    const toggle=`<div class="view-toggle"><button data-action="day-view" data-view="department" class="${ui.dayView==='department'?'active':''}">View by Department</button><button data-action="day-view" data-view="time" class="${ui.dayView==='time'?'active':''}">View by Time</button></div>`;
    let content='';
    if(ui.dayView==='department'){
      const validDepts=DATA.departments.filter(d=>state.slots.some(s=>s.duties[d.id]));if(!validDepts.some(d=>d.id===ui.dayDept))ui.dayDept=validDepts[0].id;
      content=`<div class="day-layout"><aside class="department-picker">${validDepts.map(d=>`<button class="dept-option ${ui.dayDept===d.id?'active':''}" data-action="day-dept" data-dept="${d.id}">${esc(d.name)}</button>`).join('')}</aside><section class="panel">${state.slots.filter(s=>s.duties[ui.dayDept]).map(s=>slotBlock(s,ui.dayDept)).join('')}</section></div>`;
    }else content=`<section class="panel">${state.slots.map(s=>`<div class="timeline-slot"><div class="slot-time">${esc(s.time)}<br><button class="mini-button" data-action="edit-slot" data-id="${s.id}">Edit time</button></div><div class="slot-content"><h3>${esc(s.title)}</h3>${Object.entries(s.duties).map(([d,list])=>`<h4 class="time-dept">${esc(dept(d).name)}</h4>${list.map(name=>dayTask(s.id,d,name)).join('')}`).join('')}</div></div>`).join('')}</section>`;
    const dayTasks=state.tasks.filter(t=>t.phase==='competition-day');
    return `<div class="section-head"><div><h2>Competition day control</h2><p>${dayTasks.filter(taskDone).length}/${dayTasks.length} duties completed · 进度只保存在当前浏览器</p></div><div class="section-actions">${toggle}<button class="button secondary" data-action="print">Print</button></div></div>${content}`
  }
  function slotBlock(slot,deptId){return `<div class="timeline-slot"><div class="slot-time">${esc(slot.time)}<br><button class="mini-button" data-action="edit-slot" data-id="${slot.id}">Edit time</button></div><div class="slot-content"><h3>${esc(slot.title)}</h3>${slot.duties[deptId].map(name=>dayTask(slot.id,deptId,name)).join('')}</div></div>`}
  function dayTask(slot,deptId,name){const t=state.tasks.find(x=>x.slot===slot&&x.dept===deptId&&x.name===name);return t?taskCheck(t):`<span class="day-task">${esc(name)}</span>`}

  function viewEquipment(){
    return `<div class="section-head"><div><h2>Equipment register</h2><p>训练器材与比赛器材分开记录；实际急救用品不得与模拟器材混用。</p></div><button class="button primary" data-action="add-record" data-entity="equipment">Add equipment</button></div><div class="table-wrap"><table><thead><tr><th>Equipment</th><th>Type</th><th>Required</th><th>Available</th><th>Borrowed</th><th>To purchase</th><th>Department / PIC</th><th>Status</th><th>Return</th><th></th></tr></thead><tbody>${state.equipment.map(r=>`<tr><td><b>${esc(r.name)}</b><br><small>${esc(r.remarks||'')}</small></td><td>${esc(r.type)}</td><td>${num(r.required)}</td><td>${num(r.available)}</td><td>${num(r.borrowed)}</td><td><b>${Math.max(0,num(r.required)-num(r.available)-num(r.borrowed))}</b></td><td>${esc(dept(r.department).short)}<br><small>${esc(r.pic)}</small></td><td>${statusBadge(r.status)}</td><td>${esc(r.returnStatus)}</td><td><button class="mini-button" data-action="edit-record" data-entity="equipment" data-id="${r.id}">Edit</button> <button class="mini-button" data-action="delete-record" data-entity="equipment" data-id="${r.id}">Remove</button></td></tr>`).join('')}</tbody></table></div>`
  }

  function viewFood(){
    const pax=r=>['participants','committee','judges','trainers','casualties','guests'].reduce((sum,k)=>sum+num(r[k]),0);
    const totalCost=state.food.reduce((sum,r)=>sum+pax(r)*num(r.cost),0);
    return `<div class="section-head"><div><h2>Meals & welfare plan</h2><p>按实际出席人数核对，并记录 Halal、素食及过敏需求。</p></div><button class="button primary" data-action="add-record" data-entity="food">Add meal</button></div><section class="command-strip"><div class="command-intro"><strong>Food plan summary</strong><span>供应商、送达时间及付款状态须在比赛前确认。</span></div><div class="command-stat"><small>Meal records</small><b>${state.food.length}</b></div><div class="command-stat"><small>Total planned pax</small><b>${state.food.reduce((s,r)=>s+pax(r),0)}</b></div><div class="command-stat"><small>Estimated cost</small><b>RM ${totalCost.toFixed(2)}</b></div></section><div class="table-wrap"><table><thead><tr><th>Date / Meal</th><th>Participants</th><th>Committee</th><th>Judges</th><th>Others</th><th>Total pax</th><th>Cost / pax</th><th>Total</th><th>Supplier / Delivery</th><th>Dietary</th><th>Payment</th><th></th></tr></thead><tbody>${state.food.map(r=>`<tr><td>${esc(r.date||'TBC')}<br><b>${esc(r.meal)}</b></td><td>${num(r.participants)}</td><td>${num(r.committee)}</td><td>${num(r.judges)}</td><td>${num(r.trainers)+num(r.casualties)+num(r.guests)}</td><td><b>${pax(r)}</b></td><td>RM ${num(r.cost).toFixed(2)}</td><td>RM ${(pax(r)*num(r.cost)).toFixed(2)}</td><td>${esc(r.supplier)}<br><small>${esc(r.delivery)}</small></td><td>${esc(r.dietary)}</td><td>${statusBadge(r.payment)}</td><td><button class="mini-button" data-action="edit-record" data-entity="food" data-id="${r.id}">Edit</button> <button class="mini-button" data-action="delete-record" data-entity="food" data-id="${r.id}">Remove</button></td></tr>`).join('')}</tbody></table></div>`
  }

  function viewPost(){
    const postTasks=state.tasks.filter(t=>t.phase==='post');
    return `<div class="section-head"><div><h2>Close-out records</h2><p>比赛结束后保存成绩、评语、财务及改善事项。</p></div><button class="button secondary" data-action="print">Print report</button></div><div class="grid-2"><section class="panel"><div class="panel-title"><h3>Post-competition checklist</h3><small>${pct(postTasks)}%</small></div>${postTasks.map(taskCheck).join('')}</section><section class="panel"><div class="panel-title"><h3>Reports & reflection</h3><small>Auto-saved</small></div>${[['results','Competition Results','记录最终排名及成绩摘要'],['judgesFeedback','Judges Feedback','记录裁判整体意见'],['teamPerformance','Team Performance','分析各队表现与弱点'],['postMortem','Post-Mortem','记录筹备及执行问题'],['improvements','Future Improvements','列出下一届具体改善方案']].map(([key,label,placeholder])=>`<label class="form-field"><span>${label}</span><textarea class="notes-area" data-post="${key}" placeholder="${placeholder}">${esc(state.post[key])}</textarea></label>`).join('')}</section></div>`
  }

  function viewTasks(){
    let tasks=state.tasks.filter(t=>!ui.taskSearch||`${t.name} ${t.category} ${t.assigned}`.toLowerCase().includes(ui.taskSearch.toLowerCase()));if(ui.taskDept)tasks=tasks.filter(t=>t.dept===ui.taskDept);if(ui.taskStatus)tasks=tasks.filter(t=>(taskDone(t)?'Completed':t.status)===ui.taskStatus);if(ui.taskPhase)tasks=tasks.filter(t=>t.phase===ui.taskPhase);
    return `<div class="section-head"><div><h2>Master task register</h2><p>所有进度数字都由此处的实际任务状态计算。</p></div><div class="section-actions"><button class="button secondary" data-action="export-checklist">Export checklist</button><button class="button primary" data-action="add-record" data-entity="tasks">Add task</button></div></div><div class="filters"><input class="field-control search" data-filter="task-search" value="${esc(ui.taskSearch)}" placeholder="Search tasks"><select class="field-control" data-filter="task-dept"><option value="">All departments</option>${DATA.departments.map(d=>`<option value="${d.id}" ${ui.taskDept===d.id?'selected':''}>${esc(d.short)}</option>`).join('')}</select><select class="field-control" data-filter="task-status"><option value="">All statuses</option>${['Not Started','In Progress','Pending','Completed'].map(s=>`<option ${ui.taskStatus===s?'selected':''}>${s}</option>`).join('')}</select><select class="field-control" data-filter="task-phase"><option value="">All phases</option>${DATA.phases.map(p=>`<option value="${p.id}" ${ui.taskPhase===p.id?'selected':''}>${p.name}</option>`).join('')}</select><span>${tasks.length} tasks</span></div><div class="table-wrap"><table><thead><tr><th></th><th>Task</th><th>Department</th><th>Phase</th><th>Assigned</th><th>Deadline</th><th>Status</th><th>Priority</th><th></th></tr></thead><tbody>${tasks.map(t=>`<tr><td class="check-cell"><input type="checkbox" data-action="toggle-task" data-id="${t.id}" ${taskDone(t)?'checked':''}></td><td class="task-name"><b>${esc(t.name)}</b><small>${esc(t.category)}</small></td><td>${esc(dept(t.dept).short)}</td><td>${esc(phase(t.phase).name)}</td><td>${esc(t.assigned||'未安排')}</td><td>${t.deadline?`<span class="${isOverdue(t)?'badge overdue':''}">${esc(t.deadline)}</span>`:'—'}</td><td>${statusBadge(taskDone(t)?'Completed':t.status)}</td><td><span class="badge ${t.priority.toLowerCase()}">${esc(t.priority)}</span></td><td><button class="mini-button" data-action="edit-record" data-entity="tasks" data-id="${t.id}">Edit</button> <button class="mini-button" data-action="delete-record" data-entity="tasks" data-id="${t.id}">Remove</button></td></tr>`).join('')}</tbody></table></div>`
  }

  function formatDate(value){return new Intl.DateTimeFormat('en-MY',{day:'2-digit',month:'long',year:'numeric'}).format(new Date(`${value}T00:00:00`))}
  function formatShortDate(value){const d=new Date(`${value}T00:00:00`);return Number.isNaN(d.getTime())?'TBC':`${String(d.getDate()).padStart(2,'0')} ${d.toLocaleString('en',{month:'short'})}`}
  function num(value){return Number(value)||0}

  const schemas={
    teams:[['name','Team name','text'],['leader','Team leader','text'],['members','Number of members','number'],['category','Competition category','text']],
    trainers:[['name','Trainer name','text'],['specialty','Specialty','text'],['availability','Availability','text']],
    venues:[['name','Venue name','text'],['capacity','Capacity','number'],['backup','Rain backup','select',['是','否']]],
    sessions:[['date','Training date','date'],['time','Training time','time'],['venue','Venue','text'],['trainer','Assigned trainer','text'],['team','Participating team','text'],['topic','Training topic','text'],['objective','Learning objective','textarea'],['equipment','Required equipment','textarea'],['attendance','Attendance','text'],['feedback','Trainer feedback','textarea']],
    equipment:[['name','Equipment name','text'],['type','Type','select',['Training','Competition']],['required','Quantity required','number'],['available','Quantity available','number'],['borrowed','Quantity borrowed','number'],['department','Assigned department','department'],['pic','Person in charge','text'],['status','Equipment status','select',['Ready','To source','Borrowed','Damaged']],['returnStatus','Return status','select',['Pending','Returned','Not applicable']],['remarks','Remarks','textarea']],
    food:[['date','Date','date'],['meal','Meal type','select',['Breakfast','Lunch','Dinner','Refreshment']],['participants','Participants','number'],['committee','Committee members','number'],['judges','Judges','number'],['trainers','Trainers','number'],['casualties','Casualties','number'],['guests','Guests','number'],['cost','Cost per pax (RM)','number'],['supplier','Supplier','text'],['delivery','Delivery time','time'],['dietary','Dietary requirements','textarea'],['payment','Payment status','select',['Pending','Deposit paid','Paid']]],
    tasks:[['name','Task name','text'],['dept','Department','department'],['category','Category','text'],['phase','Phase','phase'],['assigned','Assigned person','text'],['deadline','Deadline','date'],['status','Status','select',['Not Started','In Progress','Pending','Completed']],['priority','Priority','select',['Low','Medium','High']],['remarks','Remarks','textarea']]
  };
  function fieldHtml(field,value){const [key,label,type,options]=field;let control='';if(type==='textarea')control=`<textarea name="${key}">${esc(value||'')}</textarea>`;else if(type==='select')control=`<select name="${key}">${options.map(o=>`<option ${value===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`;else if(type==='department')control=`<select name="${key}">${DATA.departments.map(d=>`<option value="${d.id}" ${value===d.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select>`;else if(type==='phase')control=`<select name="${key}">${DATA.phases.map(p=>`<option value="${p.id}" ${value===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>`;else control=`<input name="${key}" type="${type}" value="${esc(value??'')}" ${key==='name'?'required':''}>`;return `<label class="form-field ${type==='textarea'?'full':''}"><span>${label}</span>${control}</label>`}
  function openRecord(entity,id){let record;if(entity==='tasks')record=state.tasks.find(r=>r.id===id);else if(entity==='equipment'||entity==='food')record=state[entity].find(r=>r.id===id);else record=state.training[entity].find(r=>r.id===id);record=record||{};ui.modal={type:'record',entity,id};document.getElementById('modalKicker').textContent=id?'Edit record':'New record';document.getElementById('modalTitle').textContent=id?'Update details':'Add a new record';document.getElementById('modalBody').innerHTML=schemas[entity].map(f=>fieldHtml(f,record[f[0]])).join('');modal.showModal()}
  function openCommittee(id){const record=state.committee.find(c=>c.dept===id);ui.modal={type:'committee',id};document.getElementById('modalKicker').textContent=dept(id).name;document.getElementById('modalTitle').textContent='Assign responsibility';document.getElementById('modalBody').innerHTML=fieldHtml(['person','Person in charge','text'],record.person)+fieldHtml(['scope','Department responsibilities','textarea'],record.scope);modal.showModal()}
  function openSlot(id){const slot=state.slots.find(s=>s.id===id);ui.modal={type:'slot',id};document.getElementById('modalKicker').textContent='Competition Day';document.getElementById('modalTitle').textContent='Edit time slot';document.getElementById('modalBody').innerHTML=fieldHtml(['time','Time','text'],slot.time)+fieldHtml(['title','Activity','text'],slot.title);modal.showModal()}
  function submitModal(){const data=Object.fromEntries(new FormData(form).entries());if(ui.modal.type==='committee'){Object.assign(state.committee.find(c=>c.dept===ui.modal.id),data)}else if(ui.modal.type==='slot'){Object.assign(state.slots.find(s=>s.id===ui.modal.id),data)}else{const {entity,id}=ui.modal;let collection=entity==='tasks'?state.tasks:entity==='equipment'||entity==='food'?state[entity]:state.training[entity];let record=collection.find(r=>r.id===id);if(!record){record={id:uid(entity.slice(0,3))};collection.push(record)}Object.assign(record,data);schemas[entity].filter(f=>f[2]==='number').forEach(f=>record[f[0]]=num(record[f[0]]));if(entity==='tasks')record.completed=record.status==='Completed'}save('Changes saved');modal.close();render()}
  function deleteRecord(entity,id){if(!confirm('Remove this record? This cannot be undone.'))return;const collection=entity==='tasks'?state.tasks:entity==='equipment'||entity==='food'?state[entity]:state.training[entity];const index=collection.findIndex(r=>r.id===id);if(index>=0)collection.splice(index,1);save('Record removed');render()}
  function exportJson(){download(`competition-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(state,null,2),'application/json');toast('Backup exported')}
  function download(name,content,type='text/plain'){const url=URL.createObjectURL(new Blob(['\ufeff'+content],{type:`${type};charset=utf-8`}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
  function exportChecklist(){const lines=state.tasks.map(t=>`${taskDone(t)?'[x]':'[ ]'} ${t.name} | ${dept(t.dept).name} | ${phase(t.phase).name} | ${t.deadline||'No deadline'} | ${t.assigned||'未安排'}`);download('Divisional_Competition_Checklist.txt',`DIVISIONAL COMPETITION — MASTER CHECKLIST\n\n${lines.join('\n')}`);toast('Checklist exported')}

  document.addEventListener('click',e=>{
    const route=e.target.closest('[data-route]');if(route){ui.route=route.dataset.route;location.hash=ui.route;render();return}
    const el=e.target.closest('[data-action]');if(!el)return;const action=el.dataset.action;
    if(action==='close-modal')modal.close();
    if(action==='training-tab'){ui.trainingTab=el.dataset.tab;render()}
    if(action==='add-record')openRecord(el.dataset.entity);
    if(action==='edit-record')openRecord(el.dataset.entity,el.dataset.id);
    if(action==='delete-record')deleteRecord(el.dataset.entity,el.dataset.id);
    if(action==='edit-committee')openCommittee(el.dataset.id);
    if(action==='edit-slot')openSlot(el.dataset.id);
    if(action==='toggle-task'){const t=state.tasks.find(x=>x.id===el.dataset.id);if(t){completeTask(t,el.checked);save();render()}}
    if(action==='day-view'){ui.dayView=el.dataset.view;render()}
    if(action==='day-dept'){ui.dayDept=el.dataset.dept;render()}
    if(action==='print')window.print();
    if(action==='export-json')exportJson();
    if(action==='export-checklist')exportChecklist();
    if(action==='import-json')document.getElementById('importFile').click();
    if(action==='reset-demo'&&confirm('Reset all locally saved data to the original project template?')){state=clone(defaults);save('Data reset');render()}
  });
  document.addEventListener('change',e=>{
    const filter=e.target.dataset.filter;if(filter==='prep-dept')ui.prepDept=e.target.value;if(filter==='task-dept')ui.taskDept=e.target.value;if(filter==='task-status')ui.taskStatus=e.target.value;if(filter==='task-phase')ui.taskPhase=e.target.value;if(filter)render();
    if(e.target.id==='eventDate'){state.eventDate=e.target.value;save('Competition date saved');render()}
  });
  document.addEventListener('input',e=>{if(e.target.dataset.filter==='task-search'){ui.taskSearch=e.target.value;clearTimeout(ui.searchTimer);ui.searchTimer=setTimeout(()=>{render();const input=document.querySelector('[data-filter="task-search"]');if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length)}},180)}if(e.target.dataset.post){state.post[e.target.dataset.post]=e.target.value;save()}});
  document.getElementById('importFile').addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const imported=JSON.parse(reader.result);if(imported.version!==2)throw new Error('Unsupported backup');state=Object.assign(clone(defaults),imported);save('Backup imported');render()}catch(err){toast('Import failed: invalid backup file')}};reader.readAsText(file);e.target.value=''});
  document.getElementById('menuButton').addEventListener('click',()=>document.getElementById('sidebar').classList.toggle('open'));
  form.addEventListener('submit',e=>{e.preventDefault();submitModal()});
  window.addEventListener('hashchange',()=>{ui.route=(location.hash||'#dashboard').slice(1);render()});
  render();
})();
