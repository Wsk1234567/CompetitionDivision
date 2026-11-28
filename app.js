(function(){
  'use strict';
  const SEED=window.APP_DATA;
  const PHASES=SEED.phases;
  const DEPARTMENT_IDS=GoogleCompetitionData.departmentIds;
  const main=document.getElementById('main');
  const editor=document.getElementById('editor');
  const editorForm=document.getElementById('editorForm');
  let onlineData=null;
  let cloudStatus={state:'disconnected',message:'Not connected'};
  let editing=null;

  const preview={
    agenda:SEED.slots.map((slot,index)=>{const parts=slot.time.split(/\s*[–—-]\s*/);return {id:slot.id,start:parts[0]||'',end:parts[1]||'',title:slot.title,sortOrder:index+1,active:true}}),
    departments:GoogleCompetitionData.seedRows(SEED).departments.map(role=>({id:role.department_id,name:role.name,person:role.person_in_charge,scope:role.scope,sortOrder:role.sort_order,active:true})),
    tasks:SEED.tasks.map(t=>({...t,dept:GoogleCompetitionData.departmentForTask(t.dept,t)})).filter(t=>DEPARTMENT_IDS.includes(t.dept)).map((t,index)=>({...t,sortOrder:index+1,active:true}))
  };
  const store=GoogleCompetitionData.create({seed:SEED,onData:data=>{onlineData=data;render()},onStatus:status=>{cloudStatus=status;updateCloudUi();if(status.state==='error')toast(status.message)}});

  function data(){return onlineData||preview}
  function esc(value){return String(value??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
  function uid(){return globalThis.crypto?.randomUUID?.()||`task-${Date.now()}-${Math.random().toString(36).slice(2)}`}
  function route(){return (location.hash||'#agenda').slice(1)}
  function sorted(items){return [...items].sort((a,b)=>(a.sortOrder||0)-(b.sortOrder||0))}
  function taskDone(task){return Boolean(task.completed)||task.status==='Completed'}
  function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2600)}
  function updateCloudUi(){
    const el=document.getElementById('cloudState');el.dataset.state=cloudStatus.state;el.querySelector('span').textContent=cloudStatus.message||labelForStatus(cloudStatus.state);
    const button=document.getElementById('connectButton');const connected=store.isConnected();button.textContent=connected?'Refresh online':'Connect Google';button.disabled=['connecting','loading','saving'].includes(cloudStatus.state);
    document.getElementById('sheetButton').hidden=!store.getSheetId()||!connected;
  }
  function labelForStatus(state){return {disconnected:'Not connected',connecting:'Connecting…',loading:'Loading…',ready:'Saved online',saving:'Saving…',saved:'Saved online',error:'Connection problem',offline:'Offline · view only'}[state]||state}
  function setNav(active){document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===active))}
  function render(){
    const current=route();if(current.startsWith('department/')){setNav('departments');renderDepartment(GoogleCompetitionData.departmentForTask(current.split('/')[1]))}else{setNav(current==='departments'?'departments':'agenda');renderAgenda(current==='departments')}
  }
  function previewNotice(){if(onlineData)return '';return `<div class="preview-notice"><div><b>Preview only</b>Connect Google to load the shared online workspace and enable editing.</div><button class="button primary" data-action="connect">Connect Google</button></div>`}

  function renderAgenda(scrollDepartments=false){
    const d=data();
    const agenda=sorted(d.agenda).sort((a,b)=>String(a.start).padStart(5,'0').localeCompare(String(b.start).padStart(5,'0')));
    const departments=sorted(d.departments).filter(x=>DEPARTMENT_IDS.includes(x.id));
    main.innerHTML=`<div class="page"><section class="hero"><span class="eyebrow">Competition day</span><h1>Competition Agenda</h1><p>比赛当天的简单流程。选择下方 Department，才会看到该部门需要完成的工作。</p></section>${previewNotice()}${onlineData&&store.isConnected()?'<p><button class="button primary" data-action="add-agenda">＋ Add agenda item 新增流程</button></p>':''}<section class="agenda" aria-label="Competition agenda">${agenda.map((item,index)=>`<article class="agenda-row"><div class="agenda-time">${esc(item.start)} – ${esc(item.end)}</div><div class="agenda-activity"><h2>${esc(item.title)}</h2>${onlineData&&store.isConnected()?`<button class="button secondary agenda-edit" data-action="edit-agenda" data-id="${esc(item.id)}" aria-label="Edit ${esc(item.title)}">Edit 编辑</button>`:''}</div><span class="agenda-index">${String(index+1).padStart(2,'0')}</span></article>`).join('')}</section>
    <section class="section-block" id="departments"><div class="section-heading"><div><h2>Department Responsibilities</h2><p>选择你的 Department，查看、添加及修改全部 Job Scope。</p></div></div><div class="department-grid">${departments.map((department,index)=>departmentCard(department,index)).join('')}</div></section>${onlineData?sharePanel():''}</div>`;
    if(scrollDepartments)setTimeout(()=>document.getElementById('departments')?.scrollIntoView({behavior:'smooth'}),0)
  }
  function departmentCard(department,index){const jobs=data().tasks.filter(t=>t.dept===department.id&&t.active!==false);const complete=jobs.filter(taskDone).length;return `<button class="department-card" data-action="open-department" data-id="${department.id}"><span class="number">Department ${String(index+1).padStart(2,'0')}</span><h3>${esc(department.name)}</h3><p>${esc(department.scope)}</p><footer><span>Leader: ${esc(department.person||'未安排')}</span><b>${complete}/${jobs.length} completed</b></footer></button>`}
  function sharePanel(){return `<section class="section-block"><div class="connect-panel"><h2>Share this workspace</h2><p>让其他 Department Leaders 使用同一份在线资料：</p><ol><li>先在 Google Sheet 将他们的 Gmail 加为 Editor。</li><li>再把 Workspace Link 发给他们。</li><li>他们打开链接并使用获授权的 Google 账号连接。</li></ol><button class="button primary" data-action="copy-link">Copy workspace link</button> <button class="button secondary" data-action="open-sheet">Open Google Sheet</button></div></section>`}

  function renderDepartment(id){
    const previousPhases=[...main.querySelectorAll('.phase-group')];
    const sameDepartment=previousPhases[0]?.dataset.department===id;
    const openPhases=new Set(previousPhases.filter(phase=>phase.open).map(phase=>phase.dataset.phase));
    const scrollTop=window.scrollY;
    const d=data();const department=d.departments.find(x=>x.id===id);if(!department){location.hash='departments';return}const jobs=sorted(d.tasks.filter(t=>t.dept===id&&t.active!==false));const complete=jobs.filter(taskDone).length;const percent=jobs.length?Math.round(complete/jobs.length*100):0;
    const groups=PHASES.map(phase=>({phase,tasks:jobs.filter(t=>t.phase===phase.id)})).filter(group=>group.tasks.length||onlineData);
    main.innerHTML=`<div class="page"><div class="page-top"><div><button class="back-link" data-action="back-departments">← All Departments</button><span class="eyebrow">Department job scope</span><h1>${esc(department.name)}</h1><p>${esc(department.scope)}</p></div><aside class="leader-box"><small>Committee Members</small><b>${esc(department.person||'未安排')}</b><button class="job-action" data-action="edit-leader" data-id="${id}">Edit members</button></aside></div>${previewNotice()}<div class="progress-line"><strong>${percent}%</strong><span>${complete} of ${jobs.length} jobs completed</span><div class="progress-track"><i style="width:${percent}%"></i></div></div><section class="phase-list">${groups.map((group,index)=>phaseGroup(group,id,sameDepartment?openPhases.has(group.phase.id):index===0)).join('')}</section></div>`;
    if(sameDepartment)window.scrollTo({top:scrollTop,behavior:'instant'});
  }
  function phaseGroup(group,departmentId,isOpen){return `<details class="phase-group" data-department="${departmentId}" data-phase="${group.phase.id}" ${isOpen?'open':''}><summary>${esc(group.phase.name)} <small>${esc(group.phase.cn)}</small><span>${group.tasks.filter(taskDone).length}/${group.tasks.length}</span></summary><div class="job-list">${group.tasks.length?group.tasks.map(jobCard).join(''):'<div class="empty"><b>No jobs in this phase</b>添加这个阶段需要完成的工作。</div>'}<button class="add-job" data-action="add-job" data-dept="${departmentId}" data-phase="${group.phase.id}">＋ Add job to ${esc(group.phase.name)}</button></div></details>`}
  function jobCard(job){const meta=[job.assigned?`PIC: ${job.assigned}`:'PIC: 未安排',job.deadline?`Deadline: ${job.deadline}`:'No deadline',job.status||'Not Started'];return `<article class="job ${taskDone(job)?'done':''}"><input type="checkbox" aria-label="Mark ${esc(job.name)} completed" data-action="toggle-job" data-id="${job.id}" ${taskDone(job)?'checked':''} ${onlineData?'':'disabled'}><div class="job-main"><h3>${esc(job.name)}</h3><div class="job-meta">${meta.map(x=>`<span>${esc(x)}</span>`).join('')}</div>${job.remarks?`<div class="job-meta"><span>${esc(job.remarks)}</span></div>`:''}</div><div class="job-actions"><button class="job-action" data-action="edit-job" data-id="${job.id}">Edit</button><button class="job-action danger" data-action="delete-job" data-id="${job.id}">Delete</button></div></article>`}

  function requireOnline(){if(!onlineData||!store.isConnected()){toast('Connect Google to edit the shared online workspace.');return false}return true}
  function field(name,label,type,value='',options=[]){let control;if(type==='textarea')control=`<textarea name="${name}">${esc(value)}</textarea>`;else if(type==='select')control=`<select name="${name}">${options.map(([v,l])=>`<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;else control=`<input type="${type}" name="${name}" value="${esc(value)}" ${name==='name'?'required':''}>`;return `<label class="field ${type==='textarea'?'full':''}"><span>${esc(label)}</span>${control}</label>`}
  function openJobEditor(job,deptId,phaseId){
    if(!requireOnline())return;const value=job||{id:uid(),name:'',dept:deptId,phase:phaseId,category:'Department Job',assigned:'',deadline:'',status:'Not Started',priority:'Medium',remarks:'',completed:false,active:true,sortOrder:Math.max(0,...data().tasks.map(t=>Number(t.sortOrder)||0))+1};editing={type:'task',record:value,isNew:!job};
    document.getElementById('editorKicker').textContent=job?'Edit department job':'New department job';document.getElementById('editorTitle').textContent=job?'Update job':'Add job';document.getElementById('editorBody').innerHTML=[field('name','Job name 工作名称','text',value.name),field('phase','Phase 阶段','select',value.phase,PHASES.map(p=>[p.id,`${p.name} · ${p.cn}`])),field('assigned','Person in charge 负责人','text',value.assigned),field('deadline','Deadline','date',value.deadline),field('status','Status','select',value.status,[['Not Started','Not Started'],['In Progress','In Progress'],['Pending','Pending'],['Completed','Completed']]),field('priority','Priority','select',value.priority,[['Low','Low'],['Medium','Medium'],['High','High']]),field('category','Category','text',value.category),field('remarks','Remarks 备注','textarea',value.remarks)].join('');editor.showModal()
  }
  function openLeaderEditor(department){if(!requireOnline())return;editing={type:'department',record:department};document.getElementById('editorKicker').textContent=department.name;document.getElementById('editorTitle').textContent='Edit committee members';const label=department.id==='training'?'组长、组员及 Trainers':'组长、组员及监督人员';document.getElementById('editorBody').innerHTML=field('person',label,'textarea',department.person)+field('scope','Department Job Scope Summary','textarea',department.scope);editor.showModal()}
  function openAgendaEditor(item){
    if(!requireOnline())return;
    const isNew=!item;
    item??={id:uid(),title:'',start:'',end:'',active:true,sortOrder:Math.max(0,...data().agenda.map(row=>Number(row.sortOrder)||0))+1};
    editing={type:'agenda',record:item};
    document.getElementById('editorKicker').textContent='Competition Agenda';
    document.getElementById('editorTitle').textContent=isNew?'Add agenda item 新增流程':'Edit agenda item 编辑流程';
    document.getElementById('editorBody').innerHTML=[
      field('title','Activity 活动名称','text',item.title),
      field('start','Start time 开始时间','time',String(item.start).padStart(5,'0')),
      field('end','End time 结束时间','time',String(item.end).padStart(5,'0'))
    ].join('')+'<p class="field full" id="agenda-error" role="alert" hidden></p>';
    document.querySelectorAll('#editorBody input').forEach(input=>{input.required=true});
    editor.showModal();
  }
  async function saveEditor(){
    const values=Object.fromEntries(new FormData(editorForm).entries());
    if(editing.type==='agenda'){
      const {title,start,end}=values;
      const message=document.getElementById('agenda-error');
      if(!title.trim()||!start||!end||end<=start){
        message.textContent='请输入活动名称，并确认结束时间晚于开始时间。';
        message.hidden=false;
        return;
      }
      message.hidden=true;
    }
    const saveButton=document.getElementById('saveButton');
    if(saveButton.disabled)return;
    saveButton.disabled=true;
    saveButton.textContent='Saving…';
    try{
      const record={...editing.record,...values};
      if(editing.type==='agenda'){
        record.title=record.title.trim();
        await store.saveEntity('agenda',record);
      }else if(editing.type==='task'){
        record.completed=record.status==='Completed';
        await store.saveEntity('tasks',record);
      }else{
        await store.saveEntity('departments',record);
      }
      editor.close();
      toast('Saved online');
    }catch(error){
      const message=editing.type==='agenda'&&document.getElementById('agenda-error');
      if(message){
        message.textContent=error.message||'Save failed. Try again.';
        message.hidden=false;
      }else toast(error.message||'Save failed. Try again.');
    }finally{
      saveButton.disabled=false;
      saveButton.textContent='Save online';
    }
  }
  async function toggleJob(id,checked,control){if(!requireOnline()){control.checked=!checked;return}const job=data().tasks.find(t=>t.id===id);control.disabled=true;try{await store.saveEntity('tasks',{...job,completed:checked,status:checked?'Completed':job.status==='Completed'?'Not Started':job.status});toast('Saved online')}catch(error){control.checked=!checked;toast(error.message||'Save failed')}finally{control.disabled=false}}
  async function deleteJob(id){if(!requireOnline())return;const job=data().tasks.find(t=>t.id===id);if(!job||!confirm(`Delete “${job.name}”?`))return;try{await store.saveEntity('tasks',job,'delete');toast('Job deleted')}catch(error){toast(error.message||'Delete failed')}}
  async function copyLink(){const link=store.getShareUrl();if(!link)return;try{await navigator.clipboard.writeText(link);toast('Workspace link copied')}catch{window.prompt('Copy this workspace link:',link)}}

  document.addEventListener('click',event=>{
    const actionEl=event.target.closest('[data-action]');if(!actionEl)return;const action=actionEl.dataset.action;
    if(action==='connect')store.connect();
    if(action==='open-department')location.hash=`department/${actionEl.dataset.id}`;
    if(action==='back-departments')location.hash='departments';
    if(action==='add-job')openJobEditor(null,actionEl.dataset.dept,actionEl.dataset.phase);
    if(action==='edit-job'){const job=data().tasks.find(t=>t.id===actionEl.dataset.id);if(job)openJobEditor(job,job.dept,job.phase)}
    if(action==='delete-job')deleteJob(actionEl.dataset.id);
    if(action==='edit-leader'){const department=data().departments.find(d=>d.id===actionEl.dataset.id);if(department)openLeaderEditor(department)}
    if(action==='add-agenda')openAgendaEditor();
    if(action==='edit-agenda'){
      const item=data().agenda.find(row=>row.id===actionEl.dataset.id);
      if(item)openAgendaEditor(item);
    }
    if(action==='close-editor')editor.close();
    if(action==='copy-link')copyLink();
    if(action==='open-sheet')store.openSheet();
  });
  document.addEventListener('change',event=>{const el=event.target;if(el.dataset.action==='toggle-job')toggleJob(el.dataset.id,el.checked,el)});
  document.getElementById('connectButton').addEventListener('click',()=>store.isConnected()?store.loadWorkspace():store.connect());
  document.getElementById('sheetButton').addEventListener('click',()=>store.openSheet());
  editorForm.addEventListener('submit',event=>{event.preventDefault();saveEditor()});
  window.addEventListener('hashchange',render);
  store.init();updateCloudUi();render();
})();
