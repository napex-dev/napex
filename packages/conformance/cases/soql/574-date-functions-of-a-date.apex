// Every date function of a Date field over dates that tell the week numberings apart, and of a null value.
Savepoint sp = Database.setSavepoint();
insert new List<Sb_Hist__c>{
    new Sb_Hist__c(Name = 'Sb_dd 00', Date__c = Date.valueOf('2000-12-31')),
    new Sb_Hist__c(Name = 'Sb_dd 01', Date__c = Date.valueOf('1969-07-20')),
    new Sb_Hist__c(Name = 'Sb_dd 02', Date__c = Date.valueOf('2021-01-01')),
    new Sb_Hist__c(Name = 'Sb_dd 03', Date__c = Date.valueOf('2023-01-01')),
    new Sb_Hist__c(Name = 'Sb_dd 04', Date__c = Date.valueOf('2023-12-31')),
    new Sb_Hist__c(Name = 'Sb_dd 05', Date__c = Date.valueOf('2024-01-01')),
    new Sb_Hist__c(Name = 'Sb_dd 06', Date__c = Date.valueOf('2024-01-06')),
    new Sb_Hist__c(Name = 'Sb_dd 07', Date__c = Date.valueOf('2024-01-07')),
    new Sb_Hist__c(Name = 'Sb_dd 08', Date__c = Date.valueOf('2024-01-08')),
    new Sb_Hist__c(Name = 'Sb_dd 09', Date__c = Date.valueOf('2024-01-14')),
    new Sb_Hist__c(Name = 'Sb_dd 10', Date__c = Date.valueOf('2024-01-15')),
    new Sb_Hist__c(Name = 'Sb_dd 11', Date__c = Date.valueOf('2024-01-29')),
    new Sb_Hist__c(Name = 'Sb_dd 12', Date__c = Date.valueOf('2024-02-28')),
    new Sb_Hist__c(Name = 'Sb_dd 13', Date__c = Date.valueOf('2024-02-29')),
    new Sb_Hist__c(Name = 'Sb_dd 14', Date__c = Date.valueOf('2024-03-01')),
    new Sb_Hist__c(Name = 'Sb_dd 15', Date__c = Date.valueOf('2024-03-31')),
    new Sb_Hist__c(Name = 'Sb_dd 16', Date__c = Date.valueOf('2024-04-01')),
    new Sb_Hist__c(Name = 'Sb_dd 17', Date__c = Date.valueOf('2024-06-30')),
    new Sb_Hist__c(Name = 'Sb_dd 18', Date__c = Date.valueOf('2024-07-01')),
    new Sb_Hist__c(Name = 'Sb_dd 19', Date__c = Date.valueOf('2024-09-30')),
    new Sb_Hist__c(Name = 'Sb_dd 20', Date__c = Date.valueOf('2024-10-01')),
    new Sb_Hist__c(Name = 'Sb_dd 21', Date__c = Date.valueOf('2024-12-30')),
    new Sb_Hist__c(Name = 'Sb_dd 22', Date__c = Date.valueOf('2024-12-31')),
    new Sb_Hist__c(Name = 'Sb_dd 23', Date__c = Date.valueOf('2025-12-31')),
    new Sb_Hist__c(Name = 'Sb_dd null')
};
System.debug('name date cm cq cy dm dw dy fm fq fy wm wy');
try {
    for (AggregateResult r : [SELECT Name n, Date__c d, CALENDAR_MONTH(Date__c) cm, CALENDAR_QUARTER(Date__c) cq, CALENDAR_YEAR(Date__c) cy, DAY_IN_MONTH(Date__c) dm, DAY_IN_WEEK(Date__c) dw, DAY_IN_YEAR(Date__c) dy, FISCAL_MONTH(Date__c) fm, FISCAL_QUARTER(Date__c) fq, FISCAL_YEAR(Date__c) fy, WEEK_IN_MONTH(Date__c) wm, WEEK_IN_YEAR(Date__c) wy FROM Sb_Hist__c WHERE Name LIKE 'Sb_dd%' GROUP BY Name, Date__c, CALENDAR_MONTH(Date__c), CALENDAR_QUARTER(Date__c), CALENDAR_YEAR(Date__c), DAY_IN_MONTH(Date__c), DAY_IN_WEEK(Date__c), DAY_IN_YEAR(Date__c), FISCAL_MONTH(Date__c), FISCAL_QUARTER(Date__c), FISCAL_YEAR(Date__c), WEEK_IN_MONTH(Date__c), WEEK_IN_YEAR(Date__c) ORDER BY Name]) {
        System.debug(r.get('n') + ' ' + r.get('d') + ' ' + r.get('cm') + ' ' + r.get('cq') + ' ' + r.get('cy') + ' ' + r.get('dm') + ' ' + r.get('dw') + ' ' + r.get('dy') + ' ' + r.get('fm') + ' ' + r.get('fq') + ' ' + r.get('fy') + ' ' + r.get('wm') + ' ' + r.get('wy'));
    }
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
try {
    AggregateResult t = [SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c WHERE Name = 'Sb_dd 05' GROUP BY CALENDAR_MONTH(Date__c)];
    System.debug('integer ' + (t.get('m') instanceof Integer) + ' ' + (t.get('m') instanceof Decimal));
} catch (Exception e) { System.debug(e.getTypeName() + ': ' + e.getMessage()); }
Database.rollback(sp);
