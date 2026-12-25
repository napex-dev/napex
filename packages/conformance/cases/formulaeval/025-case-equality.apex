// CASE matches values the way = does, and refuses values of another type.
class Sb_Case {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Case c = new Sb_Case();
Account a = new Account(Name = 'Acme');
System.debug(c.eval(a, 'CASE(TIMEVALUE("10:00:00.000"), TIMEVALUE("10:00:00.000"), "match", "other")'));
System.debug(c.eval(a, 'CASE(TIMEVALUE("10:00:00.000"), TIMEVALUE("11:00:00.000"), "match", "other")'));
System.debug(c.eval(a, 'IF(TIMEVALUE("10:00:00.000") = TIMEVALUE("10:00:00.000"), "equal", "not")'));
System.debug(c.eval(a, 'CASE(DATE(2024,1,1), DATE(2024,1,1), "match", "other")'));
System.debug(c.eval(a, 'CASE(DATETIMEVALUE("2024-01-01 10:00:00"), DATETIMEVALUE("2024-01-01 10:00:00"), "match", "other")'));
System.debug(c.eval(a, 'CASE(1.0, 1, "match", "other")'));
System.debug(c.eval(a, 'CASE("a", "A", "match", "other")'));
System.debug(c.eval(a, 'CASE(1, "1", "match", "other")'));
System.debug(c.eval(a, 'CASE("1", 1, "match", "other")'));
System.debug(c.eval(a, 'CASE(TRUE, TRUE, "match", "other")'));
System.debug(c.eval(a, 'CASE(TIMEVALUE("10:00:00.000"), DATE(2024,1,1), "match", "other")'));
System.debug(c.eval(a, 'CASE(DATE(2024,1,1), DATETIMEVALUE("2024-01-01 10:00:00"), "match", "other")'));
System.debug(c.eval(a, 'CASE(Name, "Acme", "match", "other")'));
System.debug(c.eval(a, 'CASE(Site, "", "match", "other")'));
System.debug(c.eval(a, 'CASE(Site, NULL, "match", "other")'));
System.debug(c.eval(a, 'CASE(NumberOfEmployees, 0, "match", "other")'));
System.debug(c.eval(a, 'CASE(1, NumberOfEmployees, "match", "other")'));
System.debug(c.eval(a, 'CASE("", Site, "match", "other")'));
System.debug(c.eval(a, 'CASE(TIMEVALUE(Site), TIMEVALUE(Site), "match", "other")'));
