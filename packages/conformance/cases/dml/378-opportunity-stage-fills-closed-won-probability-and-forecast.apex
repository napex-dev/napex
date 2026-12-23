// An Opportunity's IsClosed, IsWon, Probability, ForecastCategory and ForecastCategoryName follow its StageName (the OpportunityStage row), on insert and on an
// update that changes the stage; a stage the list does not hold, an inactive one, and one that differs in case.
List<Opportunity> opps = new List<Opportunity>();
for (String stage : new List<String>{ 'Prospecting', 'Needs Analysis', 'Negotiation/Review', 'Closed Won', 'Closed Lost', 'Open', 'closed won', 'Not A Stage' }) {
    opps.add(new Opportunity(Name = 'Sb_Stg ' + opps.size(), StageName = stage, CloseDate = Date.newInstance(2026, 1, 2)));
}
for (Database.SaveResult r : Database.insert(opps, false)) Dml_OppStage.result('insert', r);
for (Opportunity o : opps) {
    System.debug('memory ' + Dml_OppStage.of(o));
    if (o.Id != null) Dml_OppStage.show('stored', o.Id);
}
Opportunity move = opps[0];
for (String stage : new List<String>{ 'Closed Won', 'Closed Lost', 'Closed Won', 'Needs Analysis', 'Closed Lost', 'Prospecting', 'CLOSED WON', 'Prospecting', 'Open', 'Not A Stage', 'Prospecting', 'Another Unknown' }) {
    Dml_OppStage.result('to ' + stage, Database.update(new Opportunity(Id = move.Id, StageName = stage), false));
    Dml_OppStage.show('stored', move.Id);
}
Opportunity queried = [SELECT StageName, IsClosed, IsWon, Probability, ForecastCategory, ForecastCategoryName FROM Opportunity WHERE Id = :opps[1].Id];
queried.StageName = 'Closed Won';
update queried;
System.debug('memory after update ' + Dml_OppStage.of(queried));
Dml_OppStage.show('stored', queried.Id);
