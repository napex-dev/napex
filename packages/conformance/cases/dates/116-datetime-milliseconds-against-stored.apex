// Where a Datetime's milliseconds are seen against a stored value that has none: equality, assertEquals, and an SObject taken through JSON.
Datetime stamp = Datetime.newInstance(1600000000123L);
Sb_NpspVal__c v = new Sb_NpspVal__c(Name = 'ms', Stamp__c = stamp);
Sb_NpspVal__c back = (Sb_NpspVal__c) JSON.deserialize(JSON.serialize(v), Sb_NpspVal__c.class);
System.debug('round trip ' + back.Stamp__c.millisecond() + ' ' + (back.Stamp__c == stamp));
System.debug('value json ' + JSON.serialize(stamp));
Datetime other = Datetime.newInstance(1600000000456L);
Datetime later = Datetime.newInstance(1600000001000L);
System.debug('memory == ' + (other == stamp) + ' equals ' + other.equals(stamp) + ' a second ' + later.equals(stamp));
Object boxed = stamp;
System.debug('boxed ' + (boxed == other) + ' contains ' + new List<Datetime>{ stamp }.contains(other) + ' set ' + new Set<Datetime>{ stamp, other }.size());
System.debug('lists ' + (new List<Datetime>{ stamp } == new List<Datetime>{ other }));
insert v;
Datetime stored = [SELECT Stamp__c FROM Sb_NpspVal__c WHERE Id = :v.Id].Stamp__c;
System.debug('== ' + (stored == stamp) + ' equals ' + stored.equals(stamp));
try {
  System.assertEquals(stamp, stored);
  System.debug('assertEquals passes');
} catch (Exception e) {
  System.debug('assertEquals ' + e.getTypeName());
}
try {
  System.Assert.areEqual(stamp, stored);
  System.debug('areEqual passes');
} catch (Exception e) {
  System.debug('areEqual ' + e.getTypeName());
}
System.assertNotEquals(stamp, stored);
