Map<String, btcdev__QueueableJobSetting__mdt> m = btcdev__QueueableJobSetting__mdt.getAll();
System.debug(m.size());
System.debug(m.keySet());
for (String k : m.keySet()) {
    btcdev__QueueableJobSetting__mdt s = m.get(k);
    System.debug(k + ' dn=' + s.DeveloperName + ' ns=' + s.NamespacePrefix + ' q=' + s.QualifiedApiName);
}
System.debug(m.containsKey('All'));
System.debug(m.containsKey('btcdev__All'));
System.debug(m.containsKey('Sb_Sub'));
System.debug(m.containsKey('btcdev__Sb_Sub'));
