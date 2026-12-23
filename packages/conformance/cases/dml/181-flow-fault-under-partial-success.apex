List<String> out = new List<String>();
String idPat = 'Error ID: [0-9-]+ \\(-?[0-9]+\\)';
for (String mode : new String[]{ 'faultsave', 'faultact' }) {
    List<Sb_Flow__c> rows = new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 'p1', Mode__c = 'ok'), new Sb_Flow__c(Name = 'p2', Mode__c = mode), new Sb_Flow__c(Name = 'p3', Mode__c = 'ok') };
    List<Database.SaveResult> rs = Database.insert(rows, false);
    for (Integer i = 0; i < rs.size(); i++) {
        String line = mode + ' ' + rows[i].Name + ' ' + rs[i].isSuccess() + ' id ' + (rs[i].getId() != null);
        for (Database.Error er : rs[i].getErrors()) line += ' | ' + er.getStatusCode() + ' ' + er.getMessage().replaceAll(idPat, 'Error ID: X') + ' ' + er.getFields();
        out.add(line);
    }
    List<Sb_Flow__c> saved = [SELECT Name FROM Sb_Flow__c ORDER BY Name];
    String names = '';
    for (Sb_Flow__c s : saved) names += s.Name + ' ';
    out.add(mode + ' saved ' + names);
    delete saved;
}
for (String s : out) System.debug(s);
