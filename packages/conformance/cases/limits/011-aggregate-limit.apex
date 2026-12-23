System.debug('limitAggregateQueries=' + Limits.getLimitAggregateQueries());
Integer n = Database.countQuery('SELECT COUNT() FROM Account');
System.debug('limitAfterCount=' + Limits.getLimitAggregateQueries());
List<AggregateResult> rs = [SELECT Name n, COUNT(Id) c FROM Account GROUP BY Name];
System.debug('limitAfterAggregate=' + Limits.getLimitAggregateQueries());
