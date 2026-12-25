// IN and NOT IN a list or set that holds null, for text, number, lookup, date and Id fields.
List<Account> rows = new List<Account>{
    new Account(Name = 'Sb_in a'),
    new Account(Name = 'Sb_in b', Site = 's', NumberOfEmployees = 5, AnnualRevenue = 2)
};
insert rows;
List<String> nullText = new List<String>{ null };
List<String> mixed = new List<String>{ null, 's' };
List<String> blank = new List<String>{ '' };
Set<String> nullSet = new Set<String>{ null };
List<Integer> nullNumber = new List<Integer>{ null };
List<Id> nullId = new List<Id>{ null };
List<Id> mixedId = new List<Id>{ null, rows[0].Id };
List<Date> nullDate = new List<Date>{ null };
System.debug('text in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site IN :nullText]);
System.debug('text not in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site NOT IN :nullText]);
System.debug('text in {null,s} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site IN :mixed]);
System.debug('text not in {null,s} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site NOT IN :mixed]);
System.debug('text in {blank} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site IN :blank]);
System.debug('text not in {blank} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site NOT IN :blank]);
System.debug('text in set {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site IN :nullSet]);
System.debug('text = set {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Site = :nullSet]);
System.debug('number in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND NumberOfEmployees IN :nullNumber]);
System.debug('number not in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND NumberOfEmployees NOT IN :nullNumber]);
System.debug('lookup in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND ParentId IN :nullId]);
System.debug('lookup not in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND ParentId NOT IN :nullId]);
System.debug('id in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Id IN :nullId]);
System.debug('id not in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Id NOT IN :nullId]);
System.debug('id in {null,id} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Id IN :mixedId]);
System.debug('id not in {null,id} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND Id NOT IN :mixedId]);
System.debug('date in {null} ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sb_in%' AND LastActivityDate IN :nullDate]);
for (String q : new List<String>{ 'Site IN (null)', 'Site NOT IN (null)', 'Site IN (\'s\', null)', 'ParentId IN (null)' }) {
    try {
        System.debug(q + ' ' + Database.countQuery('SELECT COUNT() FROM Account WHERE Name LIKE \'Sb_in%\' AND ' + q));
    } catch (Exception e) {
        System.debug(q + ' ' + e.getTypeName() + ': ' + e.getMessage());
    }
}
