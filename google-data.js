(function(){
  'use strict';
  const FILE_NAME='Competition Division 资料';
  const committeeNames={oc:'OC',secretary:'Secretary','finance-logistics':'Treasurer & Logistics',food:'Food & Venue',program:'Program & Closing',training:'Training'};
  const departmentIds=Object.keys(committeeNames);
  const retiredRoles=new Set(['registration','treasurer','logistics']);
  const departmentForTask=(id,task={})=>{
    if(id==='registration')return 'secretary';
    if(id==='treasurer')return 'finance-logistics';
    if(id!=='logistics')return id;
    if(/Ceremony|仪式|颁奖|主持|摄影|合照|致辞|嘉宾|获奖名单/i.test(`${task.category||''} ${task.name||''}`))return 'program';
    if(/Venue|Contingency|场地|指定区域/i.test(`${task.category||''} ${task.name||''}`))return 'food';
    return 'finance-logistics';
  };
  const addedRoles=new Set(['oc','secretary','finance-logistics','program']);
  const roleMigration='Competition_Committee_structure_v2';
  const APP_PROPERTY_KEY='competitionDivisionApp';
  const APP_PROPERTY_VALUE='wsk-competition-division-v1';
  const SCOPES=['https://www.googleapis.com/auth/drive.file','https://www.googleapis.com/auth/spreadsheets'].join(' ');
  const SESSION_ID=globalThis.crypto?.randomUUID?.()||`session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const tabs={
    agenda:{title:'Agenda',id:'agenda_id',headers:['agenda_id','start_time','end_time','title','sort_order','active','updated_at']},
    departments:{title:'Departments',id:'department_id',headers:['department_id','name','short_name','person_in_charge','scope','color','sort_order','active','updated_at']},
    tasks:{title:'Tasks',id:'task_id',headers:['task_id','name','department_id','phase','category','assigned_to','deadline','status','priority','remarks','completed','sort_order','active','updated_at']},
    settings:{title:'Settings',id:'key',headers:['key','value','updated_at']},
    audit:{title:'Audit Log',id:'revision_id',headers:['revision_id','entity_type','entity_id','action','payload_json','updated_at','session_id']}
  };
  const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const bool=value=>value===true||String(value).toLowerCase()==='true';
  const asNumber=value=>Number(value)||0;

  function rowToObject(headers,row,rowNumber){const out={};headers.forEach((h,i)=>out[h]=row?.[i]??'');out.__row=rowNumber;return out}
  function objectToRow(headers,record){return headers.map(h=>record[h]??'')}
  function parseTimeRange(value){const parts=String(value).split(/\s*[–—-]\s*/);return [parts[0]||'',parts[1]||'']}
  function normalize(entity,record){
    if(entity==='agenda')return {id:record.agenda_id,start:record.start_time,end:record.end_time,title:record.title,sortOrder:asNumber(record.sort_order),active:bool(record.active),updatedAt:record.updated_at,__row:record.__row};
    if(entity==='departments')return {id:record.department_id,name:record.name,short:record.short_name,person:record.person_in_charge,scope:record.scope,color:record.color,sortOrder:asNumber(record.sort_order),active:bool(record.active),updatedAt:record.updated_at,__row:record.__row};
    if(entity==='tasks')return {id:record.task_id,name:record.name,dept:record.department_id,phase:record.phase,category:record.category,assigned:record.assigned_to,deadline:record.deadline,status:record.status||'Not Started',priority:record.priority||'Medium',remarks:record.remarks,completed:bool(record.completed),sortOrder:asNumber(record.sort_order),active:bool(record.active),updatedAt:record.updated_at,__row:record.__row};
    return record;
  }
  function denormalize(entity,record){
    const now=new Date().toISOString();
    if(entity==='agenda')return {agenda_id:record.id,start_time:record.start,end_time:record.end,title:record.title,sort_order:record.sortOrder,active:record.active!==false,updated_at:now};
    if(entity==='departments')return {department_id:record.id,name:record.name,short_name:record.short,person_in_charge:record.person||'',scope:record.scope||'',color:record.color||'#b4232d',sort_order:record.sortOrder,active:record.active!==false,updated_at:now};
    if(entity==='tasks')return {task_id:record.id,name:record.name,department_id:record.dept,phase:record.phase,category:record.category||'',assigned_to:record.assigned||'',deadline:record.deadline||'',status:record.completed?'Completed':record.status||'Not Started',priority:record.priority||'Medium',remarks:record.remarks||'',completed:Boolean(record.completed),sort_order:record.sortOrder||0,active:record.active!==false,updated_at:now};
    return record;
  }

  function seedRows(seed){
    const agenda=seed.slots.map((slot,index)=>{const [start,end]=parseTimeRange(slot.time);return {agenda_id:slot.id,start_time:start,end_time:end,title:slot.title,sort_order:index+1,active:true,updated_at:new Date().toISOString()}});
    const roleScopes={
      secretary:'负责文书、报名、签到、计分、复核和排名。',
      'finance-logistics':'负责预算、收支、采购和器材。',
      food:'负责场地、备用场地、餐食、饮水及福利。',
      program:'负责节目流程、仪式、颁奖及摄影。',
      training:'负责训练安排、参赛队伍与竞赛执行。'
    };
    const departments=departmentIds.map((id,index)=>{
      const committee=seed.committee.find(c=>c.dept===id);
      return {department_id:id,name:committeeNames[id],short_name:committeeNames[id],person_in_charge:committee?.person||'',scope:roleScopes[id]||committee?.scope||'',color:'#b4232d',sort_order:index+1,active:true,updated_at:new Date().toISOString()};
    });
    const tasks=seed.tasks.filter(t=>departmentIds.includes(departmentForTask(t.dept,t))).map((t,index)=>({task_id:t.id,name:t.name,department_id:departmentForTask(t.dept,t),phase:t.phase,category:t.category||'',assigned_to:t.assigned||'',deadline:t.deadline||'',status:t.status||'Not Started',priority:t.priority||'Medium',remarks:t.remarks||'',completed:Boolean(t.completed),sort_order:index+1,active:true,updated_at:new Date().toISOString()}));
    const settings=[{key:'schema_version',value:'1',updated_at:new Date().toISOString()},{key:'project_title',value:'Divisional Competition',updated_at:new Date().toISOString()},{key:'timezone',value:'Asia/Kuala_Lumpur',updated_at:new Date().toISOString()}];
    return {agenda,departments,tasks,settings};
  }

  function create({seed,onData,onStatus}){
    const config=window.COMPETITION_CONFIG||{};
    let token='';let tokenClient=null;let sheetId=new URLSearchParams(location.search).get('sheet')||'';let expired=false;let busy=false;let data=null;
    function report(state,message=''){onStatus?.({state,message,sheetId,connected:Boolean(token),shareUrl:sheetId?workspaceUrl(sheetId):''})}
    function workspaceUrl(id){const url=new URL(location.href);url.searchParams.set('sheet',id);url.hash='agenda';return url.toString()}
    async function api(url,options={}){
      if(!token)throw new Error('AUTH_REQUIRED');
      const response=await fetch(url,{...options,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',...(options.headers||{})}});
      if(response.status===401){token='';expired=true;report('error','Google authorization expired. Connect again.');throw new Error('AUTH_REQUIRED')}
      if(!response.ok){const detail=await response.json().catch(()=>({}));const error=new Error(detail?.error?.message||`Google API ${response.status}`);error.status=response.status;throw error}
      return response.status===204?null:response.json();
    }
    async function sheetExists(id){try{await api(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}?fields=spreadsheetId`);return true}catch(error){if([403,404].includes(error.status))return false;throw error}}
    async function createSheet(){
      const file=await api('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',body:JSON.stringify({name:FILE_NAME,mimeType:'application/vnd.google-apps.spreadsheet',appProperties:{[APP_PROPERTY_KEY]:APP_PROPERTY_VALUE}})});
      sheetId=file.id;history.replaceState(null,'',workspaceUrl(sheetId));await initializeSheet(true);return sheetId;
    }
    async function findOrCreateSheet(){
      if(sheetId){if(await sheetExists(sheetId))return sheetId;throw new Error('This Google account cannot open the shared Competition Sheet. Ask the owner to share it with this account.')}
      const query=[`appProperties has { key='${APP_PROPERTY_KEY}' and value='${APP_PROPERTY_VALUE}' }`,`mimeType='application/vnd.google-apps.spreadsheet'`,'trashed=false'].join(' and ');
      const result=await api(`https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&orderBy=createdTime&fields=files(id,name,createdTime)`);
      sheetId=result.files?.[0]?.id||'';
      if(!sheetId)return createSheet();
      history.replaceState(null,'',workspaceUrl(sheetId));return sheetId;
    }
    async function initializeSheet(isNew=false){
      const book=await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}?fields=sheets.properties(sheetId,title)`);const sheets=book.sheets||[];const requests=[];const titles=Object.values(tabs).map(t=>t.title);
      if(!sheets.some(s=>s.properties.title==='Agenda')&&sheets[0])requests.push({updateSheetProperties:{properties:{sheetId:sheets[0].properties.sheetId,title:'Agenda',gridProperties:{frozenRowCount:1}},fields:'title,gridProperties.frozenRowCount'}});
      titles.filter(title=>title!=='Agenda'&&!sheets.some(s=>s.properties.title===title)).forEach(title=>requests.push({addSheet:{properties:{title,gridProperties:{frozenRowCount:1}}}}));
      if(requests.length)await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}:batchUpdate`,{method:'POST',body:JSON.stringify({requests})});
      const seeded=seedRows(seed);
      for(const [entity,definition] of Object.entries(tabs)){
        const existing=await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(`'${definition.title}'!A1:A2`)}`);
        if(!existing.values?.length||isNew){const records=entity==='audit'?[]:seeded[entity]||[];const values=[definition.headers,...records.map(r=>objectToRow(definition.headers,r))];await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(`'${definition.title}'!A1`)}?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values})})}
      }
      const updated=await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}?fields=sheets.properties(sheetId,title)`);const formatRequests=[];
      for(const sheet of updated.sheets||[]){const definition=Object.values(tabs).find(t=>t.title===sheet.properties.title);if(!definition)continue;formatRequests.push({repeatCell:{range:{sheetId:sheet.properties.sheetId,startRowIndex:0,endRowIndex:1,startColumnIndex:0,endColumnIndex:definition.headers.length},cell:{userEnteredFormat:{backgroundColor:{red:.11,green:.16,blue:.19},textFormat:{foregroundColor:{red:1,green:1,blue:1},bold:true}},note:'由 Divisional Competition 网站维护，请不要删除表头。'},fields:'userEnteredFormat(backgroundColor,textFormat),note'}})}
      if(formatRequests.length)await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}:batchUpdate`,{method:'POST',body:JSON.stringify({requests:formatRequests})});
    }
    async function migrateCommitteeRoles(result){
      const seeded=seedRows(seed);
      const additions=['departments','tasks'].map(entity=>{
        const rows=result.valueRanges?.[entity==='departments'?1:2]?.values||[];
        const definition=tabs[entity];
        if(!definition.headers.every((header,index)=>rows[0]?.[index]===header)){
          throw new Error(`Unexpected columns in ${definition.title}. Check the Sheet headers.`);
        }
        const existing=new Set(rows.slice(1).map(row=>row[0]));
        return [entity,seeded[entity].filter(record=>addedRoles.has(record.department_id)&&!existing.has(record[definition.id]))];
      }).filter(([,records])=>records.length);
      if(!additions.length)return false;

      const endpoint=`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}`;
      const readBook=()=>api(`${endpoint}?fields=sheets.properties(sheetId,title),namedRanges.name`);
      const book=await readBook();
      const isMigrated=value=>value.namedRanges?.some(range=>range.name===roleMigration);
      if(isMigrated(book))return true;
      const sheetNumber=entity=>book.sheets.find(s=>s.properties.title===tabs[entity].title).properties.sheetId;
      // Commit both sets of rows and a unique migration marker together.
      const requests=[{addNamedRange:{namedRange:{namedRangeId:roleMigration,name:roleMigration,range:{sheetId:sheetNumber('departments'),startRowIndex:0,endRowIndex:1,startColumnIndex:0,endColumnIndex:1}}}}];
      for(const [entity,records] of additions){
        const rows=records.map(record=>({values:objectToRow(tabs[entity].headers,record).map(value=>({
          userEnteredValue:typeof value==='boolean'?{boolValue:value}:typeof value==='number'?{numberValue:value}:{stringValue:String(value)}
        }))}));
        requests.push({appendCells:{sheetId:sheetNumber(entity),rows,fields:'userEnteredValue'}});
      }
      try{
        await api(`${endpoint}:batchUpdate`,{method:'POST',body:JSON.stringify({requests})});
      }catch(error){
        if(![400,409].includes(error.status)||!isMigrated(await readBook()))throw error;
      }
      return true;
    }
    function committeeUpdates(result){
      const departments=result.valueRanges[1].values;
      const tasks=result.valueRanges[2].values;
      const departmentColumn=tasks[0].indexOf('department_id');
      const activeColumn=departments[0].indexOf('active');
      const updates=[];
      const originalTasks=new Map(seed.tasks.map(task=>[task.id,task]));
      const currentRoles=new Map(seedRows(seed).departments.map(role=>[role.department_id,role]));
      const cell=(title,column,row,value)=>({range:`'${title}'!${String.fromCharCode(65+column)}${row}`,values:[[value]]});
      tasks.slice(1).forEach((row,index)=>{
        const previous=row[departmentColumn];
        if(!retiredRoles.has(previous))return;
        const task=originalTasks.get(row[0])||{name:row[1],category:row[4]};
        updates.push(cell('Tasks',departmentColumn,index+2,departmentForTask(previous,task)));
      });
      departments.slice(1).forEach((row,index)=>{
        const id=row[0];
        if(retiredRoles.has(id)&&bool(row[activeColumn]))updates.push(cell('Departments',activeColumn,index+2,false));
        const role=currentRoles.get(id);
        if(!role)return;
        for(const key of ['name','short_name','sort_order']){
          const column=departments[0].indexOf(key);
          if(String(row[column])!==String(role[key]))updates.push(cell('Departments',column,index+2,role[key]));
        }
        const oldScope=seed.committee.find(person=>person.dept===id)?.scope;
        const scopeColumn=departments[0].indexOf('scope');
        if(row[scopeColumn]===oldScope&&oldScope!==role.scope)updates.push(cell('Departments',scopeColumn,index+2,role.scope));
      });
      return updates;
    }
    async function loadWorkspace(){
      report('loading','Loading online workspace…');
      const entities=['agenda','departments','tasks','settings'];const params=new URLSearchParams();entities.forEach(entity=>params.append('ranges',`'${tabs[entity].title}'!A:Z`));params.set('majorDimension','ROWS');
      const readWorkspace=()=>api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values:batchGet?${params}`);
      let result=await readWorkspace();
      if(await migrateCommitteeRoles(result))result=await readWorkspace();
      const updates=committeeUpdates(result);
      if(updates.length){
        await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values:batchUpdate`,{
          method:'POST',body:JSON.stringify({valueInputOption:'RAW',data:updates})
        });
        result=await readWorkspace();
      }
      const next={sheetId};
      entities.forEach((entity,index)=>{const definition=tabs[entity];const rows=result.valueRanges?.[index]?.values||[definition.headers];next[entity]=rows.slice(1).map((row,i)=>normalize(entity,rowToObject(definition.headers,row,i+2))).filter(r=>entity==='settings'||r.active!==false)});
      data=next;onData?.(next);report('ready','Saved online');return next;
    }
    async function appendAudit(entity,entityId,action,payload){const d=tabs.audit;const row=[uid(),entity,entityId,action,JSON.stringify(payload),new Date().toISOString(),SESSION_ID];await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(`'${d.title}'!A:G`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:[row]})})}
    async function saveEntity(entity,record,action='upsert'){
      if(!token)throw new Error('Connect Google before editing.');if(!navigator.onLine)throw new Error('You are offline. Editing is disabled to prevent data loss.');if(busy)throw new Error('Another change is still saving.');busy=true;report('saving','Saving online…');
      try{
        const definition=tabs[entity];if(!definition)throw new Error('Unknown data type');const saved=denormalize(entity,{...record,active:action!=='delete'});const row=objectToRow(definition.headers,saved);const current=(data?.[entity]||[]).find(item=>item.id===record.id);if(current?.__row){await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(`'${definition.title}'!A${current.__row}:${String.fromCharCode(64+definition.headers.length)}${current.__row}`)}?valueInputOption=RAW`,{method:'PUT',body:JSON.stringify({values:[row]})})}else{await api(`https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${encodeURIComponent(`'${definition.title}'!A:${String.fromCharCode(64+definition.headers.length)}`)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,{method:'POST',body:JSON.stringify({values:[row]})})}
        await appendAudit(entity,record.id,action,saved);await loadWorkspace();report('saved','Saved online');return saved;
      }catch(error){report('error',error.message||'Save failed. Try again.');throw error}finally{busy=false}
    }
    function ensureTokenClient(){
      if(!config.googleClientId){report('error','Google Client ID is not configured.');return false}if(!window.google?.accounts?.oauth2){report('error','Google sign-in did not load. Check your connection.');return false}
      if(!tokenClient)tokenClient=google.accounts.oauth2.initTokenClient({client_id:config.googleClientId,scope:SCOPES,callback:async response=>{if(response.error){report('error',response.error_description||'Google authorization was not completed.');return}token=response.access_token;expired=false;setTimeout(()=>{if(token===response.access_token){token='';expired=true;report('error','Google authorization expired. Connect again.')}},Math.max(60,Number(response.expires_in||3600)-60)*1000);try{report('connecting','Opening online workspace…');await findOrCreateSheet();await initializeSheet(false);await loadWorkspace()}catch(error){report('error',error.message||'Could not open Google Sheet.')}},error_callback:()=>report('error','Google sign-in window was closed.')});return true;
    }
    function connect(){if(!navigator.onLine){report('offline','Offline. Connect to the internet to load the workspace.');return}if(!ensureTokenClient())return;report('connecting','Connecting Google…');tokenClient.requestAccessToken({prompt:expired?'':'select_account'})}
    function disconnect(){if(token&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(token,()=>{});token='';data=null;report('disconnected','Not connected')}
    function openSheet(){if(sheetId)window.open(`https://docs.google.com/spreadsheets/d/${sheetId}/edit`,'_blank','noopener')}
    function init(){report('disconnected',sheetId?'Connect Google to open the shared workspace.':'Connect Google to create the online workspace.');window.addEventListener('offline',()=>report('offline','Offline. Editing is disabled.'));window.addEventListener('online',()=>report(token?'ready':'disconnected',token?'Back online.':'Connect Google.'))}
    return {init,connect,disconnect,loadWorkspace,saveEntity,openSheet,getSheetId:()=>sheetId,getShareUrl:()=>sheetId?workspaceUrl(sheetId):'',isConnected:()=>Boolean(token)};
  }
  window.GoogleCompetitionData={create,departmentForTask,committeeNames:Object.freeze(committeeNames),departmentIds:Object.freeze(departmentIds),seedRows,__test:{seedRows,normalize,denormalize,parseTimeRange}};
})();
