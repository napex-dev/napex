// Type equality and hashing for types with type arguments, Object arguments included.
Type a = Type.forName('List<Object>');
Type b = Type.forName('List<Object>');
Type c = Type.forName('List<String>');
Type d = Type.forName('Map<String,Object>');
System.debug(a == b);
System.debug(a.equals(b));
System.debug(a == c);
System.debug(c == Type.forName('list<string>'));
System.debug(d == Type.forName('Map<String,Object>'));
System.debug(a.hashCode() == b.hashCode());
System.debug(new List<Type>{ a, d } == new List<Type>{ b, Type.forName('Map<String,Object>') });
System.debug(new Set<Type>{ a, b, c }.size());
