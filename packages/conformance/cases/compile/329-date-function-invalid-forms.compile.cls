public class Sb_DfNumberField { public void m() { List<AggregateResult> r = [SELECT COUNT(Id) n FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Amount__c)]; } }
// next class
public class Sb_DfHourOfDate { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE HOUR_IN_DAY(Date__c) = 1]; } }
// next class
public class Sb_DfDayOnlyOfDate { public void m() { List<AggregateResult> r = [SELECT DAY_ONLY(Date__c) d FROM Sb_Hist__c GROUP BY DAY_ONLY(Date__c)]; } }
// next class
public class Sb_DfStringInOrder { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c ORDER BY DAY_IN_WEEK(Name)]; } }
// next class
public class Sb_DfConvertDate { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(convertTimezone(Date__c)) = 1]; } }
// next class
public class Sb_DfSelectUngrouped { public void m() { List<Sb_Hist__c> r = [SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c]; } }
// next class
public class Sb_DfSelectUngroupedBare { public void m() { List<Sb_Hist__c> r = [SELECT Name, CALENDAR_MONTH(Date__c) FROM Sb_Hist__c]; } }
// next class
public class Sb_DfSelectWithCount { public void m() { List<AggregateResult> r = [SELECT CALENDAR_MONTH(Date__c), COUNT(Id) FROM Sb_Hist__c]; } }
// next class
public class Sb_DfSelectByField { public void m() { List<AggregateResult> r = [SELECT CALENDAR_MONTH(When__c) FROM Sb_Hist__c GROUP BY When__c]; } }
// next class
public class Sb_DfSelectByDateField { public void m() { List<AggregateResult> r = [SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c GROUP BY Date__c]; } }
// next class
public class Sb_DfSelectOtherFunction { public void m() { List<AggregateResult> r = [SELECT CALENDAR_MONTH(Date__c) FROM Sb_Hist__c GROUP BY CALENDAR_YEAR(Date__c)]; } }
// next class
public class Sb_DfOrderUngroupedFunction { public void m() { List<AggregateResult> r = [SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_YEAR(Date__c) ORDER BY CALENDAR_MONTH(Date__c)]; } }
// next class
public class Sb_DfHavingUngrouped { public void m() { List<AggregateResult> r = [SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_YEAR(Date__c) HAVING CALENDAR_MONTH(Date__c) = 1]; } }
// next class
public class Sb_DfStringValue { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = '3']; } }
// next class
public class Sb_DfDecimalValue { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = 3.5]; } }
// next class
public class Sb_DfDateLiteralValue { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = THIS_MONTH]; } }
// next class
public class Sb_DfDayOnlyDatetimeValue { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE DAY_ONLY(When__c) = 2031-03-15T03:00:00Z]; } }
// next class
public class Sb_DfDayOnlyIntegerValue { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE DAY_ONLY(When__c) = 2031]; } }
// next class
public class Sb_DfStringBind { public void m(String v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = :v]; } }
// next class
public class Sb_DfDateBind { public void m(Date v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = :v]; } }
// next class
public class Sb_DfDecimalBind { public void m(Decimal v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = :v]; } }
// next class
public class Sb_DfLongBind { public void m(Long v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = :v]; } }
// next class
public class Sb_DfObjectBind { public void m(Object v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = :v]; } }
// next class
public class Sb_DfDatetimeBindForDayOnly { public void m(Datetime v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE DAY_ONLY(When__c) = :v]; } }
// next class
public class Sb_DfIntegerBindForDayOnly { public void m(Integer v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE DAY_ONLY(When__c) = :v]; } }
// next class
public class Sb_DfStringsBind { public void m(List<String> v) { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) IN :v]; } }
// next class
public class Sb_DfLike { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) LIKE '3']; } }
// next class
public class Sb_DfBareConvert { public void m() { List<Sb_Hist__c> r = [SELECT convertTimezone(When__c) FROM Sb_Hist__c]; } }
// next class
public class Sb_DfNested { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(DAY_ONLY(When__c)) = 1]; } }
// next class
public class Sb_DfAggregateOf { public void m() { List<AggregateResult> r = [SELECT MAX(CALENDAR_MONTH(Date__c)) FROM Sb_Hist__c]; } }
// next class
public class Sb_DfAliasInGroup { public void m() { List<AggregateResult> r = [SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c GROUP BY m]; } }
// next class
public class Sb_DfInListOfStrings { public void m() { List<Sb_Hist__c> r = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) IN ('3')]; } }
// next class
public class Sb_DfValid {
    public void m(Integer i, Date d, List<Integer> li) {
        List<Sb_Hist__c> a = [SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Date__c) = :i OR CALENDAR_MONTH(Date__c) IN :li OR DAY_ONLY(When__c) = :d OR DAY_ONLY(When__c) = TODAY ORDER BY HOUR_IN_DAY(convertTimezone(When__c))];
        List<AggregateResult> b = [SELECT CALENDAR_MONTH(Date__c), DAY_ONLY(convertTimezone(When__c)) x, WEEK_IN_YEAR(CreatedDate) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c), DAY_ONLY(convertTimezone(When__c)), WEEK_IN_YEAR(CreatedDate)];
    }
}
