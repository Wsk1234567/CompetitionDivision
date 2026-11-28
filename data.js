(function(){
  const departments=[
    {id:'advisory',name:'Advisory Officer',short:'Advisory Officer'},
    {id:'oc',name:'Organising Chairman',short:'OC'},
    {id:'voc',name:'Vice Organising Chairman',short:'Vice OC'},
    {id:'secretary',name:'Secretary',short:'Secretary'},
    {id:'treasurer',name:'Treasurer',short:'Treasurer'},
    {id:'training',name:'Training & Competition Department',short:'Training & Competition'},
    {id:'registration',name:'Registration & Tabulation Department',short:'Registration & Tabulation'},
    {id:'logistics',name:'Logistics & Ceremony Department',short:'Logistics & Ceremony'},
    {id:'food',name:'Food & Welfare Department',short:'Food & Welfare'}
  ];
  const phases=[
    {id:'planning',name:'Initial Planning',cn:'前期策划'},
    {id:'training-prep',name:'Training Preparation',cn:'训练筹备'},
    {id:'training-period',name:'Training Period',cn:'正式训练'},
    {id:'competition-prep',name:'Competition Preparation',cn:'比赛筹备'},
    {id:'final-prep',name:'Final Preparation',cn:'最后准备'},
    {id:'competition-day',name:'Competition Day',cn:'比赛当天'},
    {id:'post',name:'Post-Competition',cn:'赛后工作'}
  ];
  let counter=0;
  const task=(name,dept,phase,category,priority='Medium',deadline='',assigned='',slot='')=>({id:`task-${++counter}`,name,dept,phase,category,priority,deadline,assigned,slot,status:'Not Started',remarks:'',completed:false});
  const tasks=[
    task('确定比赛日期、目的及规模','oc','planning','Event Direction','High'),task('成立筹委会并确认部门负责人','oc','planning','Committee','High'),task('审核活动方向及计划书','advisory','planning','Governance','High'),task('准备活动 Proposal','secretary','planning','Documents','High'),task('制定整体活动预算','treasurer','planning','Finance','High'),task('制定整体筹备时间表','voc','planning','Timeline','High'),
    task('确定参赛组别及每队人数','training','training-prep','Team Arrangement','High'),task('招募参赛者并分配队伍','training','training-prep','Team Arrangement','High'),task('确定 Trainer 及建立联络群组','training','training-prep','Trainer Arrangement'),task('确认训练场地使用权限','logistics','training-prep','Venue','High'),task('制定各队训练时间表','training','training-prep','Schedule','High'),task('准备训练器材及备用器材','logistics','training-prep','Equipment'),task('确认训练期间饮用水及膳食需求','food','training-prep','Welfare'),task('准备训练场地申请信','secretary','training-prep','Documents'),
    task('记录每次训练出席率','training','training-period','Attendance'),task('记录各队已完成课程','training','training-period','Progress'),task('收集 Trainer Feedback','training','training-period','Feedback'),task('安排针对性补课或额外训练','training','training-period','Improvement'),task('安排 Mock Competition','training','training-period','Mock Competition','High'),task('管理训练器材借用及归还','logistics','training-period','Equipment'),task('统计训练期间费用','treasurer','training-period','Finance'),
    task('确定正式比赛项目及形式','training','competition-prep','Competition Rules','High'),task('制定比赛规则及评分标准','training','competition-prep','Competition Rules','High'),task('准备比赛题目及实操情景','training','competition-prep','Competition Questions','High'),task('制定同分、违规及申诉处理方式','training','competition-prep','Competition Rules','High'),task('邀请并安排 Judges','training','competition-prep','Judges Arrangement','High'),task('招募及培训模拟伤患','training','competition-prep','Casualties Arrangement'),task('建立成绩统计系统并测试公式','registration','competition-prep','Tabulation','High'),task('准备报名表并确认参赛资格','registration','competition-prep','Registration','High'),task('制定场地平面图及人员路线','logistics','competition-prep','Competition Venue','High'),task('准备比赛器材清单','logistics','competition-prep','Competition Equipment'),task('准备开幕及闭幕仪式流程','logistics','competition-prep','Ceremony Preparation'),task('统计所有人员餐数及饮食需求','food','competition-prep','Food Arrangement','High'),task('寻找供应商并确认菜单','food','competition-prep','Food Arrangement'),task('准备裁判、教练及嘉宾邀请函','secretary','competition-prep','Required Documents'),task('审核各部门采购需求','treasurer','competition-prep','Finance'),
    task('确认最终参赛名单','training','final-prep','Team Arrangement','High'),task('确认比赛题目保密安排','training','final-prep','Competition Questions','High'),task('完成全流程演练','voc','final-prep','Rehearsal','High'),task('确认雨天备用方案','logistics','final-prep','Contingency','High'),task('复核成绩计算公式','registration','final-prep','Tabulation','High'),task('确认紧急应变与实际急救值勤','oc','final-prep','Safety','High'),task('确认食物送达时间及备用餐食','food','final-prep','Food Arrangement'),task('准备证书名单','secretary','final-prep','Required Documents'),
    task('收集裁判评语','training','post','Feedback'),task('保存原始评分表及最终成绩','registration','post','Records','High'),task('清点及归还所有器材','logistics','post','Equipment Return','High'),task('完成财务结算及报告','treasurer','post','Financial Report','High'),task('完成赛后活动报告','secretary','post','Activity Report'),task('主持赛后检讨会议','oc','post','Post-Mortem','High'),task('提出未来训练改善方案','training','post','Future Improvements')
  ];
  const slots=[
    {id:'s1',time:'07:00 – 07:30',title:'筹委会集合及准备',duties:{oc:['确认所有部门负责人到场','进行工作人员简报','确认实际急救值勤及紧急应变安排'],secretary:['准备活动文件及联络名单'],training:['确认裁判及模拟伤患安排','检查比赛题目及评分表','确认比赛工作人员岗位'],registration:['准备签到表及队伍编号','检查成绩统计系统'],logistics:['布置比赛场地','检查比赛器材及备用器材','设置指示牌及报到柜台','检查音响及麦克风'],food:['检查早餐及饮用水安排']}},
    {id:'s2',time:'07:30 – 08:00',title:'参赛者及裁判报到',duties:{oc:['监督报到情况','处理临时缺席及人员问题'],training:['确认各队最终参赛人员','确认裁判及模拟伤患到场'],registration:['参赛者、裁判及工作人员签到','分发队伍编号','记录迟到及缺席人员','引导队伍前往集合区'],logistics:['接待裁判及嘉宾','协助人员前往指定区域'],food:['核对实际用餐人数','分发早餐（如有）']}},
    {id:'s3',time:'08:00 – 08:30',title:'赛前简报',duties:{oc:['确认比赛当天总流程','说明紧急情况处理方式'],training:['进行裁判简报','统一评分及扣分标准','向模拟伤患说明要求','确认计时员岗位'],registration:['讲解队伍轮换顺序','讲解等候区及隔离区规定'],logistics:['确认各比赛场地准备就绪']}},
    {id:'s4',time:'08:30 – 09:00',title:'开幕仪式',duties:{oc:['主席致辞','宣布比赛正式开始'],registration:['安排全体参赛者集合','维持集合秩序'],logistics:['安排主持人及致辞人员','控制音响及麦克风','执行开幕仪式流程','进行摄影记录']}},
    {id:'s5',time:'09:00 – 12:00',title:'上午比赛',duties:{oc:['监督整体比赛进度','处理比赛延误及突发情况'],training:['安排队伍按照时间表进场','监督各比赛项目','安排计时及裁判评分','处理比赛规则疑问'],registration:['管理等候区及隔离区','带领队伍前往比赛区域','收集评分表并输入成绩'],logistics:['每轮后恢复场地及器材','补充消耗品','处理器材损坏或不足','进行比赛摄影'],food:['提供饮用水','确认午餐送达时间']}},
    {id:'s6',time:'12:00 – 13:00',title:'午餐及休息',duties:{oc:['检查上午比赛完成情况','确认下午比赛安排'],training:['确认剩余比赛项目','提醒下午比赛集合时间'],registration:['整理上午比赛成绩','检查评分表是否遗漏'],logistics:['整理比赛场地','补充下午比赛器材'],food:['检查午餐数量及卫生','分发午餐','安排工作人员轮流用餐','清理用餐区域']}},
    {id:'s7',time:'13:00 – 15:00',title:'下午比赛',duties:{oc:['监督比赛时间及进度'],training:['继续剩余比赛项目','处理违规及申诉事项','确认所有队伍完成比赛'],registration:['收集剩余评分表','输入比赛成绩','确认队伍完成所有项目'],logistics:['维持比赛场地运作','补充比赛器材','进行摄影记录'],food:['提供饮用水及基本福利']}},
    {id:'s8',time:'15:00 – 16:00',title:'成绩统计及颁奖准备',duties:{oc:['确认比赛项目全部完成','协调成绩公布时间'],secretary:['核对证书及参赛者姓名'],training:['处理尚未解决的申诉','安排裁判负责人确认最终成绩'],registration:['检查所有评分表','计算总分及排名','安排独立复核','提交最终获奖名单'],logistics:['准备奖杯、奖牌及证书','布置颁奖场地','确认颁奖嘉宾及领奖顺序']}},
    {id:'s9',time:'16:00 – 17:00',title:'颁奖及闭幕仪式',duties:{oc:['安排主席及指导官员致辞','宣布活动结束'],training:['安排裁判给予整体比赛评语'],registration:['安排参赛者集合','协助获奖队伍准备领奖'],logistics:['执行颁奖流程','宣布获奖名单','安排嘉宾颁奖','进行摄影及全体合照']}},
    {id:'s10',time:'17:00 – 17:30',title:'场地清理及解散',duties:{oc:['确认人员安全离场','进行简短赛后检讨'],secretary:['收集活动文件及记录'],treasurer:['收集当天开销及收据'],training:['收集裁判反馈','确认比赛资料完整'],registration:['保存评分表及最终成绩','整理出席记录'],logistics:['清理所有场地','清点并归还器材','恢复场地原状'],food:['处理剩余食物','清理用餐区域','确认供应商费用']}}
  ];
  slots.forEach(slot=>Object.entries(slot.duties).forEach(([dept,list])=>list.forEach(name=>tasks.push(task(name,dept,'competition-day','Day Operation','High','', '',slot.id)))));
  const committee=[
    {dept:'advisory',person:'未安排',scope:'指导 OC、审核计划、监督筹备进度并协助处理重大问题。'},
    {dept:'oc',person:'未安排',scope:'领导整个活动、分配职责、协调部门并监督比赛当天流程。'},
    {dept:'voc',person:'未安排',scope:'跟进部门进度、协调资源，并在必要时接替 OC。'},
    {dept:'secretary',person:'未安排',scope:'负责 Proposal、信函、会议记录、名单、文件及活动报告。'},
    {dept:'treasurer',person:'未安排',scope:'负责预算、采购审核、收支记录、收据及财务报告。'},
    {dept:'training',person:'未安排',scope:'负责队伍训练、比赛规则、题目、裁判、模拟伤患及比赛执行。'},
    {dept:'registration',person:'未安排',scope:'负责报名、签到、队伍流动、评分表、成绩统计及排名。'},
    {dept:'logistics',person:'未安排',scope:'负责场地、器材、动线、仪式、摄影及赛后恢复。'},
    {dept:'food',person:'未安排',scope:'负责人数、餐食、饮水、饮食需求、供应商及用餐区域。'}
  ];
  window.APP_DATA={departments,phases,tasks,slots,committee,training:{teams:[{id:'team-1',name:'Team Alpha',leader:'未安排',members:'5',category:'First Aid'}],trainers:[{id:'trainer-1',name:'未安排',specialty:'First Aid Practical',availability:'待确认'}],venues:[{id:'venue-1',name:'Division Hall',capacity:'30',backup:'否'}],sessions:[]},equipment:[{id:'eq-1',name:'First Aid Kit',type:'Competition',required:4,available:2,borrowed:0,department:'logistics',pic:'未安排',status:'To source',returnStatus:'Not applicable',remarks:''},{id:'eq-2',name:'AED Trainer',type:'Training',required:2,available:2,borrowed:0,department:'training',pic:'未安排',status:'Ready',returnStatus:'Pending',remarks:''}],food:[{id:'food-1',date:'',meal:'Lunch',participants:40,committee:15,judges:8,trainers:5,casualties:6,guests:4,cost:12,supplier:'待确认',delivery:'11:30',dietary:'Halal / Vegetarian',payment:'Pending'}]};
})();
