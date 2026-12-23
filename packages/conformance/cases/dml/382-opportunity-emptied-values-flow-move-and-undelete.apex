// A Probability and ForecastCategoryName that are not the stage's own, emptied by the caller or by a before trigger; what a before trigger sees after a
// before-save flow moved the stage; the Most Likely forecast category; delete and undelete.
Date day = Date.newInstance(2026, 1, 2);
Opportunity a = new Opportunity(Name = 'Sb_Stg trg own', StageName = 'Prospecting', CloseDate = day, Probability = 42, ForecastCategoryName = 'Commit');
insert a;
System.debug('-- caller empties');
update new Opportunity(Id = a.Id, Probability = null, ForecastCategoryName = null);
Dml_OppStage.show('stored', a.Id);
System.debug('-- trigger empties without a stage change');
update new Opportunity(Id = a.Id, Description = 'noprob noname');
Dml_OppStage.show('stored', a.Id);
System.debug('-- caller sets, trigger empties');
update new Opportunity(Id = a.Id, Probability = 7, ForecastCategoryName = 'Best Case', Description = 'noprob noname');
Dml_OppStage.show('stored', a.Id);
System.debug('-- caller sets on a stage change, trigger empties');
update new Opportunity(Id = a.Id, StageName = 'Needs Analysis', Probability = 8, ForecastCategoryName = 'Commit', Description = 'noprob noname');
Dml_OppStage.show('stored', a.Id);
System.debug('-- insert with own values, trigger empties');
Opportunity b = new Opportunity(Name = 'Sb_Stg trg ins', StageName = 'Prospecting', CloseDate = day, Probability = 42, ForecastCategoryName = 'Commit', Description = 'noprob noname');
insert b;
Dml_OppStage.show('stored', b.Id);

System.debug('-- trigger changes the stage and empties');
update new Opportunity(Id = b.Id, Description = 'stage noprob noname');
Dml_OppStage.show('stored', b.Id);
System.debug('-- trigger changes the stage and sets the values it was given');
Opportunity r = new Opportunity(Name = 'Sb_Stg trg again', StageName = 'Prospecting', CloseDate = day, Probability = 42, ForecastCategoryName = 'Commit', Description = 'stage reassign');
insert r;
Dml_OppStage.show('stored', r.Id);

System.debug('-- flow moves, then the trigger');
Opportunity f = new Opportunity(Name = 'Sb_Stg flow trg', StageName = 'Prospecting', CloseDate = day, NextStep = 'move', Probability = 60);
insert f;
Dml_OppStage.show('stored', f.Id);

Opportunity m = new Opportunity(Name = 'Sb_Stg likely', StageName = 'Prospecting', CloseDate = day);
insert m;
Dml_OppStage.result('most likely', Database.update(new Opportunity(Id = m.Id, ForecastCategoryName = 'Most Likely'), false));
Dml_OppStage.show('stored', m.Id);
Dml_OppStage.result('name in another case', Database.update(new Opportunity(Id = m.Id, ForecastCategoryName = 'best case'), false));
Dml_OppStage.show('stored', m.Id);

delete a;
undelete a;
Dml_OppStage.show('undeleted', a.Id);
