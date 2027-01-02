// What each invalid or unusual form of a date function does in a dynamic query, one a method: some raise what no catch sees.
@IsTest
private class Tst_DateFunctionForms {
    static void ask(String soql) {
        try {
            Database.query(soql);
        } catch (Exception e) {
            Assert.fail('caught ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    @IsTest
    static void calendarMonthOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c)');
    }

    @IsTest
    static void calendarMonthOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Amount__c)');
    }

    @IsTest
    static void calendarQuarterOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_QUARTER(Date__c)');
    }

    @IsTest
    static void calendarQuarterOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_QUARTER(Amount__c)');
    }

    @IsTest
    static void calendarYearOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_YEAR(Date__c)');
    }

    @IsTest
    static void calendarYearOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_YEAR(Amount__c)');
    }

    @IsTest
    static void dayInMonthOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_IN_MONTH(Date__c)');
    }

    @IsTest
    static void dayInMonthOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_IN_MONTH(Amount__c)');
    }

    @IsTest
    static void dayInWeekOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_IN_WEEK(Date__c)');
    }

    @IsTest
    static void dayInWeekOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_IN_WEEK(Amount__c)');
    }

    @IsTest
    static void dayInYearOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_IN_YEAR(Date__c)');
    }

    @IsTest
    static void dayInYearOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_IN_YEAR(Amount__c)');
    }

    @IsTest
    static void dayOnlyOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_ONLY(Date__c)');
    }

    @IsTest
    static void dayOnlyOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY DAY_ONLY(Amount__c)');
    }

    @IsTest
    static void fiscalMonthOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY FISCAL_MONTH(Date__c)');
    }

    @IsTest
    static void fiscalMonthOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY FISCAL_MONTH(Amount__c)');
    }

    @IsTest
    static void fiscalQuarterOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY FISCAL_QUARTER(Date__c)');
    }

    @IsTest
    static void fiscalQuarterOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY FISCAL_QUARTER(Amount__c)');
    }

    @IsTest
    static void fiscalYearOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY FISCAL_YEAR(Date__c)');
    }

    @IsTest
    static void fiscalYearOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY FISCAL_YEAR(Amount__c)');
    }

    @IsTest
    static void hourInDayOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY HOUR_IN_DAY(Date__c)');
    }

    @IsTest
    static void hourInDayOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY HOUR_IN_DAY(Amount__c)');
    }

    @IsTest
    static void weekInMonthOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY WEEK_IN_MONTH(Date__c)');
    }

    @IsTest
    static void weekInMonthOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY WEEK_IN_MONTH(Amount__c)');
    }

    @IsTest
    static void weekInYearOfDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY WEEK_IN_YEAR(Date__c)');
    }

    @IsTest
    static void weekInYearOfNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY WEEK_IN_YEAR(Amount__c)');
    }

    @IsTest
    static void numberSelected() {
        ask('SELECT CALENDAR_MONTH(Amount__c) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Amount__c)');
    }

    @IsTest
    static void numberInWhere() {
        ask('SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Amount__c) = 1');
    }

    @IsTest
    static void stringInWhere() {
        ask('SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Name) = 1');
    }

    @IsTest
    static void idInWhere() {
        ask('SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Id) = 1');
    }

    @IsTest
    static void hourOfDateInWhere() {
        ask('SELECT Id FROM Sb_Hist__c WHERE HOUR_IN_DAY(Date__c) = 1');
    }

    @IsTest
    static void dayOnlyOfDateInWhere() {
        ask('SELECT Id FROM Sb_Hist__c WHERE DAY_ONLY(Date__c) = TODAY');
    }

    @IsTest
    static void convertedDate() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(convertTimezone(Date__c))');
    }

    @IsTest
    static void convertedDateInWhere() {
        ask('SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(convertTimezone(Date__c)) = 1');
    }

    @IsTest
    static void convertedNumber() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(convertTimezone(Amount__c))');
    }

    @IsTest
    static void unknownField() {
        ask('SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(Nope__c) = 1');
    }

    @IsTest
    static void bareConvertSelected() {
        ask('SELECT convertTimezone(When__c) FROM Sb_Hist__c');
    }

    @IsTest
    static void bareConvertInWhere() {
        ask('SELECT Id FROM Sb_Hist__c WHERE convertTimezone(When__c) = null');
    }

    @IsTest
    static void nestedFunctions() {
        ask('SELECT Id FROM Sb_Hist__c WHERE CALENDAR_MONTH(DAY_ONLY(When__c)) = 1');
    }

    @IsTest
    static void convertOutside() {
        ask('SELECT Id FROM Sb_Hist__c WHERE convertTimezone(CALENDAR_MONTH(When__c)) = 1');
    }

    @IsTest
    static void maxOfFunction() {
        ask('SELECT MAX(CALENDAR_MONTH(Date__c)) FROM Sb_Hist__c');
    }

    @IsTest
    static void countDistinctOfFunction() {
        ask('SELECT COUNT_DISTINCT(CALENDAR_MONTH(Date__c)) FROM Sb_Hist__c');
    }

    @IsTest
    static void formatOfFunction() {
        ask('SELECT FORMAT(CALENDAR_MONTH(Date__c)) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c)');
    }

    @IsTest
    static void aliasInWhere() {
        ask('SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c WHERE m = 1 GROUP BY CALENDAR_MONTH(Date__c)');
    }

    @IsTest
    static void aliasInGroupBy() {
        ask('SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c GROUP BY m');
    }

    @IsTest
    static void aliasInOrderBy() {
        ask('SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c) ORDER BY m');
    }

    @IsTest
    static void aliasInHaving() {
        ask('SELECT CALENDAR_MONTH(Date__c) m FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c) HAVING m = 1');
    }

    @IsTest
    static void selectConvertedGroupedPlain() {
        ask('SELECT CALENDAR_MONTH(convertTimezone(When__c)) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(When__c)');
    }

    @IsTest
    static void selectPlainGroupedConverted() {
        ask('SELECT CALENDAR_MONTH(When__c) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(convertTimezone(When__c))');
    }

    @IsTest
    static void havingFieldGrouped() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY Date__c HAVING CALENDAR_MONTH(Date__c) = 1');
    }

    @IsTest
    static void havingConvertedNotGrouped() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(When__c) HAVING CALENDAR_MONTH(convertTimezone(When__c)) = 1');
    }

    @IsTest
    static void orderConvertedNotGrouped() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(When__c) ORDER BY CALENDAR_MONTH(convertTimezone(When__c))');
    }

    @IsTest
    static void groupTwice() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c), CALENDAR_MONTH(Date__c)');
    }

    @IsTest
    static void havingDateLiteral() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c) HAVING CALENDAR_MONTH(Date__c) = THIS_MONTH');
    }

    @IsTest
    static void havingString() {
        ask('SELECT COUNT(Id) FROM Sb_Hist__c GROUP BY CALENDAR_MONTH(Date__c) HAVING CALENDAR_MONTH(Date__c) = \'3\'');
    }

    @IsTest
    static void groupedByDatetimeField() {
        ask('SELECT CALENDAR_MONTH(When__c) FROM Sb_Hist__c GROUP BY When__c');
    }

    @IsTest
    static void dayOnlyGroupedByDatetimeField() {
        ask('SELECT DAY_ONLY(When__c) FROM Sb_Hist__c GROUP BY When__c');
    }

    @IsTest
    static void subquerySelected() {
        ask('SELECT Id, (SELECT CALENDAR_MONTH(CloseDate) FROM Opportunities) FROM Account');
    }

    @IsTest
    static void subqueryWhereAndOrder() {
        ask('SELECT Id, (SELECT Id FROM Opportunities WHERE CALENDAR_MONTH(CloseDate) = 1 ORDER BY CALENDAR_MONTH(CloseDate)) FROM Account');
    }

    @IsTest
    static void subqueryWhere() {
        ask('SELECT Id, (SELECT Id FROM Opportunities WHERE CALENDAR_MONTH(CloseDate) = 1) FROM Account');
    }

    @IsTest
    static void semiJoin() {
        ask('SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Opportunity WHERE CALENDAR_MONTH(CloseDate) = 1)');
    }

    @IsTest
    static void parentInWhere() {
        ask('SELECT Id FROM Opportunity WHERE CALENDAR_MONTH(Account.CreatedDate) = 1');
    }

    @IsTest
    static void orderUngrouped() {
        ask('SELECT Id FROM Sb_Hist__c ORDER BY CALENDAR_MONTH(Date__c)');
    }
}
