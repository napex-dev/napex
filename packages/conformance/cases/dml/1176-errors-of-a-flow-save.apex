// errors of a flow save: say what the case shows, then show each value with System.debug, one per line.
Dml_Errors.gated = true;
for (String shape : new List<String>{ 'fields', 'mixed', 'records' }) {
    System.debug(shape + ' handled');
    Flow.Interview.Sb_E418_Handled run = new Flow.Interview.Sb_E418_Handled(new Map<String, Object>{ 'Name' => 'E418 before insert ' + shape });
    run.start();
    System.debug(run.getVariableValue('Fault'));
    System.debug(shape + ' unhandled');
    Database.SaveResult result = Database.insert(new Sb_Untabbed__c(Name = 'E418 before insert ' + shape), false);
    System.debug(result.isSuccess());
    for (Database.Error e : result.getErrors()) System.debug(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
}
