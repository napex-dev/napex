public class Sb_DfNumberAlone { public void m() { List<AggregateResult> r = [SELECT COUNT(Id) n FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Amount__c)]; } }
// next class
public class Sb_DfNumberWhereAlone { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Amount__c) = 1]; } }
// next class
public class Sb_DfConvertDateAlone { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(convertTimezone(Date__c)) = 1]; } }
// next class
public class Sb_DfByFieldAlone { public void m() { List<AggregateResult> r = [SELECT CALENDAR_MONTH(When__c) FROM Sb_Hist__c GROUP BY When__c]; } }
// next class
public class Sb_DfByDateFieldAlone { public void m() { List<AggregateResult> r = [SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c GROUP BY Date__c]; } }
// next class
public class Sb_DfOrderGroupedConverted { public void m() { List<AggregateResult> r = [SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY HOUR_IN_DAY(convertTimezone(When__c)) ORDER BY HOUR_IN_DAY(convertTimezone(When__c))]; } }
// next class
public class Sb_DfDayOnlyTypes { public void m() { for (AggregateResult r : [SELECT DAY_ONLY(When__c) d FROM Sb_Hist__c GROUP BY DAY_ONLY(When__c)]) { Date d = (Date) r.get('d'); } } }
