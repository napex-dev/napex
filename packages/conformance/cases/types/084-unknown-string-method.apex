// A method name String does not have (Java's matches) is a compile error that lists the argument types.
String s = 'abc';
Boolean b = s.matches('a.*', 1, null);
