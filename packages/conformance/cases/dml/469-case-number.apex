// Case.CaseNumber, a standard object's auto number: its shape, its step, and that it cannot be read before the query.
Case first = new Case();
Case second = new Case();
insert new List<Case>{ first, second };
System.debug('in memory ' + first.CaseNumber);
List<Case> rows = [SELECT CaseNumber FROM Case WHERE Id IN (:first.Id, :second.Id) ORDER BY CaseNumber];
System.debug('length ' + rows[0].CaseNumber.length() + ' digits ' + rows[0].CaseNumber.isNumeric());
System.debug('zero filled ' + rows[0].CaseNumber.startsWith('0000'));
System.debug('step ' + (Integer.valueOf(rows[1].CaseNumber) - Integer.valueOf(rows[0].CaseNumber)));
System.debug('found by number ' + [SELECT COUNT() FROM Case WHERE CaseNumber = :rows[0].CaseNumber]);
