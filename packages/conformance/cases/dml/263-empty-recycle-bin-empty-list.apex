// Database.emptyRecycleBin of an empty list is refused, and no catch block can take the error.
System.debug('before');
Database.emptyRecycleBin(new List<SObject>());
System.debug('after');
