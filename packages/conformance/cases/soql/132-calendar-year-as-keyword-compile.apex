// An alias introduced with AS after a CALENDAR_YEAR(...) in SELECT: SOQL aliases take no AS, so the recording says what the org does with it.
for (AggregateResult r : [SELECT CALENDAR_YEAR(CloseDate) AS yr FROM Opportunity GROUP BY CALENDAR_YEAR(CloseDate)]) {
    System.debug(r.get('yr'));
}
