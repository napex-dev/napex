// Rows of the object Location in slots of type Schema.Location: a list, a loop.
List<Schema.Location> rows = [SELECT Id, Name FROM Location WHERE Name = 'No such location'];
System.debug(rows.size());
for (Schema.Location l : [SELECT Id, Name FROM Location WHERE Name = 'No such location']) System.debug(l.Name);
try {
    Schema.Location one = [SELECT Id FROM Location WHERE Name = 'No such location'];
    System.debug(one);
} catch (QueryException e) {
    System.debug(e.getMessage());
}
