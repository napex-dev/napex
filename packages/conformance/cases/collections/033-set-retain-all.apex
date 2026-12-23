Set<String> a = new Set<String>{ 'x', 'y', 'z' };
System.debug(a.retainAll(new Set<String>{ 'y', 'z', 'w' }));
System.debug(a);
System.debug(a.retainAll(new Set<String>{ 'y', 'z' }));
System.debug(a.retainAll(new List<String>{ 'z' }));
System.debug(a);
System.debug(a.retainAll(new Set<String>()));
System.debug(a);
Set<String> b = new Set<String>{ 'q' };
System.debug(b.retainAll(new Set<String>{ 'q' }));
System.debug(new Set<String>().retainAll(new Set<String>{ 'q' }));
Set<String> nothing = null;
try {
    b.retainAll(nothing);
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
