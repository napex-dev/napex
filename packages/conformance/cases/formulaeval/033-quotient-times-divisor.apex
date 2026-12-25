// quotient times divisor: say what the case shows, then show each value with System.debug, one per line.
// What a quotient that does not end gives back when multiplied out again, as text and compared.
class Sb_Quotient {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Quotient q = new Sb_Quotient();
Account a = new Account(Name = 'Acme', AnnualRevenue = 3, NumberOfEmployees = 49);
System.debug(q.eval(a, 'TEXT(1 / 3 * 3)'));
System.debug(q.eval(a, 'TEXT(2 / 3 * 3)'));
System.debug(q.eval(a, 'TEXT(1 / 7 * 7)'));
System.debug(q.eval(a, 'TEXT(1 / 49 * 49)'));
System.debug(q.eval(a, 'TEXT(1 / AnnualRevenue * AnnualRevenue)'));
System.debug(q.eval(a, 'IF(1 / 3 * 3 = 1, "equal", "not")'));
System.debug(q.eval(a, 'IF(2 / 3 * 3 = 2, "equal", "not")'));
System.debug(q.eval(a, 'IF(1 / 49 * NumberOfEmployees = 1, "equal", "not")'));
System.debug(q.eval(a, 'IF(1 / 3 * 3 < 1, "below", "not")'));
System.debug(q.eval(a, 'IF(1 / 3 = 0.333333333333333, "equal", "not")'));
System.debug(q.eval(a, 'IF(0.1 + 0.2 = 0.3, "equal", "not")'));
System.debug(q.eval(a, 'TEXT(FLOOR(1 / 3 * 3))'));
System.debug(q.eval(a, 'TEXT(CEILING(1 / 49 * 49))'));
System.debug(q.eval(a, 'TEXT(ROUND(1 / 3 * 3, 2))'));
