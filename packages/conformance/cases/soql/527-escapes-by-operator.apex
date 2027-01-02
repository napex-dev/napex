// The same for =, after LIKE's set is known, and for the other places a string stands in a query (#346).
String outcome(String query) {
    try {
        Database.query(query);
        return 'ok';
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}
String equals = '';
for (String ch : '_ % \\ \' " n r t b f N R T B F q x 0 . * ? - /'.split(' ')) {
    if (outcome('SELECT Id FROM Account WHERE Name = \'a\\' + ch + 'b\'') == 'ok') equals += ch + ' ';
}
System.debug('= takes ' + equals);
System.debug('SELECT Id FROM Account WHERE Name != \'a\\%b\'' + ' => ' + outcome('SELECT Id FROM Account WHERE Name != \'a\\%b\''));
System.debug('SELECT Id FROM Account WHERE Name < \'a\\_b\'' + ' => ' + outcome('SELECT Id FROM Account WHERE Name < \'a\\_b\''));
System.debug('SELECT Id FROM Account WHERE Name IN (\'a\', \'a\\_b\')' + ' => ' + outcome('SELECT Id FROM Account WHERE Name IN (\'a\', \'a\\_b\')'));
System.debug('SELECT Id FROM Account WHERE Name NOT IN (\'a\\_b\')' + ' => ' + outcome('SELECT Id FROM Account WHERE Name NOT IN (\'a\\_b\')'));
System.debug('SELECT Id FROM Account WHERE (NOT Name = \'a\\_b\')' + ' => ' + outcome('SELECT Id FROM Account WHERE (NOT Name = \'a\\_b\')'));
System.debug('SELECT Id FROM Account WHERE (NOT Name LIKE \'a\\_b\')' + ' => ' + outcome('SELECT Id FROM Account WHERE (NOT Name LIKE \'a\\_b\')'));
System.debug('SELECT Id FROM Account WHERE Name LIKE \'a\\_b\' AND Site = \'a\\_b\'' + ' => ' + outcome('SELECT Id FROM Account WHERE Name LIKE \'a\\_b\' AND Site = \'a\\_b\''));
System.debug('SELECT Id FROM Account WHERE Site = \'a\\_b\' AND Name LIKE \'a\\_b\'' + ' => ' + outcome('SELECT Id FROM Account WHERE Site = \'a\\_b\' AND Name LIKE \'a\\_b\''));
System.debug('SELECT Id FROM Account WHERE toLabel(Industry) LIKE \'a\\_b\'' + ' => ' + outcome('SELECT Id FROM Account WHERE toLabel(Industry) LIKE \'a\\_b\''));
System.debug('SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE LastName LIKE \'a\\_b\')' + ' => ' + outcome('SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE LastName LIKE \'a\\_b\')'));
System.debug('SELECT Id FROM Account WHERE Name LIKE \'a\\u00\'' + ' => ' + outcome('SELECT Id FROM Account WHERE Name LIKE \'a\\u00\''));
System.debug('SELECT Id FROM Account WHERE Name LIKE \'a\\uZZZZ\'' + ' => ' + outcome('SELECT Id FROM Account WHERE Name LIKE \'a\\uZZZZ\''));
System.debug('SELECT Id FROM Account WHERE Name = \'a\\u005Fb\'' + ' => ' + outcome('SELECT Id FROM Account WHERE Name = \'a\\u005Fb\''));
System.debug('SELECT Name FROM Account GROUP BY Name HAVING Name LIKE \'a\\_b\'' + ' => ' + outcome('SELECT Name FROM Account GROUP BY Name HAVING Name LIKE \'a\\_b\''));
System.debug('SELECT Name FROM Account GROUP BY Name HAVING Name = \'a\\_b\'' + ' => ' + outcome('SELECT Name FROM Account GROUP BY Name HAVING Name = \'a\\_b\''));
