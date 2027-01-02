// Every date function of a Datetime field, in GMT and through convertTimezone, on both sides of midnight and of each DST change, and of a null value.
Savepoint sp = Database.setSavepoint();
insert new List<Sb_Hist__c>{
    new Sb_Hist__c(Name = 'Sb_dt 00', When__c = Datetime.valueOfGmt('1969-07-20 02:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 01', When__c = Datetime.valueOfGmt('2023-12-31 23:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 02', When__c = Datetime.valueOfGmt('2024-01-01 03:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 03', When__c = Datetime.valueOfGmt('2024-01-01 07:59:59')),
    new Sb_Hist__c(Name = 'Sb_dt 04', When__c = Datetime.valueOfGmt('2024-01-01 08:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 05', When__c = Datetime.valueOfGmt('2024-01-08 05:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 06', When__c = Datetime.valueOfGmt('2024-03-01 02:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 07', When__c = Datetime.valueOfGmt('2024-03-10 09:59:59')),
    new Sb_Hist__c(Name = 'Sb_dt 08', When__c = Datetime.valueOfGmt('2024-03-10 10:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 09', When__c = Datetime.valueOfGmt('2024-03-11 06:30:00')),
    new Sb_Hist__c(Name = 'Sb_dt 10', When__c = Datetime.valueOfGmt('2024-03-11 07:30:00')),
    new Sb_Hist__c(Name = 'Sb_dt 11', When__c = Datetime.valueOfGmt('2024-04-01 06:59:59')),
    new Sb_Hist__c(Name = 'Sb_dt 12', When__c = Datetime.valueOfGmt('2024-07-01 07:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt 13', When__c = Datetime.valueOfGmt('2024-11-03 08:30:00')),
    new Sb_Hist__c(Name = 'Sb_dt 14', When__c = Datetime.valueOfGmt('2024-11-03 09:30:00')),
    new Sb_Hist__c(Name = 'Sb_dt 15', When__c = Datetime.valueOfGmt('2024-11-04 07:30:00')),
    new Sb_Hist__c(Name = 'Sb_dt 16', When__c = Datetime.valueOfGmt('2024-12-31 23:59:59')),
    new Sb_Hist__c(Name = 'Sb_dt 17', When__c = Datetime.valueOfGmt('2025-01-01 00:00:00')),
    new Sb_Hist__c(Name = 'Sb_dt null')
};
System.debug(UserInfo.getTimeZone().getID());
System.debug('name gmt: day hour cm cq cy dm dw dy fm fq fy wm wy');
try {
    for (AggregateResult r : [SELECT Name n, DAY_ONLY(When__c) o, HOUR_IN_DAY(When__c) h, CALENDAR_MONTH(When__c) cm, CALENDAR_QUARTER(When__c) cq, CALENDAR_YEAR(When__c) cy, DAY_IN_MONTH(When__c) dm, DAY_IN_WEEK(When__c) dw, DAY_IN_YEAR(When__c) dy, FISCAL_MONTH(When__c) fm, FISCAL_QUARTER(When__c) fq, FISCAL_YEAR(When__c) fy, WEEK_IN_MONTH(When__c) wm, WEEK_IN_YEAR(When__c) wy FROM Sb_Hist__c WHERE Name LIKE 'Sb_dt%' GROUP BY Name, DAY_ONLY(When__c), HOUR_IN_DAY(When__c), CALENDAR_MONTH(When__c), CALENDAR_QUARTER(When__c), CALENDAR_YEAR(When__c), DAY_IN_MONTH(When__c), DAY_IN_WEEK(When__c), DAY_IN_YEAR(When__c), FISCAL_MONTH(When__c), FISCAL_QUARTER(When__c), FISCAL_YEAR(When__c), WEEK_IN_MONTH(When__c), WEEK_IN_YEAR(When__c) ORDER BY Name]) {
        System.debug('gmt ' + r.get('n') + ' ' + r.get('o') + ' ' + r.get('h') + ' ' + r.get('cm') + ' ' + r.get('cq') + ' ' + r.get('cy') + ' ' + r.get('dm') + ' ' + r.get('dw') + ' ' + r.get('dy') + ' ' + r.get('fm') + ' ' + r.get('fq') + ' ' + r.get('fy') + ' ' + r.get('wm') + ' ' + r.get('wy'));
    }
} catch (Exception e) { System.debug('gmt: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    for (AggregateResult r : [SELECT Name n, DAY_ONLY(convertTimezone(When__c)) o, HOUR_IN_DAY(convertTimezone(When__c)) h, CALENDAR_MONTH(convertTimezone(When__c)) cm, CALENDAR_QUARTER(convertTimezone(When__c)) cq, CALENDAR_YEAR(convertTimezone(When__c)) cy, DAY_IN_MONTH(convertTimezone(When__c)) dm, DAY_IN_WEEK(convertTimezone(When__c)) dw, DAY_IN_YEAR(convertTimezone(When__c)) dy, FISCAL_MONTH(convertTimezone(When__c)) fm, FISCAL_QUARTER(convertTimezone(When__c)) fq, FISCAL_YEAR(convertTimezone(When__c)) fy, WEEK_IN_MONTH(convertTimezone(When__c)) wm, WEEK_IN_YEAR(convertTimezone(When__c)) wy FROM Sb_Hist__c WHERE Name LIKE 'Sb_dt%' GROUP BY Name, DAY_ONLY(convertTimezone(When__c)), HOUR_IN_DAY(convertTimezone(When__c)), CALENDAR_MONTH(convertTimezone(When__c)), CALENDAR_QUARTER(convertTimezone(When__c)), CALENDAR_YEAR(convertTimezone(When__c)), DAY_IN_MONTH(convertTimezone(When__c)), DAY_IN_WEEK(convertTimezone(When__c)), DAY_IN_YEAR(convertTimezone(When__c)), FISCAL_MONTH(convertTimezone(When__c)), FISCAL_QUARTER(convertTimezone(When__c)), FISCAL_YEAR(convertTimezone(When__c)), WEEK_IN_MONTH(convertTimezone(When__c)), WEEK_IN_YEAR(convertTimezone(When__c)) ORDER BY Name]) {
        System.debug('user ' + r.get('n') + ' ' + r.get('o') + ' ' + r.get('h') + ' ' + r.get('cm') + ' ' + r.get('cq') + ' ' + r.get('cy') + ' ' + r.get('dm') + ' ' + r.get('dw') + ' ' + r.get('dy') + ' ' + r.get('fm') + ' ' + r.get('fq') + ' ' + r.get('fy') + ' ' + r.get('wm') + ' ' + r.get('wy'));
    }
} catch (Exception e) { System.debug('user: ' + e.getTypeName() + ': ' + e.getMessage()); }
try {
    AggregateResult t = [SELECT DAY_ONLY(When__c) o, HOUR_IN_DAY(When__c) h FROM Sb_Hist__c WHERE Name = 'Sb_dt 02' GROUP BY DAY_ONLY(When__c), HOUR_IN_DAY(When__c)];
    System.debug('types ' + (t.get('o') instanceof Date) + ' ' + (t.get('o') instanceof Datetime) + ' ' + (t.get('h') instanceof Integer));
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Database.rollback(sp);
