// The type of DAY_ONLY's value, and of a date function's number, as code sees them.
Savepoint sp = Database.setSavepoint();
insert new Sb_Hist__c(Name = 'Sb_dv', Date__c = Date.newInstance(2031, 3, 15), When__c = Datetime.newInstanceGmt(2031, 3, 15, 3, 0, 0));
AggregateResult r = [SELECT DAY_ONLY(When__c) o, MAX(Date__c) x, CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c WHERE Name = 'Sb_dv' GROUP BY DAY_ONLY(When__c), CALENDAR_MONTH(Date__c)];
System.debug(r.get('o'));
System.debug(r);
System.debug(JSON.serialize(r));
Date d = (Date) r.get('o');
System.debug(d);
System.debug((r.get('o') == Date.newInstance(2031, 3, 15)) + ' ' + String.valueOf(r.get('o')));
try { Datetime t = (Datetime) r.get('o'); System.debug('datetime ' + t); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try { Integer i = (Integer) r.get('m'); Decimal n = (Decimal) r.get('m'); System.debug(i + ' ' + n); } catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Database.rollback(sp);
