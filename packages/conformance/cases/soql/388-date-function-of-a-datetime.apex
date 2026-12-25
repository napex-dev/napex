// CALENDAR_YEAR and FISCAL_YEAR of a Datetime whose year in GMT differs from its year in the user's time zone.
System.debug(UserInfo.getTimeZone().getID());
insert new Sb_Hist__c(Name = 'Sb_cy', When__c = DateTime.newInstanceGmt(2031, 1, 1, 3, 0, 0));
AggregateResult a = [SELECT CALENDAR_YEAR(When__c) c, FISCAL_YEAR(When__c) f FROM Sb_Hist__c WHERE Name = 'Sb_cy' GROUP BY CALENDAR_YEAR(When__c), FISCAL_YEAR(When__c)];
System.debug(a.get('c') + ' ' + a.get('f'));
System.debug('2030 ' + [SELECT COUNT() FROM Sb_Hist__c WHERE Name = 'Sb_cy' AND CALENDAR_YEAR(When__c) = 2030]);
System.debug('2031 ' + [SELECT COUNT() FROM Sb_Hist__c WHERE Name = 'Sb_cy' AND CALENDAR_YEAR(When__c) = 2031]);
System.debug('fiscal 2031 ' + [SELECT COUNT() FROM Sb_Hist__c WHERE Name = 'Sb_cy' AND FISCAL_YEAR(When__c) = 2031]);
