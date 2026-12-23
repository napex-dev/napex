// The edges of the fields that follow StageName: a closed Opportunity moved to a stage the list does not hold, a stage written in another case as its triggers
// see it, a before trigger that changes the stage beside a value the caller set or that empties one, and what the before-save flow Sb_Opp_Stage sees and moves.
Date day = Date.newInstance(2026, 1, 2);
System.debug('-- closed to unknown');
Opportunity a = new Opportunity(Name = 'Sb_Stg a', StageName = 'Closed Won', CloseDate = day);
insert a;
update new Opportunity(Id = a.Id, StageName = 'Not A Stage');
Dml_OppStage.show('stored', a.Id);
Opportunity u = new Opportunity(Name = 'Sb_Stg u', StageName = 'Not A Stage', CloseDate = day, Probability = 30, ForecastCategoryName = 'Commit');
insert u;
Dml_OppStage.show('unknown with own values', u.Id);

System.debug('-- another case');
Opportunity b = new Opportunity(Name = 'Sb_Stg trg case', StageName = 'closed won', CloseDate = day);
insert b;
update new Opportunity(Id = b.Id, StageName = 'PROSPECTING');
System.debug('-- unknown in a trigger');
update new Opportunity(Id = b.Id, StageName = 'Not A Stage');

System.debug('-- own forecast category name, trigger changes the stage');
Opportunity c = new Opportunity(Name = 'Sb_Stg trg c', StageName = 'Prospecting', CloseDate = day, ForecastCategoryName = 'Commit', Description = 'stage');
insert c;
System.debug('-- own values on an update, trigger changes the stage');
update new Opportunity(Id = c.Id, StageName = 'Prospecting', Probability = 44, ForecastCategoryName = 'Best Case', Description = 'stage lost');
System.debug('-- trigger empties on insert');
Opportunity d = new Opportunity(Name = 'Sb_Stg trg d', StageName = 'Needs Analysis', CloseDate = day, Description = 'noprob noname');
insert d;
System.debug('-- trigger empties without a stage change');
update new Opportunity(Id = d.Id, Description = 'noprob noname');
System.debug('-- trigger empties on a stage change');
update new Opportunity(Id = d.Id, StageName = 'Closed Won', Description = 'noprob noname');
System.debug('-- caller empties, as the trigger sees it');
update new Opportunity(Id = d.Id, Probability = null, ForecastCategoryName = null, Description = 'x');

System.debug('-- before-save flow');
for (String next : new List<String>{ 'stay', 'move' }) {
    Opportunity f = new Opportunity(Name = 'Sb_Stg flow ' + next, StageName = 'Closed Won', CloseDate = day, NextStep = next, Probability = 60);
    insert f;
    Dml_OppStage.show('flow insert ' + next, f.Id);
    System.debug([SELECT Description FROM Opportunity WHERE Id = :f.Id].Description);
}
Opportunity g = new Opportunity(Name = 'Sb_Stg flow update', StageName = 'Prospecting', CloseDate = day);
insert g;
System.debug([SELECT Description FROM Opportunity WHERE Id = :g.Id].Description);
update new Opportunity(Id = g.Id, StageName = 'Closed Won');
Dml_OppStage.show('flow update', g.Id);
System.debug([SELECT Description FROM Opportunity WHERE Id = :g.Id].Description);
update new Opportunity(Id = g.Id, NextStep = 'move');
Dml_OppStage.show('flow moves', g.Id);
System.debug([SELECT Description FROM Opportunity WHERE Id = :g.Id].Description);
