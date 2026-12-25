// A colon inside a string or a datetime literal of an inline SOSL filter is not a bind variable.
List<List<SObject>> r = [FIND 'abc' IN ALL FIELDS RETURNING Account(Id WHERE Name = 'a:b')];
System.debug(r.size() + ' ' + r[0].size());
r = [FIND 'abc' IN ALL FIELDS RETURNING Account(Id WHERE CreatedDate > 2020-01-01T00:00:00Z)];
System.debug(r.size() + ' ' + r[0].size());
String name = 'x:y';
Integer most = 1;
r = [FIND 'abc' IN ALL FIELDS RETURNING Account(Id WHERE Name = 'c:d' OR Name = :name LIMIT :most)];
System.debug(r.size() + ' ' + r[0].size());
