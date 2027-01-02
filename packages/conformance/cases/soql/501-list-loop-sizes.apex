// A for loop over a query with a list as its variable: the sizes of the lists for 0 to 450 rows, for each way to write the query.
List<Task> rows = new List<Task>();
for (Integer i = 0; i < 450; i++) rows.add(new Task(Subject = 'Sbp' + String.valueOf(i).leftPad(3, '0')));
insert rows;
for (Integer most : new List<Integer>{ 0, 1, 199, 200, 201, 400, 401, 450 }) {
    List<Integer> sizes = new List<Integer>();
    for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject LIMIT :most]) sizes.add(page.size());
    System.debug(most + ' brackets ' + sizes);
    sizes.clear();
    for (Task[] page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject LIMIT :most]) sizes.add(page.size());
    System.debug(most + ' array ' + sizes);
    sizes.clear();
    for (List<SObject> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject LIMIT :most]) sizes.add(page.size());
    System.debug(most + ' sobjects ' + sizes);
    sizes.clear();
    String text = 'SELECT Subject FROM Task WHERE Subject LIKE \'Sbp%\' ORDER BY Subject LIMIT :most';
    for (List<Task> page : Database.query(text)) sizes.add(page.size());
    System.debug(most + ' query ' + sizes);
    sizes.clear();
    for (List<SObject> page : Database.query(text, AccessLevel.USER_MODE)) sizes.add(page.size());
    System.debug(most + ' query sobjects ' + sizes);
}
for (List<Task> page : [SELECT Subject FROM Task WHERE Subject LIKE 'Sbp%' ORDER BY Subject]) {
    System.debug(page[0].Subject + ' to ' + page[page.size() - 1].Subject);
    System.debug((page instanceof List<Task>) + ' ' + page.getSObjectType());
}
for (List<SObject> page : Database.query('SELECT Subject FROM Task WHERE Subject LIKE \'Sbp%\' ORDER BY Subject LIMIT 3')) {
    System.debug((page instanceof List<Task>) + ' ' + page.getSObjectType());
}
delete rows;
