Map<String, Sb_Setting__mdt> m = Sb_Setting__mdt.getAll();
System.debug(m.size());
System.debug(m.keySet());
for (String k : m.keySet()) {
    System.debug(k + '=' + m.get(k).DeveloperName);
}
System.debug(m.containsKey('Alpha'));
System.debug(m.containsKey('alpha'));
System.debug(m.get('alpha') == null);
System.debug(m.values().size());
