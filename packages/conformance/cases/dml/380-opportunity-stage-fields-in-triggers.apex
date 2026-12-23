// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the fields of an Opportunity that follow StageName.
// What an Opportunity's triggers see of the fields that follow StageName, and what a before trigger's own change of the stage, Probability or
// ForecastCategoryName gives (classes/Dml_OppStageTrg). The record in memory after each DML statement.
Date day = Date.newInstance(2026, 1, 2);
System.debug('-- plain insert');
Opportunity a = new Opportunity(Name = 'Sb_Stg trg a', StageName = 'Needs Analysis', CloseDate = day);
insert a;
System.debug('memory ' + Dml_OppStage.of(a));
System.debug('-- stage change');
a.StageName = 'Closed Won';
update a;
System.debug('memory ' + Dml_OppStage.of(a));
Dml_OppStage.show('stored', a.Id);
System.debug('-- stage change with probability');
update new Opportunity(Id = a.Id, StageName = 'Prospecting', Probability = 44);
Dml_OppStage.show('stored', a.Id);

System.debug('-- trigger sets the stage on insert');
Opportunity b = new Opportunity(Name = 'Sb_Stg trg b', StageName = 'Prospecting', CloseDate = day, Description = 'stage');
insert b;
System.debug('memory ' + Dml_OppStage.of(b));
Dml_OppStage.show('stored', b.Id);
System.debug('-- trigger sets the stage on insert, the record its own probability');
Opportunity c = new Opportunity(Name = 'Sb_Stg trg c', StageName = 'Prospecting', CloseDate = day, Description = 'stage', Probability = 55);
insert c;
Dml_OppStage.show('stored', c.Id);
System.debug('-- trigger sets the stage on an update that keeps it');
update new Opportunity(Id = c.Id, Description = 'stage lost');
Dml_OppStage.show('stored', c.Id);
System.debug('-- trigger sets the stage back to the stored one');
update new Opportunity(Id = c.Id, StageName = 'Prospecting', Description = 'stage lost');
Dml_OppStage.show('stored', c.Id);
System.debug('-- trigger sets probability on insert');
Opportunity d = new Opportunity(Name = 'Sb_Stg trg d', StageName = 'Needs Analysis', CloseDate = day, Description = 'prob');
insert d;
Dml_OppStage.show('stored', d.Id);
System.debug('-- trigger sets probability on a stage change');
update new Opportunity(Id = d.Id, StageName = 'Closed Won');
Dml_OppStage.show('stored', d.Id);
System.debug('-- trigger sets the forecast category name on a stage change');
update new Opportunity(Id = d.Id, StageName = 'Prospecting', Description = 'fcn');
Dml_OppStage.show('stored', d.Id);
System.debug('-- trigger sets stage and probability');
Opportunity e = new Opportunity(Name = 'Sb_Stg trg e', StageName = 'Needs Analysis', CloseDate = day, Description = 'stage prob');
insert e;
Dml_OppStage.show('stored', e.Id);
