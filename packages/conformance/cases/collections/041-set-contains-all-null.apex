Set<String> a = new Set<String>{ 'x' };
Set<String> nothing = null;
try {
    System.debug(a.containsAll(nothing));
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
List<String> nothingList = null;
try {
    System.debug(a.containsAll(nothingList));
} catch (Exception e) {
    System.debug(e.getTypeName() + ' / ' + e.getMessage());
}
