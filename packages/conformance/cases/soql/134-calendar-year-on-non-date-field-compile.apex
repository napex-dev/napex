// CALENDAR_YEAR on a currency field is refused when the script compiles.
for (AggregateResult r : [SELECT CALENDAR_YEAR(Amount) yr FROM Opportunity WHERE Name LIKE 'Cyd %' GROUP BY CALENDAR_YEAR(Amount)]) {
    System.debug('not a date ' + r.get('yr'));
}
