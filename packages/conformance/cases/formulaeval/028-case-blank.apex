// What a blank value matches in CASE and =.
class Sb_Blank {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Blank c = new Sb_Blank();
Account a = new Account(Name = 'Acme');
System.debug(c.eval(a, 'CASE(Site, "", "match", "other")'));
System.debug(c.eval(a, 'CASE(Site, NULL, "match", "other")'));
System.debug(c.eval(a, 'CASE(Site, "x", "match", "other")'));
System.debug(c.eval(a, 'CASE("", Site, "match", "other")'));
System.debug(c.eval(a, 'CASE(Site, Phone, "match", "other")'));
System.debug(c.eval(a, 'CASE(NumberOfEmployees, NULL, "match", "other")'));
System.debug(c.eval(a, 'CASE(NumberOfEmployees, NumberOfEmployees, "match", "other")'));
System.debug(c.eval(a, 'CASE(NumberOfEmployees, 0, "match", "other")'));
System.debug(c.eval(a, 'CASE(DATEVALUE(Site), DATEVALUE(Site), "match", "other")'));
System.debug(c.eval(a, 'CASE(TIMEVALUE(Site), TIMEVALUE(Site), "match", "other")'));
System.debug(c.eval(a, 'CASE(TIMEVALUE(Site), NULL, "match", "other")'));
System.debug(c.eval(a, 'IF(TIMEVALUE(Site) = TIMEVALUE(Site), "equal", "not")'));
System.debug(c.eval(a, 'IF(DATEVALUE(Site) = DATEVALUE(Site), "equal", "not")'));
System.debug(c.eval(a, 'IF(NumberOfEmployees = NULL, "equal", "not")'));
System.debug(c.eval(a, 'IF(Site = Phone, "equal", "not")'));
System.debug(c.eval(a, 'IF(NumberOfEmployees <> NULL, "differ", "not")'));
System.debug(c.eval(a, 'IF(NumberOfEmployees <> NumberOfEmployees, "differ", "not")'));
System.debug(c.eval(a, 'IF(Site <> Phone, "differ", "not")'));
System.debug(c.eval(a, 'IF(1 = "1", "equal", "not")'));
System.debug(c.eval(a, 'IF("1" <> 1, "differ", "not")'));
System.debug(c.eval(a, 'IF(TRUE = "true", "equal", "not")'));
System.debug(c.eval(a, 'IF(DATE(2024,1,1) = DATETIMEVALUE("2024-01-01 00:00:00"), "equal", "not")'));
System.debug(c.eval(a, 'CASE(Name, 1, "match", "other")'));
System.debug(c.eval(a, 'CASE(Name, "x", 1, "Acme", 2, 0) = 2'));
